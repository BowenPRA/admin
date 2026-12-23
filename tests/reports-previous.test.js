// A student's earlier reports beside the one being written: which report, which area, in what order,
// and that reading them asks for nothing but reads. Made-up names only.
import { describe, it, expect, vi } from 'vitest'
import { normalizeReportSettings } from '../src/lib/report/defaults.js'
import { buildReport, buildSections, templateForStudent } from '../src/lib/report/utils.js'
import { earlierReports, studentReports, previousOf, periodName, readReport, lastByArea, lastSkills, ownAreas } from '../src/lib/report/past.js'

const db = vi.hoisted(() => ({ reports: { list: vi.fn() }, sections: { list: vi.fn() }, courseNotes: { list: vi.fn() } }))
vi.mock('../src/lib/db', async (real) => ({ ...(await real()), db }))
const { loadEarlierReports } = await import('../src/lib/report/loaders.js')

const settings = normalizeReportSettings(null)
const kid = (o = {}) => ({ id: 's1', full_name: 'Test Student', level: 'Year 5', program: 'regular', ...o })
const row = (id, school_year, period_index, o = {}) => ({ id, student_id: 's1', school_year, period_index, period_label: `Quarter ${period_index}`, year_group: 'Year 5', ...o })
/** A saved report with its sections; `fill` gives each section its words. */
const make = (o, period, fill = () => ({}), teachers = []) => {
  const student = kid(o)
  const t = templateForStudent(settings, student)
  const report = { ...buildReport(student, settings.periods[period - 1], t, settings, 'Ms. Home'), homeroom_note: 'A good start.' }
  const sections = buildSections(report.id, t, settings, { yearGroup: student.level, teachers, student }).map((s) => ({ ...s, ...fill(s) }))
  return { report, sections, notes: [], student }
}
const read = (p, opts) => ({ report: p.report, view: readReport(settings, p, opts) })
const areaOf = (view, key) => view.areas.find((a) => a.classes.some((c) => c.key === key))

describe('which report came before', () => {
  const now = row('q2', '2026-2027', 2)
  const all = [row('q3', '2026-2027', 3), row('old3', '2025-2026', 3), row('q1', '2026-2027', 1), now, row('old4', '2025-2026', 4), row('other', '2026-2027', 1, { student_id: 's2' })]
  it('newest first, last year after this one, never a later quarter, itself or another child', () => {
    expect(earlierReports(all, now).map((r) => r.id)).toEqual(['q1', 'old4', 'old3'])
    expect(earlierReports(all, row('x', '2026-2027', 1)).map((r) => r.id)).toEqual(['old4', 'old3'])
    expect(earlierReports(all, { ...now, student_id: null })).toEqual([])
    expect(studentReports(all, 's1', 'q2').map((r) => r.id)).toEqual(['q3', 'q1', 'old4', 'old3'])
  })
  it('the list finds one for each row, and none for a first report', () => {
    const list = [now, row('n', '2026-2027', 2, { student_id: 's3' })]
    expect([...previousOf(list, all)].map(([id, r]) => [id, r.id])).toEqual([['q2', 'q1']])
  })
  it('names the quarter, with the year only when it is another one', () => {
    expect(periodName(row('a', '2026-2027', 1), '2026-2027')).toBe('Quarter 1')
    expect(periodName(row('a', '2025-2026', 4), '2026-2027')).toBe('Quarter 4, 2025-2026')
    expect(periodName(row('a', '2026-2027', 1), '2026-2027', 'vi')).toBe('Quý 1')
  })
})

describe('an earlier report laid out for reading', () => {
  it('puts the areas this teacher writes first and marks them, and keeps the page order otherwise', () => {
    const mine = ownAreas(['english:Year 5', 'wellbeing:Year 5', 'math:Year 7'], 'Year 5')
    expect(mine).toEqual(['english', 'wellbeing'])
    const plain = readReport(settings, make({}, 1)).areas.map((a) => a.classes[0].key)
    const view = readReport(settings, make({}, 1), { mine })
    expect(view.areas.slice(0, 2).map((a) => [a.classes[0].key, a.mine])).toEqual([['english', true], ['wellbeing', true]])
    expect(view.areas.slice(2).map((a) => a.classes[0].key)).toEqual(plain.filter((k) => !mine.includes(k)))
    expect(view.areas.slice(2).some((a) => a.mine)).toBe(false)
  })
  it('shows the level, the score, who wrote it then, and the homeroom parts', () => {
    const p = make({}, 1, (s) => (s.subject_key === 'math' ? { level: 3, score_raw: '45 / 50', score_pct: 90, comment: 'Counts well.', teacher_name: 'Mr. Then' } : {}))
    p.report.skills = { [settings.skillGroups[0].items[0].key]: 5 }
    p.notes = [{ subject_key: 'math', description: 'Fractions.' }]
    const view = readReport(settings, p, { teachers: [{ name: 'Now', title: 'Mr.', subjects: ['math:Year 5'] }] })
    const math = areaOf(view, 'math')
    expect(math).toMatchObject({ comment: 'Counts well.', description: 'Fractions.', teacher: 'Mr. Then' })
    expect(math.classes[0]).toMatchObject({ level: { name: 'On Target' }, score: '45/50 (90%)' })
    expect(view.homeroom).toEqual({ teacher: 'Ms. Home', comment: 'A good start.' })
    expect(view.skills.groups[0].items[0].level.name).toBe('Confident')
    expect(readReport(settings, make({}, 1)).skills).toBe(null)
    expect(areaOf(readReport(settings, p, { lang: 'vi' }), 'math').classes[0].level.name).toBe('Đạt mục tiêu')
  })
  it('gives Year 2 no score, as its page has none, and Early Years its own areas and skills', () => {
    const y2 = readReport(settings, make({ level: 'Year 2' }, 1, () => ({ score_raw: '9/10', score_pct: 90 })))
    expect(areaOf(y2, 'math').classes[0].score).toBe('')
    const n = make({ level: 'Nursery' }, 1, (s) => ({ level: 2, comment: `About ${s.subject_key}.` }))
    const view = readReport(settings, n)
    expect(areaOf(view, 'physical')).toMatchObject({ comment: 'About physical.', writes: { comment: true } })
  })
  it('a Global Program report has one entry for each teacher, with the one comment and next steps', () => {
    const teachers = [{ name: 'Alex', title: 'Mr.', subjects: ['math:Year 5', 'science:Year 5'] }]
    const p = make({ program: 'global' }, 1, (s) => (s.subject_key === 'math' ? { level: 3, comment: 'Joined in.', next_focus: 'Read daily.' } : { level: 2 }), teachers)
    const past = [read(p, { teachers, mine: ['science'] })]
    const own = past[0].view.areas[0]
    expect(own).toMatchObject({ mine: true, teacher: 'Mr. Alex', comment: 'Joined in.', next: 'Read daily.' })
    expect(own.classes.map((c) => c.key)).toEqual(['math', 'science'])
    expect(lastByArea(past).get('science')).toMatchObject({ cls: { level: { name: 'Practicing' } }, area: { comment: 'Joined in.' } })
  })
  it('leaves out the academic areas of a partial-day student, as the page does', () => {
    const p = make({}, 1)
    expect(areaOf(readReport(settings, { ...p, student: { partial_from: '11:35' } }), 'math')).toBeUndefined()
  })
})

