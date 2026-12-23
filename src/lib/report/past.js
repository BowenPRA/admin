import {
  TIER_KEYS, subjectByKey, levelInfo, sectionsByTier, studentSections, writingFor, fixedDescription, byTeacher, teacherGroups, tierOf,
  hasReviewScores, textLimits, skillGroupsFor, skillsRated, teacherNameFor, scheduledHomeroom, templateOf, isNA, hasNum,
} from './utils'
import { reportTitle, periodLabel } from './strings'

// A student's earlier reports, for reading while the next one is written (the Previous reports
// panel in the editor, the reports list and the student window). Nothing here changes a report.

/** Reports in time order: the school year, then the period in it. */
export const byPeriod = (a, b) =>
  String(a.school_year || '').localeCompare(String(b.school_year || '')) || Number(a.period_index || 0) - Number(b.period_index || 0)

const newestFirst = (reports) => [...reports].sort((a, b) => byPeriod(b, a))

/** One student's reports from before `report`, newest first: this school year's, then earlier years'. */
export const earlierReports = (reports, report) =>
  (report?.student_id ? newestFirst((reports || []).filter((r) => r.student_id === report.student_id && r.id !== report.id && byPeriod(r, report) < 0)) : [])

/** All of one student's reports, newest first, without `exceptId` (the one that is open). */
export const studentReports = (reports, studentId, exceptId) =>
  newestFirst((reports || []).filter((r) => r.student_id === studentId && r.id !== exceptId))

/** "Quarter 1"; with a school year other than `year`, "Quarter 4, 2025-2026". */
export function periodName(report, year = '', lang = 'en') {
  const label = periodLabel(report?.period_label || '', lang)
  return year && report?.school_year && report.school_year !== year ? `${label}, ${report.school_year}` : label
}

const text = (en, vi, lang) => String((lang === 'vi' ? vi || en : en || vi) || '').trim()
/** "45/50 (90%)", "90%", "N/A", or '' with nothing entered. */
function scoreText(raw, pct) {
  const typed = String(raw || '').trim().replace(/\s*\/\s*/, '/')
  if (isNA(typed)) return 'N/A'
  if (!hasNum(pct)) return typed
  return !typed || typed === `${pct}%` ? `${pct}%` : `${typed} (${pct}%)`
}

/**
 * One saved report laid out for reading: { areas, homeroom, skills }.
 *   areas     [{ id, classes: [{ key, name, icon, level, score, summative, mine }], teacher, comment, next, description, writes, mine }]
 *             in the page's order, those in `mine` (subject keys) first. A Global Program report has one
 *             for each teacher, as one comment covers all their classes.
 *   homeroom  { teacher, comment }
 *   skills    { title, groups: [{ name, items: [{ key, name, level }] }] }, or null with none rated
 * `teacher` is the name saved on the report, so a class that changed hands still says who wrote it;
 * the Teachers page answers where no name was saved. `lang` picks the names (and the comment, where
 * it was translated).
 */
