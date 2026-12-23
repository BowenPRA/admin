// The report loader, the translation file and the family emails: the right text and the right PDF for the right child.
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../src/lib/report/reportPdf.js', async () => {
  const { LANG_NAMES } = await import('../src/lib/report/strings.js')
  return {
    reportFilename: (b, lang) => `${b.student?.full_name || b.report.student_name} (${LANG_NAMES[lang]}).pdf`,
    reportPdf: vi.fn(async ([{ bundle, lang }]) => ({ blob: `${bundle.report.id}/${lang}`, checks: [{ overflow: 0, untranslated: lang === 'vi' && !bundle.report.homeroom_note_vi ? 1 : 0 }] })),
  }
})
vi.mock('../src/lib/pdf.js', () => ({ blobToBase64: async (b) => b, downloadBlob: () => {} }))

import { db } from '../src/lib/db.js'
import { normalizeReportSettings } from '../src/lib/report/defaults.js'
import { buildReport, buildSections, templateForStudent, classScores, reviewRows } from '../src/lib/report/utils.js'
import { loadReportBundle, loadPreviousSections } from '../src/lib/report/loaders.js'
import { buildTranslationFile, parseTranslationFile, planTranslationImport, applyTranslationImport } from '../src/lib/report/translationFile.js'
import { familyPlan, familyEmail, emailLang, pdfLangs, draftFamily } from '../src/lib/report/familyEmails.js'

const settings = normalizeReportSettings(null)
const teachers = [{ name: 'Alex', title: 'Mr.', subjects: ['math:Year 7', 'english:Year 7', 'math:Year 3', 'art_craft:Year 3'] }]

async function make(student, quarter = 1, over = {}, sectionOver = () => ({})) {
  const t = templateForStudent(settings, student)
  const r = { ...buildReport(student, settings.periods[quarter], t, settings, 'Mr. Alex'), lang: 'bi', ...over }
  const report = await db.reports.save(r)
  const sections = await db.sections.saveMany(buildSections(r.id, t, settings, { yearGroup: student.level, teachers, student }).map((s) => ({ ...s, ...sectionOver(s) })))
  return { report, sections }
}
const math = (pct) => (s) => (s.subject_key === 'math' ? { score_pct: pct, level: 3 } : {})
let mai, tom, zoe
beforeEach(async () => {
  mai = await db.students.save({ full_name: 'Nguyễn Test Mai', first_name: 'Mai', level: 'Year 7', family_id: 'f1' })
  tom = await db.students.save({ full_name: 'Tom Test', level: 'Year 3', family_id: 'f1' })
  zoe = await db.students.save({ full_name: 'Zoe Example', level: 'Year 7', parents_email: 'zoe.parent@example.com' })
})

describe('loading a report', () => {
  it('compares each quarter with the scores of the year group that quarter', async () => {
    await make(mai, 0, {}, math(60)); await make(zoe, 0, {}, math(80))
    const { report } = await make(mai, 1, {}, math(90)); await make(zoe, 1, {}, math(70))
    const b = await loadReportBundle(report.id, settings)
    expect(b.student.full_name).toBe('Nguyễn Test Mai')
    expect(classScores(b.cohort, 2, 'math', b.sections.find((s) => s.subject_key === 'math'))).toEqual([70, 90])
    expect(reviewRows(settings, b).find((r) => r.key === 'math').cells.slice(0, 2)).toEqual([{ state: 'score', pct: 60, ref: 70 }, { state: 'score', pct: 90, ref: 80 }])
  })
  it('gives the same report alone and as part of a class, reading the class once', async () => {
    await make(mai, 0, {}, math(60)); await make(zoe, 0, {}, math(80))
    const a = await make(mai, 1, {}, math(90)); const b = await make(zoe, 1, {}, math(70))
    const alone = await Promise.all([a, b].map((x) => loadReportBundle(x.report.id, settings)))
    const list = vi.spyOn(db.sections, 'list')
    const shared = new Map()
    const together = await Promise.all([a, b].map((x) => loadReportBundle(x.report.id, settings, shared)))
    expect(together).toEqual(alone)
    expect(list.mock.calls.filter(([f]) => Array.isArray(f.report_id) && f.report_id.length > 1).length).toBe(1)
    list.mockRestore()
  })
  it('does not read the rest of the class for a year group without review scores', async () => {
    const { report } = await make(tom); await make({ ...tom, id: 'other', full_name: 'Other Student' })
    const list = vi.spyOn(db.sections, 'list')
    const b = await loadReportBundle(report.id, settings)
    expect(b.cohort).toEqual([])
    expect(reviewRows(settings, b)).toEqual([])
    expect(list).toHaveBeenCalledTimes(1)
    list.mockRestore()
  })
  it('finds each student’s latest earlier quarter for the previous levels', async () => {
    await make(mai, 0, {}, () => ({ level: 1 })); await make(mai, 1, {}, () => ({ level: 2 })); await make(mai, 2, {}, () => ({ level: 5 }))
    const prev = await loadPreviousSections([mai.id, zoe.id], settings.schoolYear, 3)
    expect(new Set(prev.get(mai.id).map((s) => s.level))).toEqual(new Set([2]))
    expect(prev.has(zoe.id)).toBe(false)
  })
})

