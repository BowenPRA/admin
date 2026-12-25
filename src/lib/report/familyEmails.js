// The report emails to families: one Gmail draft per family in admin@'s Drafts, each
// child's report attached in the language chosen under Send in (Reports), Mr. Seth in
// copy. Nothing is sent from here: the office reads each draft and sends it from Gmail.
//
// Send in decides, per child: English = the English PDF, Tiếng Việt = the Vietnamese
// PDF, Both = both. The email is in English when every child's choice is English, in
// Vietnamese when every child's is Tiếng Việt, and in both languages otherwise.

import { firstName, isProgramReport, templateOf, stayLine, studentSections, emptyParts } from './utils'
import { reportPdf, reportFilename } from './reportPdf'
import { loadReportBundle } from './loaders'
import { parentEmails } from '../onboarding'
import { blobToBase64 } from '../pdf'
import { createDraftUpload } from '../gmail'

export const REPORT_CC = 'seth@pra.edu.vn'
const PHONE = '0968 49 42 45'

/** The PDFs a Send in choice asks for. */
export const pdfLangs = (lang) => (lang === 'bi' ? ['en', 'vi'] : lang === 'vi' ? ['vi'] : lang === 'en' ? ['en'] : [])
/** The email's language for the children's choices: English, Tiếng Việt, or both. */
export const emailLang = (langs) => (langs.every((l) => l === 'en') ? 'en' : langs.every((l) => l === 'vi') ? 'vi' : 'bi')

