// Who gets a report, what counts as written, and the class reference: the rules in handbook chapter 07.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { normalizeReportSettings, PERIODS } from '../src/lib/report/defaults.js'
import { DEFAULT_CALENDAR } from '../src/lib/fees.js'
import { reportShare } from '../src/lib/studentDates.js'
import { programOf } from '../src/lib/program.js'
import {
  currentPeriod, buildReport, buildSections, templateForStudent, areasFor, missingAreas, studentSections, sectionDone, completion, emptyParts, reportWork,
  descriptionTasks, classScores, avg, reviewRows, pctFromRaw, overHundred, isNA, teacherGroups, stayLine, stayLength, textLimits, isPublished, hasReviewScores,
} from '../src/lib/report/utils.js'
import { wordingIssues } from '../src/lib/report/wording.js'
import { studentForFile } from '../src/lib/transcripts.js'

const settings = normalizeReportSettings(null)
const Q = (n) => settings.periods[n - 1]
const text = (n) => 'x'.repeat(n)
const kid = (o = {}) => ({ id: 's1', full_name: 'Test Student', level: 'Year 7', program: 'regular', ...o })
const make = (student, teachers = []) => {
  const t = templateForStudent(settings, student)
  const report = buildReport(student, Q(2), t, settings, 'Mr. Alex')
  return { report, sections: buildSections(report.id, t, settings, { yearGroup: student.level, teachers, student }) }
}