describe('the translation file', () => {
  const load = async () => ({ reports: await db.reports.list(), sections: await db.sections.list(), notes: await db.courseNotes.list(), students: await db.students.list(), settings, teachers })
  const fileFor = async (o = {}) => buildTranslationFile({ ...(await load()), period: 'Quarter 2', ...o })
  const withVi = (data, vi) => { const d = structuredClone(data); for (const p of [...d.shared_topics, ...d.reports.flatMap((r) => r.parts)]) if (!p.vietnamese) p.vietnamese = vi(p); return d }

  it('comes back into the same boxes, whatever order Claude returns them in', async () => {
    const a = await make(mai, 1, { homeroom_note: 'About Mai.' }, (s) => ({ comment: `${s.subject_key} for Mai` }))
    const b = await make(zoe, 1, { homeroom_note: 'About Zoe.' }, (s) => ({ comment: `${s.subject_key} for Zoe` }))
    await db.courseNotes.save({ school_year: settings.schoolYear, period_label: 'Quarter 2', year_group: 'Year 7', subject_key: 'math', description: 'Fractions.' })
    const { data, total } = await fileFor()
    const back = withVi(data, (p) => `VI ${p.english}`)
    back.reports.reverse(); back.reports.forEach((r) => r.parts.reverse())
    const plan = planTranslationImport(parseTranslationFile(JSON.stringify(back)), await load())
    expect(plan).toMatchObject({ unchanged: 0, emptyParts: 0, notFound: 0 })
    expect(plan.changes.length).toBe(total)
    await applyTranslationImport(plan.changes, db)
    for (const [x, who] of [[a, 'Mai'], [b, 'Zoe']]) {
      expect((await db.reports.get(x.report.id)).homeroom_note_vi).toBe(`VI About ${who}.`)
      for (const s of await db.sections.list({ report_id: x.report.id })) if (s.comment_vi) expect(s.comment_vi).toBe(`VI ${s.subject_key} for ${who}`)
    }
    expect((await db.courseNotes.list())[0].description_vi).toBe('VI Fractions.')
    expect((await fileFor()).count).toBe(0)
  })
  it('leaves what a teacher types meanwhile alone', async () => {
    const a = await make(mai, 1, { homeroom_note: 'About Mai.' })
    const { data } = await fileFor()
    const plan = planTranslationImport(withVi(data, () => 'Em học tốt.'), await load())
    await db.reports.patch(a.report.id, { homeroom_note: 'About Mai, finished.', status: 'ready' }) // saved between reading the file and filling in
    await applyTranslationImport(plan.changes, db)
    expect(await db.reports.get(a.report.id)).toMatchObject({ homeroom_note: 'About Mai, finished.', status: 'ready', homeroom_note_vi: 'Em học tốt.' })
  })
  it('says when some could not be saved, and saves the others', async () => {
    const a = await make(mai, 1, { homeroom_note: 'About Mai.' })
    const change = (rowId) => ({ kind: 'report', rowId, field: 'homeroom_note', vi: 'Em học tốt.' })
    await expect(applyTranslationImport([change('gone'), change(a.report.id)], db)).rejects.toThrow(/1 of 2 records could not be saved/)
    expect((await db.reports.get(a.report.id)).homeroom_note_vi).toBe('Em học tốt.')
  })
  it('flags English changed since, and never replaces silently', async () => {
    const a = await make(mai, 1, { homeroom_note: 'About Mai.' })
    const { data } = await fileFor()
    await db.reports.patch(a.report.id, { homeroom_note: 'Something else.', homeroom_note_vi: 'Có sẵn.' })
    const [c] = planTranslationImport(withVi(data, () => 'Mới.'), await load()).changes
    expect(c).toMatchObject({ englishChanged: true, current: 'Có sẵn.', who: 'Nguyễn Test Mai' })
  })
  it('offers a part again once its English has changed, with what it was made from', async () => {
    const a = await make(mai, 1, { homeroom_note: 'About Mai.' }, (s) => (s.subject_key === 'math' ? { comment: 'Good at fractions.' } : {}))
    await applyTranslationImport(planTranslationImport(withVi((await fileFor()).data, (p) => `VI ${p.english}`), await load()).changes, db)
    expect(await fileFor()).toMatchObject({ total: 0, count: 0, changed: 0 })
    await db.reports.patch(a.report.id, { homeroom_note: 'About Mai, corrected.' })
    const { data, total, count, changed } = await fileFor()
    expect([total, count, changed]).toEqual([1, 1, 1])
    expect(data.reports[0].parts[0]).toMatchObject({ english: 'About Mai, corrected.', vietnamese: '', english_before: 'About Mai.', vietnamese_before: 'VI About Mai.' })
    const plan = planTranslationImport(withVi(data, () => 'VI mới.'), await load())
    expect(plan.changes).toMatchObject([{ redo: true, fits: false, englishChanged: false }]) // replaced without the tick
    await applyTranslationImport(plan.changes, db)
    expect(await db.reports.get(a.report.id)).toMatchObject({ homeroom_note_vi: 'VI mới.', homeroom_note_vi_from: 'About Mai, corrected.' })
    expect((await fileFor()).total).toBe(0)
  })
  it('the same Vietnamese given back for changed English says that it still fits', async () => {
    const a = await make(mai, 1, { homeroom_note: 'About Mai, corrected.', homeroom_note_vi: 'Về Mai.', homeroom_note_vi_from: 'About Mai.' })
    const plan = planTranslationImport(withVi((await fileFor()).data, (p) => p.vietnamese_before), await load())
    expect(plan).toMatchObject({ unchanged: 0, changes: [{ redo: true, fits: true }] })
    await applyTranslationImport(plan.changes, db)
    expect(await db.reports.get(a.report.id)).toMatchObject({ homeroom_note_vi: 'Về Mai.', homeroom_note_vi_from: 'About Mai, corrected.' })
  })
  it('Vietnamese somebody edited after the file was downloaded is not replaced without asking', async () => {
    const a = await make(mai, 1, { homeroom_note: 'About Mai, corrected.', homeroom_note_vi: 'Về Mai.', homeroom_note_vi_from: 'About Mai.' })
    const { data } = await fileFor()
    await db.reports.patch(a.report.id, { homeroom_note_vi: 'Cô sửa tay.' })
    expect(planTranslationImport(withVi(data, () => 'VI mới.'), await load()).changes).toMatchObject([{ redo: false, current: 'Cô sửa tay.' }])
  })
  it('Vietnamese from before there was a record is not offered, whatever happened to its English', async () => {
    await make(mai, 1, { homeroom_note: 'Quite another text.', homeroom_note_vi: 'Về Mai.' })
    expect(await fileFor()).toMatchObject({ total: 0, changed: 0 })
    expect(await fileFor({ onlyMissing: false })).toMatchObject({ total: 1, count: 0, changed: 0 })
  })
  it('English changed again while the file was away: the Vietnamese goes in and is marked at once', async () => {
    const a = await make(mai, 1, { homeroom_note: 'About Mai.' })
    const { data } = await fileFor()
    await db.reports.patch(a.report.id, { homeroom_note: 'About Mai, longer.' })
    await applyTranslationImport(planTranslationImport(withVi(data, () => 'Về Mai.'), await load()).changes, db)
    expect((await fileFor())).toMatchObject({ total: 1, changed: 1 })
  })
  it('measures a Global Program teacher’s comment by that teacher’s limit, as the file does', async () => {
    // Mr. Alex's one comment is on Art & Crafts, but he also teaches Math: 600 characters, not 400.
    const g = { ...tom, program: 'global' }
    await make(g, 1, {}, (s) => (s.subject_key === 'art_craft' ? { comment: 'x'.repeat(500) } : {}))
    const { data } = await fileFor()
    expect(data.reports[0].parts[0].max_chars).toBe(600)
    const [c] = planTranslationImport(withVi(data, () => 'y'.repeat(550)), await load()).changes
    expect(c).toMatchObject({ max: 600, over: false })
  })
  it('refuses another file', () => {
    expect(() => parseTranslationFile('{"a":1}')).toThrow(/not a Palm River Academy translation file/)
    expect(() => parseTranslationFile('hello')).toThrow(/not valid JSON/)
  })
})