describe('last time, at each area', () => {
  it('matches by the area key across a new year group and template', () => {
    const last = lastByArea([read(make({ level: 'Year 5' }, 4, (s) => ({ level: 2, comment: `Year 5 ${s.subject_key}` })))])
    const year7 = make({ level: 'Year 7' }, 1)
    const found = year7.sections.filter((s) => last.has(s.subject_key)).map((s) => s.subject_key)
    expect(found).toEqual(expect.arrayContaining(['math', 'science', 'english', 'wellbeing']))
    expect(last.get('english')).toMatchObject({ report: { year_group: 'Year 5' }, area: { comment: 'Year 5 english' } })
    expect(last.has('history')).toBe(false) // Year 7 only: nothing to show, and no empty line
  })
  it('takes an area left empty last quarter from the report before it', () => {
    const q2 = read(make({}, 2, (s) => (s.subject_key === 'math' ? {} : { level: 3 })))
    const q1 = read(make({}, 1, () => ({ level: 1 })))
    const last = lastByArea([q2, q1])
    expect(last.get('math').report.period_label).toBe('Quarter 1')
    expect(last.get('english').report.period_label).toBe('Quarter 2')
  })
  it('does the same for the learner skills', () => {
    const [a, b] = settings.skillGroups[0].items.map((it) => it.key)
    const q = (n, skills) => { const p = make({}, n); p.report.skills = skills; return read(p) }
    const last = lastSkills([q(2, { [a]: 3 }), q(1, { [a]: 1, [b]: 1 })])
    expect([last.get(a).report.period_label, last.get(b).report.period_label]).toEqual(['Quarter 2', 'Quarter 1'])
  })
})

describe('reading them', () => {
  const now = row('q2', '2026-2027', 2)
  it('gives each report its own parts and descriptions', async () => {
    db.reports.list.mockResolvedValue([now, row('q1', '2026-2027', 1), row('old', '2025-2026', 4, { year_group: 'Year 4' })])
    db.sections.list.mockResolvedValue([{ id: 'a', report_id: 'q1', sort: 2 }, { id: 'b', report_id: 'q1', sort: 1 }, { id: 'c', report_id: 'old' }])
    db.courseNotes.list.mockResolvedValue([{ school_year: '2026-2027', period_label: 'Quarter 1', year_group: 'Year 5', subject_key: 'math' }, { school_year: '2026-2027', period_label: 'Quarter 1', year_group: 'Year 4', subject_key: 'math' }])
    const got = await loadEarlierReports(now)
    expect(got.map((p) => [p.report.id, p.sections.map((s) => s.id), p.notes.length])).toEqual([['q1', ['b', 'a'], 1], ['old', ['c'], 0]])
    expect(db.reports.list).toHaveBeenCalledWith({ student_id: 's1' })
  })
  it('a refused read is an error, never "no earlier report"; only the descriptions may be missing', async () => {
    db.reports.list.mockRejectedValueOnce(new Error('permission denied'))
    await expect(loadEarlierReports(now)).rejects.toThrow('permission denied')
    db.reports.list.mockResolvedValue([row('q1', '2026-2027', 1)])
    db.sections.list.mockRejectedValueOnce(new Error('permission denied'))
    await expect(loadEarlierReports(now)).rejects.toThrow('permission denied')
    db.sections.list.mockResolvedValue([])
    db.courseNotes.list.mockRejectedValueOnce(new Error('offline'))
    expect((await loadEarlierReports(now))[0].notes).toBe(null)
  })
  it('a student with no earlier report costs one read', async () => {
    db.sections.list.mockClear()
    db.reports.list.mockResolvedValue([now])
    expect(await loadEarlierReports(now)).toEqual([])
    expect(db.sections.list).not.toHaveBeenCalled()
  })
})