describe('who gets a report: 60% of the class days', () => {
  // quarter, class days, leaving on or after, starting on or before (the handbook's table)
  const table = [[1, 45, '2026-09-14', '2026-08-28'], [2, 45, '2026-11-20', '2026-11-10'], [3, 45, '2027-02-26', '2027-02-16'], [4, 45, '2027-05-11', '2027-04-22']]
  const dayBefore = (iso) => { const d = new Date(`${iso}T00:00:00`); do d.setDate(d.getDate() - 1); while (d.getDay() % 6 === 0); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
  const dayAfter = (iso) => { const d = new Date(`${iso}T00:00:00`); do d.setDate(d.getDate() + 1); while (d.getDay() % 6 === 0); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
  for (const [n, of, leave, start] of table) {
    it(`Quarter ${n}`, () => {
      const share = (s) => reportShare(s, Q(n), DEFAULT_CALENDAR)
      expect(share(kid())).toMatchObject({ days: of, of, enough: true })
      expect(share(kid({ end_date: leave })).enough).toBe(true)
      expect(share(kid({ end_date: dayBefore(leave) })).enough).toBe(false)
      expect(share(kid({ start_date: start })).enough).toBe(true)
      expect(share(kid({ start_date: dayAfter(start) })).enough).toBe(false)
    })
  }
  it('a short stay is the Global Program and gets its own template', () => {
    expect(programOf(kid({ start_date: '2026-10-26', end_date: '2026-11-13' }), DEFAULT_CALENDAR)).toBe('global')
    expect(programOf(kid({ start_date: '2026-10-20', end_date: '2026-12-17' }), DEFAULT_CALENDAR)).toBe('regular')
    expect(templateForStudent(settings, kid({ level: 'Year 3', program: 'global' })).key).toBe('global')
    expect(templateForStudent(settings, kid({ level: 'Year 3' })).key).toBe('primary')
    expect(templateForStudent(settings, kid({ level: 'Upper Secondary' }))).toBe(null)
  })
})

describe('the current quarter', () => {
  afterEach(() => vi.useRealTimers())
  const on = (iso) => { vi.useFakeTimers(); vi.setSystemTime(new Date(`${iso}+07:00`)); return currentPeriod(settings)?.label }
  it('stays on the quarter that ended until its reports go out, that day included', () => {
    expect(PERIODS[1].reports).toBe('2027-01-15')
    expect(on('2026-12-17T23:00:00')).toBe('Quarter 2')
    expect(on('2026-12-22T10:00:00')).toBe('Quarter 2')
    expect(on('2027-01-15T23:30:00')).toBe('Quarter 2')
    expect(on('2027-01-16T00:30:00')).toBe('Quarter 3') // still the 15th in UTC
    expect(on('2026-07-20T10:00:00')).toBe('Quarter 1')
  })
})

describe('what a report contains', () => {
  it('a partial-day student has no academic areas, and none are missing', () => {
    const s = kid({ partial_from: '11:35' })
    const { report, sections } = make(s)
    expect(sections.some((x) => ['math', 'science', 'english'].includes(x.subject_key))).toBe(false)
    expect(missingAreas(settings, report, sections, s)).toEqual([])
    const full = make(kid())
    expect(studentSections(settings, full.sections, s).length).toBe(full.sections.length - 3)
  })
  it('each year group has its own areas', () => {
    const areas = (g) => areasFor(settings, templateForStudent(settings, kid({ level: g })), g)
    expect(areas('Year 1')).toContain('master_minds')
    expect(areas('Year 2')).not.toContain('master_minds')
    expect(areas('Year 1')).not.toContain('wellbeing')
    expect(areas('Nursery')).toEqual(['communication', 'math', 'understanding_world', 'applied_english', 'cooking', 'physical', 'expressive_arts'])
  })
  it('only Years 4 and up have review scores', () => {
    const has = (level, program) => hasReviewScores(settings, make(kid({ level, program })).report)
    expect([has('Nursery'), has('Year 3'), has('Year 4'), has('Year 7'), has('Year 7', 'global')]).toEqual([false, false, true, true, false])
  })
})

describe('completion', () => {
  it('a comment counts from its minimum, a level alone where the area has no comment', () => {
    const { report, sections } = make(kid())
    const s = (key, o) => ({ ...sections.find((x) => x.subject_key === key), ...o })
    expect(sectionDone(settings, s('math', { level: 3, comment: text(649) }), report)).toBe(false)
    expect(sectionDone(settings, s('math', { level: 3, comment: text(650) }), report)).toBe(true)
    expect(sectionDone(settings, s('math', { level: null, comment: text(700) }), report)).toBe(false)
    expect(sectionDone(settings, s('technology', { level: 3 }), report)).toBe(true)
    expect(sectionDone(settings, s('movement', { level: 3 }), report)).toBe(false) // Year 7: Mr. Caleb's comments
  })
  it('is 100% only with every part and the homeroom comment', () => {
    const { report, sections } = make(kid())
    const all = sections.map((s) => ({ ...s, level: 3, comment: text(700) }))
    expect(completion({ ...report, homeroom_note: text(399) }, all, settings).pct).toBeLessThan(100)
    expect(completion({ ...report, homeroom_note: text(400) }, all, settings)).toEqual({ done: 10, total: 10, pct: 100 })
    expect(completion(report, sections, settings).pct).toBe(0)
  })
  it('what stops a family email: a level or a comment left empty, not a short one', () => {
    const { report, sections } = make(kid())
    const full = sections.map((s) => ({ ...s, level: 3, comment: 'Short.' }))
    const note = { ...report, homeroom_note: 'Short.' }
    const but = (key, o) => full.map((s) => (s.subject_key === key ? { ...s, ...o } : s))
    expect(completion(note, full, settings).pct).toBeLessThan(100)
    expect(emptyParts(settings, note, full)).toEqual([])
    expect(emptyParts(settings, note, but('math', { level: null, comment: ' ' }))).toEqual(['Math Topics (level, comment)'])
    expect(emptyParts(settings, note, but('technology', { comment: '' }))).toEqual([]) // a level only
    expect(emptyParts(settings, report, but('technology', { level: null }))).toEqual(['Technology (level)', 'Homeroom (comment)'])
  })
  it('a teacher sees their own parts, and one description for the year group', () => {
    const a = make(kid()), b = make(kid({ id: 's2' }))
    const reports = [a.report, { ...b.report, status: 'published' }]
    const sections = [...a.sections, ...b.sections]
    const w = reportWork(settings, reports, sections, { subjects: ['technology:Year 7', 'english:Year 2'], notes: [] })
    expect(w).toMatchObject({ done: 1, total: 3 }) // two levels (one published) and the description
    expect(descriptionTasks(settings, reports, sections, { subjects: ['technology:Year 7'], notes: [{ year_group: 'Year 7', subject_key: 'technology', description: text(150) }] })[0].done).toBe(true)
    expect(isPublished({ status: 'sent' })).toBe(true)
  })
})

describe('the class reference', () => {
  const sec = (o) => ({ subject_key: 'math', period_index: 2, ...o })
  it('is the average of every score entered, the student included; blanks and N/A left out', () => {
    const cohort = [sec({ score_pct: 80 }), sec({ score_pct: '71' }), sec({ score_pct: null }), sec({ score_raw: 'N/A', score_pct: 10 }), sec({ score_pct: 40, period_index: 1 }), sec({ score_pct: 5, subject_key: 'science' })]
    expect(classScores(cohort, 2, 'math', { score_pct: 90 })).toEqual([80, 71, 90])
    expect(avg([80, 71, 90])).toBe(80)
    expect(classScores(cohort, 2, 'math', { score_raw: 'n/a', score_pct: null })).toEqual([80, 71])
    expect(classScores([], 2, 'math', { score_pct: 0 })).toEqual([0])
    expect(avg([])).toBe(null)
  })
  it('prints each quarter with its own reference, a dash for what is still to come', () => {
    const { report, sections } = make(kid())
    const own = sections.map((s) => (s.subject_key === 'math' ? { ...s, score_raw: '45/50', score_pct: 90 } : s))
    const history = [{ report: { ...report, id: 'q1', period_index: 1 }, sections: [{ subject_key: 'math', score_pct: 60 }] }, { report, sections: own }]
    const cohort = [sec({ score_pct: 70 }), sec({ score_pct: 80, period_index: 1 })]
    const math = reviewRows(settings, { report, sections: own, history, cohort }).find((r) => r.key === 'math')
    expect(math.cells).toEqual([{ state: 'score', pct: 60, ref: 70 }, { state: 'score', pct: 90, ref: 80 }, { state: 'tbd' }, { state: 'tbd' }])
    expect(math.summative).toEqual({ state: 'tbd' })
  })
  it('works the percentage out from the raw score', () => {
    expect([pctFromRaw('45/50'), pctFromRaw(' 7 / 9 '), pctFromRaw('45/5'), pctFromRaw('45/'), pctFromRaw('5/0'), pctFromRaw('')]).toEqual([90, 78, null, null, null, null])
    expect([pctFromRaw('42,5/50'), pctFromRaw('42.5/50'), pctFromRaw('17 / 42,5'), pctFromRaw('42,/50'), pctFromRaw('4,2,5/50')]).toEqual([85, 85, 40, null, null])
    expect([isNA('N/A'), isNA(' na '), isNA('Nam')]).toEqual([true, true, false])
    expect([overHundred(850), overHundred('100.5'), overHundred(100), overHundred(''), overHundred(null)]).toEqual([true, true, false, false, false])
  })
})

describe('Global Program reports', () => {
  const teachers = [
    { name: 'Alex', title: 'Mr.', subjects: ['math:Year 3', 'english:Year 3', 'art_craft:Year 3'] },
    { name: 'Hoa V', title: 'Ms.', subjects: ['cooking:Year 3'] },
  ]
  it('one comment for each teacher, on the first class with anything written', () => {
    const { report, sections } = make(kid({ level: 'Year 3', program: 'global' }), teachers)
    const at = (list) => teacherGroups(settings, report, list, teachers).groups.map((g) => [g.teacher, g.lead.subject_key, g.academic, g.sections.length])
    expect(at(sections).slice(0, 1)).toEqual([['Mr. Alex', 'math', true, 3]])
    expect(at(sections.map((s) => (s.subject_key === 'art_craft' ? { ...s, comment: 'x' } : s)))[0][1]).toBe('art_craft')
    expect(at(sections).find((g) => g[0] === 'Ms. Hoa')).toEqual(['Ms. Hoa', 'cooking', false, 1])
    expect(teacherGroups(settings, report, sections, teachers).levelOnly.map((s) => s.subject_key)).toEqual(['movement'])
    expect(textLimits(settings, report)).toMatchObject({ academic_comment: 600, specialist_comment: 400, next_steps: 150 })
  })
  it('says how long the stay was', () => {
    const s = { start_date: '2026-11-02', end_date: '2026-12-11' }
    expect(stayLine(s)).toBe('2 November – 11 December 2026')
    expect(stayLine(s, 'vi')).toBe('2/11 – 11/12/2026')
    expect(stayLength(s)).toBe('6 weeks')
    expect(stayLine({ start_date: '2026-11-02' })).toBe('From 2 November 2026')
  })
})

describe('wording advice', () => {
  const issues = (t, o) => wordingIssues(t, { messages: 'en', ...o })
  it('flags the words PRA never uses', () => {
    expect(issues('He likes school.').length).toBe(1)
    expect(issues('She did well on the test this term.').length).toBe(2)
    expect(issues('In terms of long-term progress, a preschooler.').length).toBe(0)
    expect(issues('Em học tốt ở trường.', { lang: 'vi' }).length).toBe(1)
    expect(issues('Môi trường học tập.', { lang: 'vi' }).length).toBe(0)
    expect(issues('Học sinh chăm chỉ.', { lang: 'vi' })).toEqual([expect.stringContaining('học viên')])
    expect(wordingIssues('Em là một học sinh giỏi.', { lang: 'vi' })).toEqual([expect.stringMatching(/^Dùng "học viên"/)])
    expect(issues('Các học viên trong lớp rất quý em.', { lang: 'vi' })).toEqual([])
  })
  it('flags a nickname, not the ordinary word that looks like it', () => {
    const an = { legalName: 'Minh Khoa', nickname: 'An' }
    expect(issues('An reads well.', an).length).toBe(1)
    expect(issues('He wrote an answer.', an).length).toBe(0)
    expect(issues('He may try again.', { legalName: 'Minh Khoa', nickname: 'May' }).length).toBe(0)
    expect(issues('Em chuẩn bị bài tốt.', { lang: 'vi', legalName: 'Minh Khoa', nickname: 'Bi' }).length).toBe(0)
    expect(issues('Bảo Châu reads well.', { legalName: 'Bảo Châu', nickname: 'Chau' }).length).toBe(0)
    expect(issues('Chau reads well.', { legalName: 'Bảo Châu', nickname: 'Chau' }).length).toBe(1)
    expect(issues('TOM reads well.', { legalName: 'Thomas', nickname: 'Tom' }).length).toBe(1)
  })
})

describe('Upper Secondary transcripts go to the student named in the file', () => {
  const list = [{ id: 1, full_name: 'Nguyễn Văn An', nickname: '' }, { id: 2, full_name: 'Trần Minh Anh', nickname: 'Mia' }, { id: 3, full_name: 'Test Student', nickname: 'Tom' }]
  const who = (f) => studentForFile(f, list)?.id ?? null
  it('matches the name in either order, with or without accents', () => {
    expect(who('An Van Nguyen - Acellus progress Q2.pdf')).toBe(1)
    expect(who('Trần Minh Anh.pdf')).toBe(2)
    expect(who('Mia transcript.pdf')).toBe(2)
    expect(who('Student, Test - Q2.pdf')).toBe(3)
  })
  it('leaves out a file for somebody else who shares a family and middle name', () => {
    expect(who('Nguyen Van Binh - Acellus progress Q2.pdf')).toBe(null)
    expect(who('Tran Minh Chau.pdf')).toBe(null)
    expect(who('AcellusAcademy_Transcript_12345.pdf')).toBe(null)
  })
})
