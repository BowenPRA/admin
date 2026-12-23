import { db } from '../db'
import { hasReviewScores, studentSections } from './utils'
import { earlierReports } from './past'

const bySort = (a, b) => (a.sort ?? 0) - (b.sort ?? 0)

/**
 * Everything the printed document needs for one report. A partial-day student's academic sections are left out.
 * `cohort` holds the other students' sections from the same year group and period as each of this
 * student's reports this year, so the class references are worked out from every score entered so far.
 * Only the scores table uses the earlier quarters and the cohort, so for a year group without review
 * scores (Nursery to Year 3, the Global Program) they are not read.
 * `shared` (a Map, one per batch) keeps what every report of a year group reads alike, so a class
 * printed together reads its year group once rather than once for each child.
 */
export async function loadReportBundle(id, settings = null, shared = null) {
  const once = (key, read) => {
    if (!shared) return read()
    if (!shared.has(key)) shared.set(key, read())
    return shared.get(key)
  }
  const report = await db.reports.get(id)
  if (!report) throw new Error('Report not found')
  const { school_year, period_label, year_group } = report
  const [saved, student, yearReports, courseNotes, using] = await Promise.all([
    db.sections.list({ report_id: id }),
    report.student_id ? db.students.get(report.student_id) : null,
    report.student_id ? db.reports.list({ student_id: report.student_id, school_year }) : [report],
    once(`notes|${school_year}|${period_label}|${year_group}`, () => db.courseNotes.list({ school_year, period_label, year_group })),
    settings || once('settings', () => db.getReportSettings()),
  ])
  const own = yearReports.some((r) => r.id === id) ? yearReports : [...yearReports, report]
  const ownIds = own.map((r) => r.id)
  const scored = hasReviewScores(using, report)
  // A student who moved year group is compared with the group they were in that period.
  const groups = [...new Set(own.map((r) => r.year_group))]
  const groupReports = scored ? await once(`reports|${school_year}|${groups.join('|')}`, () => db.reports.list({ school_year, year_group: groups })) : []
  const cohortReports = groupReports.filter((c) => !ownIds.includes(c.id) && Number(c.period_index) <= Number(report.period_index)
    && own.some((r) => r.period_label === c.period_label && r.year_group === c.year_group))
  const otherIds = scored ? ownIds.filter((x) => x !== id) : []
  const cohortIds = new Set(cohortReports.map((r) => r.id))
  // Printed together, the whole group's sections are read once and each report takes the others' from them.
  const groupIds = shared ? groupReports.filter((r) => Number(r.period_index) <= Number(report.period_index)).map((r) => r.id) : [...cohortIds]
  const [histSections, groupSections] = await Promise.all([
    otherIds.length ? db.sections.list({ report_id: otherIds }) : [],
    groupIds.length ? once(`sections|${groupIds.join('|')}`, () => db.sections.list({ report_id: groupIds })) : [],
  ])
  const periodOf = Object.fromEntries(cohortReports.map((r) => [r.id, Number(r.period_index)]))
  const sections = studentSections(using, saved, student).sort(bySort)
  const history = yearReports.map((r) => ({ report: r, sections: r.id === id ? sections : histSections.filter((s) => s.report_id === r.id).sort(bySort) }))
  return {
    report, sections, student: student || { full_name: report.student_name }, history, courseNotes,
    cohort: groupSections.filter((s) => cohortIds.has(s.report_id)).map((s) => ({ ...s, period_index: periodOf[s.report_id] })),
  }
}

/**
 * For "previous level": each student's sections from their most recent earlier period this school
 * year, as a Map of student id -> sections (none for a student with no earlier report). Two reads
 * for a whole class.
 */
export async function loadPreviousSections(studentIds, schoolYear, periodIndex) {
  const out = new Map()
  if (!studentIds.length) return out
  const latest = new Map()
  for (const r of await db.reports.list({ student_id: studentIds, school_year: schoolYear })) {
    if (!(Number(r.period_index) < Number(periodIndex))) continue
    if (!latest.has(r.student_id) || Number(r.period_index) > Number(latest.get(r.student_id).period_index)) latest.set(r.student_id, r)
  }
  if (!latest.size) return out
  const sections = await db.sections.list({ report_id: [...latest.values()].map((r) => r.id) })
  for (const [studentId, r] of latest) out.set(studentId, sections.filter((s) => s.report_id === r.id))
  return out
}

/**
 * Reports with their parts, for reading: [{ report, sections, notes }] in the order given. `notes`
 * (the course descriptions) is null when only they could not be read. Two reads, however many reports.
 */
export async function loadReportParts(reports) {
  if (!reports.length) return []
  const every = (key) => [...new Set(reports.map((r) => r[key]).filter(Boolean))]
  const [sections, notes] = await Promise.all([
    db.sections.list({ report_id: reports.map((r) => r.id) }),
    db.courseNotes.list({ school_year: every('school_year'), period_label: every('period_label'), year_group: every('year_group') }).catch(() => null),
  ])
  return reports.map((r) => ({
    report: r,
    sections: sections.filter((s) => s.report_id === r.id).sort(bySort),
    notes: notes && notes.filter((n) => n.school_year === r.school_year && n.period_label === r.period_label && n.year_group === r.year_group),
  }))
}

/** One student's reports from before `report`, newest first, with their parts. */
export const loadEarlierReports = async (report) =>
  loadReportParts(report.student_id ? earlierReports(await db.reports.list({ student_id: report.student_id }), report) : [])