describe('family emails', () => {
  const families = [{ id: 'f1', name: 'Test family', contacts: [{ name: 'A', email: 'A.Parent@example.com' }, { name: 'B', phone: '0900000000' }], email: 'b.parent@example.com' }]
  const setUp = async (langs) => {
    const list = [await make(mai, 1, { homeroom_note: 'x', homeroom_note_vi: 'y' }), await make(tom, 1, { homeroom_note: 'x', homeroom_note_vi: 'y' }), await make(zoe, 1, { homeroom_note: 'x', homeroom_note_vi: '' })]
    for (const [i, l] of langs.entries()) if (l) await db.reportSend.set(list[i].report.id, l)
    const reports = await db.reports.list()
    return { list, plan: familyPlan({ reports, students: await db.students.list(), families, sends: await db.reportSend.list(reports.map((r) => r.id)) }) }
  }
  it('one email per family, to that family’s parents only', async () => {
    const { plan } = await setUp(['en', 'vi', 'en'])
    expect(plan.map((p) => [p.name, p.kids.map((k) => k.name), p.to, p.lang])).toEqual([
      ['Test family', ['Mai', 'Tom'], ['a.parent@example.com', 'b.parent@example.com'], 'bi'],
      ['Zoe Example', ['Zoe'], ['zoe.parent@example.com'], 'en'],
    ])
    expect([emailLang(['vi', 'vi']), pdfLangs('bi'), pdfLangs(undefined)]).toEqual(['vi', ['en', 'vi'], []])
  })
  it('attaches each child’s own report in the language chosen for that child', async () => {
    const { list, plan } = await setUp(['bi', 'vi', 'en'])
    const save = vi.fn(async () => ({ id: 'd1' }))
    await draftFamily(plan[0], { settings, period: 'Quarter 2', year: '2026-2027', save })
    const [mail, replace] = save.mock.calls[0]
    expect(mail.attachments.map((a) => a.base64)).toEqual([`${list[0].report.id}/en`, `${list[0].report.id}/vi`, `${list[1].report.id}/vi`])
    expect(mail.attachments.map((a) => a.filename)).toEqual(['Nguyễn Test Mai (English).pdf', 'Nguyễn Test Mai (Tiếng Việt).pdf', 'Tom Test (Tiếng Việt).pdf'])
    expect([mail.to, mail.cc, replace]).toEqual(['a.parent@example.com, b.parent@example.com', 'seth@pra.edu.vn', ''])
  })
  it('a test goes to the tester only', async () => {
    const { plan } = await setUp(['en', 'en', 'en'])
    const save = vi.fn(async () => ({ id: 'd1' }))
    await draftFamily({ ...plan[0], drafted: { id: 'real-draft' } }, { settings, period: 'Quarter 2', year: '2026-2027', testTo: 'me@example.com', save })
    const [mail, replace] = save.mock.calls[0]
    expect([mail.to, mail.cc, replace]).toEqual(['me@example.com', '', ''])
    expect(mail.subject.startsWith('[Test] ')).toBe(true)
  })
  it('stops for a choice not made, a page not translated and a missing address', async () => {
    const { plan } = await setUp(['en', null, 'vi'])
    expect(plan[0].problems).toEqual(['Send in is not chosen for Tom.'])
    await expect(draftFamily(plan[0], { settings, save: vi.fn() })).rejects.toThrow(/not chosen/)
    await expect(draftFamily(plan[1], { settings, save: vi.fn() })).rejects.toThrow(/still has parts in English/)
    expect(familyPlan({ reports: [{ id: 'r', student_id: 'x', student_name: 'Test Student', lang: 'en' }], students: [], families: [], sends: [{ report_id: 'r', lang: 'en' }] })[0].problems).toEqual(['No parent email address on file.'])
  })
  it('stops for an empty comment or a missing level, naming the child and what is missing', async () => {
    const written = { homeroom_note: 'x', homeroom_note_vi: 'y' }
    const done = () => ({ level: 3, comment: 'x', next_focus: 'x' })
    const partial = { ...zoe, partial_from: '11:35' }
    const list = [
      await make(mai, 1, written, (s) => ({ ...done(), ...(s.subject_key === 'math' && { comment: '' }), ...(s.subject_key === 'technology' && { level: null }) })),
      await make({ ...tom, program: 'global' }, 1, written, (s) => ({ ...done(), ...(s.subject_key !== 'science' && { comment: '', next_focus: '' }) })), // Mr. Alex's one comment not written
      await make(zoe, 1, written, (s) => (['math', 'science', 'english'].includes(s.subject_key) ? {} : done())),
    ]
    for (const x of list) await db.reportSend.set(x.report.id, 'en')
    const reports = await db.reports.list()
    const plan = familyPlan({ reports, students: [mai, tom, partial], families, sends: await db.reportSend.list(reports.map((r) => r.id)), settings, sections: await db.sections.list(), teachers })
    expect(plan[0].problems).toEqual([
      'Mai’s report is not finished. Missing: Math Topics (comment); Technology (level).',
      'Tom’s report is not finished. Missing: Mr. Alex (comment, next steps).',
    ])
    await expect(draftFamily(plan[0], { settings, save: vi.fn() })).rejects.toThrow(/Math Topics \(comment\)/)
    expect(plan[1].problems).toEqual([]) // partial day: the academic areas are not on the page
  })
  it('knows a draft made before Send in was changed', async () => {
    const reports = [{ id: 'r', student_id: 'x', student_name: 'Test Student', lang: 'bi' }]
    const at = (updated_at) => familyPlan({ reports, students: [], families: [], sends: [{ report_id: 'r', lang: 'vi', draft_id: 'd', drafted_at: '2027-01-15T03:00:00Z', updated_at }] })[0]
    expect([at('2027-01-15T02:00:00Z').stale, at('2027-01-15T04:00:00Z').stale]).toEqual([false, true])
  })
  it('names the stay for a Global Program family, the quarter for the others', async () => {
    const g = { ...tom, program: 'global', start_date: '2026-11-02', end_date: '2026-12-11' }
    const { report } = await make(g)
    const plan = { lang: 'en', kids: [{ report, student: g, name: 'Tom' }] }
    expect(familyEmail(plan, 'Quarter 2', '2026-2027', settings).subject).toBe('Global Program progress report: Tom')
    expect(familyEmail(plan, 'Quarter 2', '2026-2027', settings).text).toContain('the Global Program (2 November – 11 December 2026)')
    expect(familyEmail({ ...plan, lang: 'vi', kids: [{ report: { template: 'primary', year_group: 'Year 3' }, student: tom, name: 'Tom' }] }, 'Quarter 2', '2026-2027', settings).subject).toBe('Báo cáo tiến bộ học tập Quý 2 của Tom')
  })
})
