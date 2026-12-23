// The printed report is one A4 page: with every box at its limit, in the fullest templates,
// nothing is cut (feedback of 15 September 2026: "I WANT ONE PAGE REPORTS"). Real pdfmake, the real fonts.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import pdfMakeLib from 'pdfmake/build/pdfmake'
import vfs from 'pdfmake/build/vfs_fonts'
import { reportPdfDefinition, HEAD_FONT } from '../src/lib/report/reportPdfLayout.js'
import { normalizeReportSettings } from '../src/lib/report/defaults.js'
import { buildReport, buildSections, templateForStudent, textLimits, skillGroupsFor, teacherGroups, tierOf } from '../src/lib/report/utils.js'
import { TEACHER_SCHEDULE } from '../src/data/staff.js'

const pdfMake = pdfMakeLib.default || pdfMakeLib
pdfMake.addVirtualFileSystem(vfs.default || vfs)
const FILES = ['BeVietnamPro-Medium.ttf', 'BeVietnamPro-Bold.ttf', 'BeVietnamPro-Italic.ttf', 'BeVietnamPro-SemiBoldItalic.ttf']
pdfMake.addVirtualFileSystem(Object.fromEntries(FILES.map((f) => [f, fs.readFileSync(`public/fonts/${f}`).toString('base64')])))
pdfMake.addFonts({ [HEAD_FONT]: { normal: FILES[0], bold: FILES[1], italics: FILES[2], bolditalics: FILES[3] } })

const settings = normalizeReportSettings(null)
const teachers = TEACHER_SCHEDULE.map((t, i) => ({ id: String(i), active: true, ...t }))
const EN = 'He joins in with energy and listens to the ideas of others before he shares his own. His reading aloud is clear, and he now stops to check words he does not know. A good next step is to write full answers, with a reason, rather than one or two words. '
const VI = 'Em tham gia rất tích cực và luôn lắng nghe ý kiến của các bạn trước khi chia sẻ ý kiến của mình. Em đọc to rõ ràng và biết dừng lại để kiểm tra những từ chưa hiểu. Bước tiếp theo là viết câu trả lời đầy đủ, có nêu lý do, thay vì chỉ một hai từ. '
const both = (key, n) => ({ [key]: EN.repeat(5).slice(0, n).trimEnd(), [`${key}_vi`]: VI.repeat(5).slice(0, n).trimEnd() })

function fullReport(level, program = 'regular') {
  const student = { id: 's', full_name: 'Nguyễn Hoàng Minh Anh', nickname: 'Tom', level, program, start_date: '2026-11-02', end_date: '2026-12-11' }
  const t = templateForStudent(settings, student)
  const report = { ...buildReport(student, settings.periods[1], t, settings, 'Mr. Alex'), report_date: '2027-01-15' }
  const lim = textLimits(settings, report)
  Object.assign(report, both('homeroom_note', lim.homeroom_note))
  for (const g of skillGroupsFor(settings, report)) for (const it of g.items) report.skills[it.key] = 3
  let sections = buildSections(report.id, t, settings, { yearGroup: level, teachers, student }).map((s) => ({ ...s, level: 4, score_raw: '45/50', score_pct: 90 }))
  const tier = (s) => tierOf(settings, s, level)
  if (program === 'global') {
    const leads = new Map(teacherGroups(settings, report, sections, teachers).groups.map((g) => [g.lead.id, g]))
    sections = sections.map((s) => (leads.has(s.id) ? { ...s, ...both('comment', lim[leads.get(s.id).academic ? 'academic_comment' : 'specialist_comment']), ...both('next_focus', lim.next_steps) } : s))
  } else sections = sections.map((s) => ({ ...s, ...both('comment', lim[tier(s) === 'academic' ? 'academic_comment' : 'specialist_comment']) }))
  const courseNotes = sections.map((s) => ({ subject_key: s.subject_key, ...both('description', lim[tier(s) === 'academic' ? 'academic_topics' : 'vocational_topics']) }))
  return { report, sections, student, history: [{ report, sections }], cohort: [], courseNotes }
}
const page = async (bundle, lang) => (await reportPdfDefinition(pdfMake, [{ bundle, lang, settings, teachers, schedule: null }], { headFont: HEAD_FONT })).checks[0]

describe('one page, every box at its limit', () => {
  // year group, program, language, the smallest comment size the page has been measured at
  for (const [level, program, lang, size] of [['Kindergarten', 'regular', 'vi', 8], ['Year 1', 'regular', 'vi', 7.75], ['Year 7', 'regular', 'vi', 7.75], ['Year 5', 'global', 'en', 8]]) {
    it(`${level}, ${program}, ${lang}`, async () => {
      const c = await page(fullReport(level, program), lang)
      expect(c.tooFull).toEqual([])
      expect(c.overflow).toBe(0)
      expect(c.untranslated).toBe(0)
      expect(c.bodySize).toBeGreaterThanOrEqual(size)
    }, 240000)
  }
  it('says so when a box is too full, and when a part has no Vietnamese', async () => {
    const b = fullReport('Year 3')
    b.report.homeroom_note = EN.repeat(12)
    b.report.homeroom_note_vi = ''
    const c = await page(b, 'vi')
    expect(c.tooFull).toContain('Homeroom teacher comment')
    expect(c.untranslated).toBe(1)
  }, 240000)
})