export function readReport(settings, { report, sections = [], notes = [], student = null }, { mine = [], teachers = [], schedule = null, lang = 'en' } = {}) {
  const yearGroup = report.year_group
  const tiers = sectionsByTier(settings, studentSections(settings, sections, student), yearGroup)
  const own = TIER_KEYS.flatMap((t) => tiers[t])
  const scored = hasReviewScores(settings, report)
  const nextSteps = !!textLimits(settings, report).next_steps
  // A level with its name in the language asked for.
  const levelOf = (value) => { const l = levelInfo(settings, value); return l && lang === 'vi' && l.name_vi ? { ...l, name: l.name_vi } : l }
  const known = (key) => (settings?.subjects || []).some((s) => s.key === key)
  const classOf = (s) => {
    const sub = subjectByKey(settings, s.subject_key, yearGroup)
    const withScore = scored && sub.scored !== false && tierOf(settings, s, yearGroup) === 'academic'
    return {
      key: s.subject_key, icon: sub.icon,
      name: known(s.subject_key) ? (lang === 'vi' && sub.name_vi) || sub.name : s.name || s.subject_key,
      level: levelOf(s.level),
      score: withScore ? scoreText(s.score_raw, s.score_pct) : '',
      summative: withScore ? scoreText(s.summative_raw, s.summative_pct) : '',
      mine: mine.includes(s.subject_key),
    }
  }
  const area = (lead, classes, teacher) => {
    const writes = writingFor(settings, lead.subject_key, yearGroup, report)
    const note = (notes || []).find((n) => n.subject_key === lead.subject_key)
    const fixed = fixedDescription(subjectByKey(settings, lead.subject_key, yearGroup))
    const described = fixed && !writes.comment ? fixed : writes.description ? note : null
    const list = classes.map(classOf)
    return {
      id: lead.id, classes: list, teacher, writes, mine: list.some((c) => c.mine),
      comment: text(lead.comment, lead.comment_vi, lang),
      next: nextSteps ? text(lead.next_focus, lead.next_focus_vi, lang) : '',
      description: described ? text(described.description, described.description_vi, lang) : '',
    }
  }
  const template = templateOf(settings, report)
  const writer = (s) => s.teacher_name || teacherNameFor(teachers, s.subject_key, yearGroup)
  let areas
  if (byTeacher(settings, report)) {
    const { groups, levelOnly } = teacherGroups(settings, report, own, teachers)
    areas = [...groups.map((g) => area(g.lead, g.sections, g.teacher || writer(g.lead))), ...levelOnly.map((s) => area(s, [s], writer(s)))]
  } else areas = own.map((s) => area(s, [s], writer(s)))
  return {
    areas: [...areas.filter((a) => a.mine), ...areas.filter((a) => !a.mine)],
    homeroom: { teacher: report.homeroom_teacher || scheduledHomeroom(schedule, yearGroup), comment: text(report.homeroom_note, report.homeroom_note_vi, lang) },
    skills: skillsRated(report) ? {
      title: reportTitle(template, template?.earlyYears ? 'skillsEarly' : 'skills', lang),
      groups: skillGroupsFor(settings, report).map((g) => ({
        name: (lang === 'vi' && g.name_vi) || g.name,
        items: g.items.map((it) => ({ key: it.key, name: (lang === 'vi' && it.name_vi) || it.name, level: levelOf(report.skills?.[it.key]) })),
      })),
    } : null,
  }
}

/**
 * What each learning area had last time, as a Map of subject key -> { report, cls, area }, from
 * reports newest first ([{ report, view }], view from readReport). Areas are matched by their key,
 * so a new year group, template or name does not lose them; an area left empty on the latest report
 * is taken from the one before.
 */
export function lastByArea(past) {
  const out = new Map()
  for (const { report, view } of past || []) {
    for (const area of view.areas) {
      for (const cls of area.classes) {
        if (!out.has(cls.key) && (cls.level || area.comment)) out.set(cls.key, { report, cls, area })
      }
    }
  }
  return out
}

/** The same for the learner skills: skill key -> { report, level }. */
export function lastSkills(past) {
  const out = new Map()
  for (const { report, view } of past || []) {
    for (const it of (view.skills?.groups || []).flatMap((g) => g.items)) if (it.level && !out.has(it.key)) out.set(it.key, { report, level: it.level })
  }
  return out
}

/** The learning areas on this person's own Teachers row for a year group: ['english', 'science']. */
export const ownAreas = (subjects, yearGroup) =>
  (subjects || []).filter((k) => k.endsWith(`:${yearGroup}`)).map((k) => k.slice(0, -(String(yearGroup).length + 1)))

/** The report before each of `reports` (the list's rows), as a Map of report id -> earlier report; none for a first report. */
export function previousOf(reports, all) {
  const byStudent = new Map()
  for (const r of all || []) if (r.student_id) byStudent.set(r.student_id, [...(byStudent.get(r.student_id) || []), r])
  return new Map((reports || []).map((r) => [r.id, earlierReports(byStudent.get(r.student_id), r)[0]]).filter(([, prev]) => prev))
}