const listEn = (xs) => (xs.length < 2 ? xs[0] || '' : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
const listVi = (xs) => (xs.length < 2 ? xs[0] || '' : `${xs.slice(0, -1).join(', ')} và ${xs[xs.length - 1]}`)
const possessive = (name) => `${name}’s`
/** "Quarter 1" -> "Quý 1"; anything else as it is. */
const periodVi = (p) => String(p || '').replace(/^Quarter\s+/i, 'Quý ')
const yearText = (y) => String(y || '').replace('-', '–')

/**
 * The families of a period's reports, each with its children, addresses, email language
 * and whatever stops a draft. `sends` are adm_report_send rows. With `settings` and `sections`
 * (every report's), an empty comment the report needs or a missing level stops it too; `teachers`
 * (the Teachers page) says who writes what on a Global Program report. `notes` are the period's course descriptions.
 * Returns [{ key, name, family, kids: [{ report, student, send, name }], to, lang, problems, drafted, stale }]
 */
export function familyPlan({ reports, students, families, sends, settings = null, sections = null, notes = null, teachers = [] }) {
  const studentOf = new Map(students.map((s) => [s.id, s]))
  const familyOf = new Map(families.map((f) => [f.id, f]))
  const sendOf = new Map((sends || []).map((x) => [x.report_id, x]))
  const groups = new Map()
  for (const report of reports) {
    const student = studentOf.get(report.student_id) || { id: report.student_id, full_name: report.student_name }
    const key = student.family_id && familyOf.has(student.family_id) ? student.family_id : `solo:${report.id}`
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push({ report, student, send: sendOf.get(report.id) || null, name: firstName(student) || report.student_name })
  }
  return [...groups.entries()].map(([key, kids]) => {
    kids.sort((a, b) => String(a.student.full_name || '').localeCompare(String(b.student.full_name || '')))
    const family = familyOf.get(key) || null
    const to = parentEmails(kids[0].student, family, students).filter((e) => e.includes('@'))
    const problems = []
    for (const k of kids) {
      if (!k.send?.lang) problems.push(`Send in is not chosen for ${k.name}.`)
      else if (k.send.lang !== 'en' && k.report.lang !== 'bi') problems.push(`${k.name}’s report has no Vietnamese page.`)
      const empty = settings && sections ? emptyParts(settings, k.report, studentSections(settings, sections.filter((s) => s.report_id === k.report.id), k.student), teachers) : []
      if (empty.length) problems.push(`${k.name}’s report is not finished. Missing: ${empty.join('; ')}.`)
    }
    if (!to.length) problems.push('No parent email address on file.')
    const ids = new Set(kids.map((k) => k.send?.draft_id || ''))
    const drafted = ids.size === 1 && !ids.has('') ? {
      id: kids[0].send.draft_id, messageId: kids[0].send.draft_message_id, at: kids[0].send.drafted_at, by: kids[0].send.drafted_by,
    } : kids.find((k) => k.send?.draft_id) ? { partial: true, id: kids.find((k) => k.send?.draft_id).send.draft_id } : null
    // Anything the PDFs show, changed after the draft was made: the draft has the old PDFs. That is the language,
    // a level or comment, a course description of the class, and the report itself (the homeroom comment, the
    // learner skills, the date) until it is Sent: setting that status is a change of its own.
    // Two seconds' grace: noting the draft is itself a save of the Send in row.
    const after = (at) => !!at && new Date(at) - new Date(drafted.at) > 2000
    const stale = !!drafted?.at && kids.some((k) => after(k.send?.updated_at) || (k.report.status !== 'sent' && after(k.report.updated_at))
      || (sections || []).some((s) => s.report_id === k.report.id && after(s.updated_at))
      || (notes || []).some((n) => n.year_group === k.report.year_group && after(n.updated_at)))
    return {
      key, family, kids, to, problems, drafted, stale,
      name: family?.name || kids[0].student.full_name || kids[0].report.student_name,
      lang: problems.length ? null : emailLang(kids.map((k) => k.send.lang)),
    }
  }).sort((a, b) => String(a.name).localeCompare(String(b.name)))
}

// A Global Program report covers the child's stay, not a quarter (since 18 November 2026), so a
// family whose reports are all Global Program ones is told that, with the stay's dates when the
// children share them: `program` = { en, vi, stay, stay_vi }.
const ENGLISH = (names, period, year, program = null) => {
  const one = names.length === 1
  const what = program ? `the ${program.en}${program.stay ? ` (${program.stay})` : ''}` : `${period} of the ${year} academic year`
  return {
    subject: `${program ? program.en : period} progress report${one ? '' : 's'}: ${listEn(names)}`,
    paras: [
      `Dear parents of ${listEn(names)},`,
      one ? `Attached is ${possessive(names[0])} progress report for ${what}.`
        : `Attached are the progress reports of ${listEn(names)} for ${what}.`,
      `${one ? `The report shows ${possessive(names[0])}` : 'Each report shows the child’s'} progress in each learning area, with comments from the teachers. The key at the bottom of the page explains the five levels.`,
      `If you have a question about the report${one ? '' : 's'}, reply to this email or call us on ${PHONE}.`,
      'Thank you for your support.',
      'Palm River Academy English Center',
    ],
  }
}

const VIETNAMESE = (names, period, year, program = null) => {
  const one = names.length === 1
  return {
    subject: `Báo cáo tiến bộ học tập ${program ? program.vi : period} của ${listVi(names)}`,
    paras: [
      `Kính gửi ba mẹ của ${listVi(names)},`,
      program
        ? `PRA xin gửi ba mẹ ${one ? 'báo cáo' : 'các báo cáo'} tiến bộ học tập của ${listVi(names)} trong thời gian theo học ${program.vi}${program.stay_vi ? `, ${program.stay_vi}` : ''} (${one ? 'file' : 'các file'} đính kèm).`
        : `PRA xin gửi ba mẹ ${one ? 'báo cáo' : 'các báo cáo'} tiến bộ học tập ${period}, năm học ${year} của ${listVi(names)} (${one ? 'file' : 'các file'} đính kèm).`,
      `${one ? 'Báo cáo cho biết con' : 'Mỗi báo cáo cho biết con'} tiến bộ thế nào ở từng lĩnh vực học tập, kèm nhận xét của thầy cô. Phần chú thích ở cuối trang giải thích năm mức độ tiến bộ.`,
      `Nếu ba mẹ có câu hỏi về báo cáo, ba mẹ vui lòng trả lời email này hoặc gọi cho PRA theo số ${PHONE}.`,
      `Cảm ơn ba mẹ đã đồng hành cùng ${listVi(names)} trong việc học.`,
      'Trung tâm Anh ngữ Palm River Academy',
    ],
  }
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const htmlOf = (paras) => paras.map((p) => `<p style="margin:0 0 12px">${esc(p)}</p>`).join('')

/** The program every report of the family is for (Global Program), or null: { en, vi, stay, stay_vi }. */
function programOf(plan, settings) {
  if (!settings || !plan.kids.length || !plan.kids.every((k) => isProgramReport(settings, k.report))) return null
  const t = templateOf(settings, plan.kids[0].report)
  if (plan.kids.some((k) => templateOf(settings, k.report)?.key !== t?.key)) return null
  const stays = (lang) => [...new Set(plan.kids.map((k) => stayLine(k.student, lang)))]
  const same = (lang) => (stays(lang).length === 1 ? stays(lang)[0] : '')
  return { en: t.program || t.name, vi: t.program_vi || t.program || t.name, stay: same('en'), stay_vi: same('vi') }
}

/**
 * The family's email: { subject, text, html }. `period` and `year` as on the reports ("Quarter 1", "2026-2027").
 * With `settings`, a family whose reports are all Global Program reports is written to about the program and the stay.
 */
export function familyEmail(plan, period, year, settings = null) {
  const names = plan.kids.map((k) => k.name)
  const program = programOf(plan, settings)
  const en = ENGLISH(names, period, yearText(year), program)
  const vi = VIETNAMESE(names, periodVi(period), yearText(year), program)
  const parts = plan.lang === 'vi' ? [vi] : plan.lang === 'en' ? [en] : [en, vi]
  const style = 'font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#1b2a41'
  return {
    subject: parts.map((p) => p.subject).join(' / '),
    text: parts.map((p) => p.paras.join('\n\n')).join('\n\n——————————\n\n'),
    html: `<div style="${style}">${parts.map((p) => htmlOf(p.paras)).join('<hr style="border:none;border-top:1px solid #d5dbe3;margin:20px 0">')}</div>`,
  }
}

/**
 * Builds the family's PDFs and saves the draft. Replaces the family's earlier draft when it
 * has one (so Drafts never holds two), unless this is a test. A test goes to `testTo` only,
 * with no copy, "[Test]" in the subject, and is not noted anywhere.
 * `save` is the Gmail call (swapped in tests). Returns { id, messageId, link, replaced, files }.
 */
export async function draftFamily(plan, { settings, teachers, schedule, period, year, cc = REPORT_CC, testTo = '', save = createDraftUpload, onStep = () => {} }) {
  if (plan.problems.length) throw new Error(plan.problems.join(' '))
  const attachments = []
  for (const kid of plan.kids) {
    onStep(`building ${kid.name}’s report`)
    const bundle = await loadReportBundle(kid.report.id, settings)
    for (const lang of pdfLangs(kid.send.lang)) {
      const { blob, checks } = await reportPdf([{ bundle, lang }], { settings, teachers, schedule, title: reportFilename(bundle, lang).replace(/\.pdf$/, '') })
      const c = checks?.[0] || {}
      const which = lang === 'vi' ? 'Vietnamese' : 'English'
      if (c.overflow) throw new Error(`${possessive(kid.name)} ${which} report is too full, so some text would be cut off. Fix it in the editor first.`)
      if (lang === 'vi' && c.untranslated) throw new Error(`${possessive(kid.name)} Vietnamese report still has parts in English. Translate them first.`)
      attachments.push({ filename: reportFilename(bundle, lang), base64: await blobToBase64(blob), type: 'application/pdf' })
    }
  }
  const mail = familyEmail(plan, period, year, settings)
  onStep('saving the draft')
  const d = await save({
    to: testTo || plan.to.join(', '),
    cc: testTo ? '' : cc,
    subject: testTo ? `[Test] ${mail.subject}` : mail.subject,
    text: mail.text, html: mail.html, attachments,
  }, testTo ? '' : plan.drafted?.id || '')
  return { ...d, files: attachments.map((a) => a.filename) }
}
