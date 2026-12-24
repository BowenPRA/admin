// Emails The Current sends by itself (supabase/updates-2026-10-22-mail.sql): the
// thank-you and the office alert for each website form, and scheduled
// newsletters. They wait in the outbox (adm_mail_queue) until the mailer script
// in admin@ (scripts/mailer) sends them. Here: reading the outbox, the wording the
// office edits, and scheduling, approving and cancelling newsletters. Without
// Supabase (offline development) all of it is kept in this browser.

import { supabase, hasSupabase } from './supabaseClient.js'
import { SENDER } from './gmail.js'
import { genId } from './db.js'

export const MAIL_KINDS = {
  enroll_family: { en: 'Thank-you to the family', vi: 'Thư cảm ơn gửi gia đình' },
  enroll_office: { en: 'Alert to the office', vi: 'Thông báo cho văn phòng' },
  web_family: { en: 'Thank-you to the family', vi: 'Thư cảm ơn gửi gia đình' },
  web_office: { en: 'Alert to the office', vi: 'Thông báo cho văn phòng' },
  newsletter: { en: 'Newsletter', vi: 'Bản tin' },
  notice: { en: 'Note to Seth and Bowen', vi: 'Ghi chú cho Seth và Bowen' },
  test: { en: 'Newsletter test', vi: 'Bản tin gửi thử' },
  lesson_teacher: { en: 'Lesson update to the teacher', vi: 'Cập nhật bài giảng cho giáo viên' },
  lesson_office: { en: 'Lesson request to the builder', vi: 'Yêu cầu bài giảng gửi người soạn' },
  trial_family: { en: 'Trial day email to the family', vi: 'Email học thử gửi gia đình' },
  trial_test: { en: 'Trial day email test', vi: 'Email học thử gửi thử' },
  ey_reminder: { en: 'Early Years questions reminder', vi: 'Nhắc trả lời câu hỏi Early Years' },
  menu: { en: 'Weekly menu', vi: 'Thực đơn tuần' },
  menu_test: { en: 'Weekly menu test', vi: 'Thực đơn gửi thử' },
}
export const MAIL_STATUS = {
  waiting: { en: 'Waiting for approval', vi: 'Chờ duyệt', tone: 'amber' },
  ready: { en: 'Waiting to go', vi: 'Chờ gửi', tone: 'sky' },
  sending: { en: 'Sending', vi: 'Đang gửi', tone: 'sky' },
  sent: { en: 'Sent', vi: 'Đã gửi', tone: 'green' },
  failed: { en: 'Not sent', vi: 'Chưa gửi được', tone: 'red' },
  cancelled: { en: 'Cancelled', vi: 'Đã hủy', tone: 'slate' },
  skipped: { en: 'Not sent', vi: 'Không gửi', tone: 'slate' },
}
/** Whether this person approves newsletters (Seth and Bowen). */
export const isApprover = (me) => ['super_admin', 'head'].includes(me?.access)
/** The mailer has not asked for work for this long: something is wrong. */
export const MAILER_LATE_MINUTES = 20

/** A sent email in admin@'s Gmail. */
export const gmailLink = (id) => `https://mail.google.com/mail/?authuser=${encodeURIComponent(SENDER)}#all/${id}`

const setupHint = 'The emails are not set up in the database yet. Run supabase/updates-2026-10-22-mail.sql in Supabase, then reload.'
export function mailError(e) {
  const msg = e?.message || String(e)
  if (/adm_trial_mail|trial_family|trial_test/i.test(msg) && /does not exist|not find|schema cache|violates check constraint/i.test(msg)) return new Error(`The trial email is not set up in the database yet. Run supabase/updates-2026-11-18-trial-email.sql in Supabase, then reload. (${msg})`)
  if (/adm_mail|adm_newsletter_schedule|adm_newsletter_approve|adm_mailer/i.test(msg) && /does not exist|not find|schema cache/i.test(msg)) return new Error(`${setupHint} (${msg})`)
  return new Error(msg)
}
const throwIf = (error) => { if (error) throw mailError(error) }

// Everything but the email itself and the newsletter page it carries.
const COLS = 'id, kind, ref_id, to_addr, bcc_addr, subject, lang, send_at, status, requested_by, requested_at, approved_by, approved_at, cancelled_by, cancelled_at, tries, sent_at, message_id, error, created_at'
const NL_COLS = `${COLS}, print:extra->>print, published_at:extra->>published_at, label:extra->>label, edition:extra->>edition, name:extra->>name, build:extra->build`

// ---------------- the wording ----------------
// As inserted by the SQL file; offline only (the database holds the real ones).
export const DEFAULT_TEMPLATES = {
  enroll_family: {
    on: true,
    subject: { en: 'Enrollment form received: {child}', vi: 'PRA đã nhận được đơn đăng ký học của {child}' },
    body: {
      en: 'Dear {parent},\n\nThank you for sending the enrollment form for {child}. We received it on {date}.\n\nOur admissions team will read it and contact you about the next step.\n\nIf you have a question in the meantime, reply to this email or call us on 0968 49 42 45.\n\nThe Admissions Team\nPalm River Academy English Center',
      vi: 'Kính gửi ba mẹ của {child},\n\nCảm ơn ba mẹ đã gửi đơn đăng ký học cho {child}. PRA đã nhận được đơn vào {date}.\n\nBộ phận tuyển sinh sẽ xem đơn và liên hệ với ba mẹ về bước tiếp theo.\n\nNếu ba mẹ có câu hỏi, vui lòng trả lời email này hoặc gọi cho PRA theo số 0968 49 42 45.\n\nBộ phận tuyển sinh\nTrung tâm Anh ngữ Palm River Academy',
    },
  },
  web_family: {
    on: true,
    subject: { en: 'We have your message', vi: 'PRA đã nhận được tin nhắn của ba mẹ' },
    body: {
      en: 'Dear {name},\n\nThank you for contacting Palm River Academy. {request}\n\nSomeone from the office will reply by email or phone.\n\nIf it is urgent, call us on 0968 49 42 45.\n\nThe Admissions Team\nPalm River Academy English Center',
      vi: 'Kính gửi ba mẹ,\n\nCảm ơn ba mẹ đã liên hệ với Palm River Academy. {request}\n\nVăn phòng sẽ liên hệ lại với ba mẹ qua email hoặc điện thoại.\n\nNếu cần gấp, ba mẹ vui lòng gọi cho PRA theo số 0968 49 42 45.\n\nBộ phận tuyển sinh\nTrung tâm Anh ngữ Palm River Academy',
    },
  },
  office: { on: true, to: 'yvonne@pra.edu.vn, admin@palmriveracademy.edu.vn', approvers: 'seth@pra.edu.vn, bowen@pra.edu.vn' },
  // The trial-day email (lib/trialMail.js, supabase/updates-2026-11-18-trial-email.sql). English only for now.
  trial_family: {
    flag_days: 7,
    guidebook: { on: true, url: 'https://pra.edu.vn/assets/docs/family-guidebook-2026.pdf', name: 'Palm River Academy Family Guidebook 2026.pdf' },
    subject: { en: 'Trial day at Palm River Academy: {first_day}', vi: '' },
    body: {
      en: 'Dear {parent},\n\nWe look forward to welcoming {children} to Palm River Academy.\n\n{schedule}\n\nDoors open at 8:00 and classes start at 8:30, so please arrive between 8:00 and 8:30. Nursery, Kindergarten and Primary finish at 15:15, Lower and Upper Secondary at 15:20.\n\nWhat to bring: a backpack, a water bottle and, if you have them, pens and pencils. There are no books to buy and no uniform: children come in their own clothes, with closed-toe shoes for PE. Early Years children also need spare clothes, and nappies and wipes if they use them.\n\nLunch and two snacks are included on the trial day.\n\nThe trial day fee is 1,600,000 VND per child per day. Please pay it in cash at the beginning of the day. If you then enroll, what you paid for up to three trial days is taken off the tuition.\n\n{form}\n\nComing by Grab? Enter "The Center Hoi An" as the destination, because Palm River Academy does not come up in the app. Our location: https://maps.app.goo.gl/p4RjaNjZ6VimPsAQA\n\nOur Family Guidebook is attached: drop-off and pick-up, sick days, phones, and everything else families need to know. It is also on our website: https://pra.edu.vn/families/handbook/\n\nIf you have a question, reply to this email or call us on 0968 49 42 45.\n\nThe Admissions Team\nPalm River Academy English Center',
      vi: '',
    },
  },
}

// What {schedule} looks like in the preview: the trial lines, then a timetable (lib/trialMail.js).
const TRIAL_SCHEDULE_SAMPLE = 'Tom (Year 5): Wednesday 25 November\nMax (Upper Secondary): Wednesday 25 November, 8:30 to 12:00\n\n'
  + "Tom's timetable, Wednesday 25 November (homeroom teacher Ms. Kiu):\n8:00–8:30 Arrival / Soft Start\n8:30–8:45 Homeroom\n8:45–9:35 English\n9:35–10:25 Science\n10:25–10:45 Snack / Break\n10:45–11:35 Math\n11:35–12:25 Lunch\n12:25–13:15 Boredom\n13:15–14:05 Craft\n14:05–14:25 Snack / Break\n14:25–15:15 Dance\n\n"
  + "Max's timetable, Wednesday 25 November (homeroom teacher Mr. David):\n8:30–8:45 Homeroom\n8:45–10:25 Block 1\n10:25–10:45 Snack / Break\n10:45–12:00 Block 2"

/** The {spots} each email fills in, and what the preview fills them with. */
export const SPOTS = {
  enroll_family: [
    { key: 'child', en: "the child's full name", vi: 'họ tên của con', sample: { en: 'Lê Minh Anh', vi: 'Lê Minh Anh' } },
    { key: 'first_name', en: "the child's first name", vi: 'tên của con', sample: { en: 'Minh Anh', vi: 'Minh Anh' } },
    { key: 'parent', en: "the parent's name (\"parents\" when it is missing)", vi: 'tên phụ huynh ("ba mẹ" nếu không có)', sample: { en: 'Trần Thị Lan', vi: 'Trần Thị Lan' } },
    { key: 'date', en: 'the day the form arrived', vi: 'ngày nhận đơn', sample: { en: 'Thursday 22 October 2026', vi: 'thứ Năm, 22/10/2026' } },
    { key: 'applying_for', en: 'what they are applying for', vi: 'chương trình đăng ký', sample: { en: 'Academic Year 26-27', vi: 'Academic Year 26-27' } },
  ],
  web_family: [
    // Never what they typed: anyone can send this form with somebody else's address (updates-2026-12-23-decisions.sql).
    { key: 'name', en: 'always "parents", never the name they wrote: anyone can send this form with somebody else\'s address', vi: 'luôn là "ba mẹ", không dùng tên đã ghi: ai cũng có thể gửi mẫu này với địa chỉ của người khác', sample: { en: 'parents', vi: 'ba mẹ' } },
    { key: 'request', en: 'one or two sentences about what they asked for (a tour or a call and its day, the Global Program; nothing for a question)', vi: 'một hai câu về điều ba mẹ yêu cầu (tham quan hoặc gọi video và ngày hẹn, Global Program; không có gì nếu chỉ là câu hỏi)', sample: { en: 'You asked for a campus tour on Tuesday 27 October, in the morning. We will confirm the day and time with you.', vi: 'Ba mẹ đã đặt lịch tham quan vào thứ Ba, 27/10/2026, buổi sáng. PRA sẽ xác nhận lại ngày giờ với ba mẹ.' } },
    { key: 'when', en: 'the day and time they asked for', vi: 'ngày giờ ba mẹ chọn', sample: { en: 'Tuesday 27 October, in the morning', vi: 'thứ Ba, 27/10/2026, buổi sáng' } },
  ],
  trial_family: [
    { key: 'parent', en: 'the parent\'s name from the family\'s contacts ("parents" when there is none)', vi: 'tên phụ huynh trong liên hệ của gia đình ("parents" nếu không có)', sample: { en: 'Sarah Miller', vi: 'Sarah Miller' } },
    { key: 'children', en: 'the children on trial, by the name they go by', vi: 'tên các con học thử (tên thường gọi)', sample: { en: 'Tom, Lily and Max', vi: 'Tom, Lily và Max' } },
    { key: 'first_day', en: 'the first trial day', vi: 'ngày học thử đầu tiên', sample: { en: 'Wednesday 25 November', vi: 'Wednesday 25 November' } },
    { key: 'schedule', en: 'one line for each child: class, trial days, and the time or note if there is one; then the class timetable for those days, from the Schedule page (only the hours in the note when it gives a time)', vi: 'mỗi con một dòng: lớp, ngày học thử, và giờ hoặc ghi chú nếu có; sau đó là thời khóa biểu của lớp trong những ngày đó, lấy từ trang Thời khóa biểu (chỉ những giờ trong ghi chú nếu ghi chú có giờ)', sample: { en: TRIAL_SCHEDULE_SAMPLE, vi: TRIAL_SCHEDULE_SAMPLE } },
    { key: 'form', en: 'a request for the enrollment form, with the link, for the children whose form has not come in (nothing when every form is in)', vi: 'lời nhắc điền đơn đăng ký kèm đường link, cho các con chưa có đơn (không có gì nếu đã đủ đơn)', sample: { en: 'Before the trial day, please fill in our online enrollment form for Lily and Max, one form per child, so the teachers can prepare: https://pra.edu.vn/admissions/enroll/', vi: 'Before the trial day, please fill in our online enrollment form for Lily and Max, one form per child, so the teachers can prepare: https://pra.edu.vn/admissions/enroll/' } },
  ],
}
export const sampleVars = (key, lang) => Object.fromEntries((SPOTS[key] || []).map((s) => [s.key, s.sample[lang]]))

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const fill = (t, vars) => Object.entries(vars || {}).reduce((s, [k, v]) => s.split(`{${k}}`).join(v ?? ''), String(t ?? ''))
const paras = (t) => String(t ?? '').replace(/\r/g, '').split(/\n[ \t]*\n/).map((p) => p.replace(/^[ \t\n]+|[ \t\n]+$/g, '')).filter(Boolean)
  .map((p) => `<p style="margin:0 0 14px">${esc(p).replace(/(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)])/g, '<a href="$1" style="color:#116DFF">$1</a>').replace(/\n/g, '<br>')}</p>`).join('')

/**
 * The family's email as the database writes it (adm_mail_family): the language the
 * family used first, then the other. For the preview in the wording window.
 */
export function renderFamily(tpl, lang, vars, varsVi) {
  const first = lang === 'vi' ? 'vi' : 'en'
  const second = first === 'vi' ? 'en' : 'vi'
  const v = (l) => (l === 'vi' ? varsVi : vars)
  const subject = fill(tpl?.subject?.[first], v(first)).trim()
  const t1 = fill(tpl?.body?.[first], v(first)).replace(/^[ \n]+|[ \n]+$/g, '')
  const t2 = fill(tpl?.body?.[second], v(second)).replace(/^[ \n]+|[ \n]+$/g, '')
  const blocks = [[first, t1], ...(t2 ? [[second, t2]] : [])]
  const html = `<div style="max-width:560px;margin:0 auto;padding:24px 18px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#1B2A41">`
    + '<img src="https://pra.edu.vn/assets/img/logo.png" width="134" height="54" alt="Palm River Academy" style="display:block;width:134px;height:54px;border:0;margin:0 0 22px">'
    + blocks.map(([l, t]) => `<div lang="${l}">${paras(t)}</div>`).join('<hr style="border:0;border-top:1px solid #D3E4FF;margin:26px 0">') + '</div>'
  return { subject, text: t2 ? `${t1}\n\n------\n\n${t2}` : t1, html }
}

// ---------------- offline: this browser ----------------
const LS = 'pra-admin-mail-v1'
const lsRead = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}') } catch { return {} } }
const lsWrite = (d) => localStorage.setItem(LS, JSON.stringify(d))
// Wording added after this browser's copy was made (the trial email) comes from the defaults.
const local = () => { const d = lsRead(); d.queue ||= []; d.templates = { ...structuredClone(DEFAULT_TEMPLATES), ...(d.templates || {}) }; return d }
const nowIso = () => new Date().toISOString()

// ---------------- reading ----------------
/** The outbox, newest first: `refs` (forms, messages, issues), `kinds`, `limit`. */
export async function listMail({ refs = null, kinds = null, limit = 200 } = {}) {
  if (!hasSupabase) {
    let rows = local().queue
    if (refs) rows = rows.filter((r) => refs.includes(r.ref_id))
    if (kinds) rows = rows.filter((r) => kinds.includes(r.kind))
    return rows.sort((a, b) => String(b.created_at).localeCompare(a.created_at)).slice(0, limit)
  }
  let req = supabase.from('adm_mail_queue').select(kinds?.length === 1 && kinds[0] === 'newsletter' ? NL_COLS : COLS).order('created_at', { ascending: false }).limit(limit)
  if (refs) {
    if (!refs.length) return []
    req = req.in('ref_id', refs)
  }
  if (kinds) req = req.in('kind', kinds)
  const { data, error } = await req
  throwIf(error)
  return data || []
}

/** The newsletter schedules: every issue's latest one (the live one if there is one). */
export async function listNewsletterJobs(issueIds = null) {
  const rows = (await listMail({ refs: issueIds, kinds: ['newsletter'], limit: 500 })).map(slim)
  const byIssue = {}
  const rank = (r) => (['waiting', 'ready', 'sending'].includes(r.status) ? 3 : r.status === 'sent' ? 2 : 1)
  for (const r of rows) {
    const cur = byIssue[r.ref_id]
    if (!cur || rank(r) > rank(cur) || (rank(r) === rank(cur) && String(r.created_at) > String(cur.created_at))) byIssue[r.ref_id] = r
  }
  return byIssue
}

/** One email in full, for "See the email". */
export async function getMail(id) {
  if (!hasSupabase) return local().queue.find((r) => r.id === id) || null
  const { data, error } = await supabase.from('adm_mail_queue').select('id, subject, html, body, to_addr, bcc_addr, attachments').eq('id', id).maybeSingle()
  throwIf(error)
  return data
}

/** { last_seen, ready, failed }: when the mailer script last asked for work. */
export async function mailerStatus() {
  if (!hasSupabase) return { last_seen: null, ready: local().queue.filter((r) => r.status === 'ready').length, failed: 0, offline: true }
  const { data, error } = await supabase.rpc('adm_mailer_status')
  throwIf(error)
  return data
}

/** Adds `mins`: how long ago the mailer last checked in, worked out when the status was read. */
export const withAge = (status) => (status ? { ...status, mins: status.last_seen ? Math.round((Date.now() - new Date(status.last_seen).getTime()) / 60000) : null } : status)

/** Opens an email's HTML in a new tab. */
export async function openMail(id) {
  const tab = window.open('', '_blank')
  try {
    const m = await getMail(id)
    if (!m) throw new Error('This email no longer exists.')
    const url = URL.createObjectURL(new Blob([m.html || `<pre>${esc(m.body)}</pre>`], { type: 'text/html' }))
    if (tab) tab.location.href = url; else window.open(url, '_blank')
  } catch (e) { tab?.close(); throw mailError(e) }
}

// ---------------- the wording ----------------
export async function listTemplates() {
  if (!hasSupabase) return local().templates
  const { data, error } = await supabase.from('adm_mail_templates').select('key, data, updated_by, updated_at')
  throwIf(error)
  const out = {}
  for (const r of data || []) out[r.key] = { ...r.data, updated_by: r.updated_by, updated_at: r.updated_at }
  return out
}
/**
 * One person's changes to a wording, put onto the wording as it is saved now: a box they changed
 * (`mine` is not what they `opened`) is theirs, every other box stays as it is `now`. So two
 * people changing different boxes (English and Vietnamese, say) both keep their work.
 */
export function mergeWording(opened, mine, now) {
  const plain = (v) => !!v && typeof v === 'object' && !Array.isArray(v)
  if (plain(mine) && plain(now)) {
    return Object.fromEntries([...new Set([...Object.keys(now), ...Object.keys(mine)])].map((k) => [k, mergeWording(opened?.[k], mine[k], now[k])]))
  }
  return JSON.stringify(mine) === JSON.stringify(opened) ? now : mine
}
export async function saveTemplate(key, data) {
  const clean = Object.fromEntries(Object.entries(data).filter(([k]) => !['updated_by', 'updated_at'].includes(k)))
  if (!hasSupabase) { const d = local(); d.templates[key] = clean; lsWrite(d); return clean }
  const { data: rows, error } = await supabase.from('adm_mail_templates').update({ data: clean }).eq('key', key).select('key, data, updated_by, updated_at')
  throwIf(error)
  if (!rows?.length) throw new Error('Only the office can change the wording.')
  return { ...rows[0].data, updated_by: rows[0].updated_by, updated_at: rows[0].updated_at }
}

// ---------------- newsletters ----------------
/** A full outbox row as the list reads it: the newsletter's facts on top, the email and the page left out. */
const slim = (r) => {
  if (!r) return r
  const { extra, ...rest } = r
  delete rest.html
  delete rest.body
  return { ...rest, print: extra?.print ?? r.print, published_at: extra?.published_at ?? r.published_at, label: extra?.label ?? r.label, edition: extra?.edition ?? r.edition, name: extra?.name ?? r.name, build: extra?.build ?? r.build }
}

/**
 * Puts an issue in the outbox. `mail` = { subject, html, text, attachments: [{ url, name }] };
 * `pending` = the page to put on the website ten minutes before (null: already there).
 * `me` is only used offline, to decide whether it needs approval.
 */
export async function scheduleNewsletter({ issue, sendAt, mail, pending = null, round = null, print = null, me }) {
  if (!hasSupabase) {
    const d = local()
    const approver = isApprover(me)
    d.queue.forEach((r) => { if (r.ref_id === issue.id && r.kind === 'newsletter' && ['waiting', 'ready'].includes(r.status)) Object.assign(r, { status: 'cancelled', cancelled_by: me?.email, cancelled_at: nowIso() }) })
    const row = {
      id: genId(), kind: 'newsletter', ref_id: issue.id, to_addr: '', bcc_addr: '(the edition\'s groups)', subject: mail.subject, html: mail.html, body: mail.text,
      attachments: mail.attachments || [], lang: 'en', send_at: new Date(Math.max(Date.parse(sendAt), Date.now())).toISOString(),
      status: approver ? 'ready' : 'waiting', requested_by: me?.email, requested_at: nowIso(), approved_by: approver ? me?.email : null, approved_at: approver ? nowIso() : null,
      tries: 0, created_at: nowIso(), extra: { print, round, label: issue.quarter ? `Quarter ${issue.quarter} · Week ${issue.week}` : issue.issue_date, edition: issue.edition, pending },
    }
    d.queue.push(row)
    lsWrite(d)
    return slim(row)
  }
  const { data, error } = await supabase.rpc('adm_newsletter_schedule', { p_issue: issue.id, p_send_at: sendAt, p_mail: mail, p_pending: pending, p_round: round, p_print: print })
  throwIf(error)
  return slim(data)
}

async function change(rpc, id, offline) {
  if (!hasSupabase) {
    const d = local()
    const row = d.queue.find((r) => r.id === id)
    if (!row) throw new Error('This email no longer exists.')
    offline(row)
    lsWrite(d)
    return slim(row)
  }
  const { data, error } = await supabase.rpc(rpc, rpc === 'adm_mail_retry' ? { p_id: id } : { p_job: id })
  throwIf(error)
  return slim(data)
}
export const approveNewsletter = (id, me) => change('adm_newsletter_approve', id, (r) => {
  if (r.status !== 'waiting') throw new Error('This schedule is not waiting for approval any more. Reload the page.')
  Object.assign(r, { status: 'ready', approved_by: me?.email, approved_at: nowIso(), send_at: new Date(Math.max(Date.parse(r.send_at), Date.now())).toISOString() })
})
export const unscheduleNewsletter = (id, me) => change('adm_newsletter_unschedule', id, (r) => {
  if (!['waiting', 'ready', 'failed'].includes(r.status)) throw new Error('This schedule cannot be cancelled now. Reload the page.')
  Object.assign(r, { status: 'cancelled', cancelled_by: me?.email, cancelled_at: nowIso() })
})
/**
 * A test of a newsletter, to staff only ("[Test]" in front of the subject, a box on
 * top with who sent it and `note`): the scheduled email exactly as it will go
 * (`jobId`), or `mail` = { subject, html, text } made from the issue as it is now.
 * `to` empty sends it to yourself.
 */
export async function sendNewsletterTest({ issueId, jobId = null, mail = null, to = '', note = '', me }) {
  if (!hasSupabase) {
    const d = local()
    const j = jobId ? d.queue.find((r) => r.id === jobId && r.kind === 'newsletter') : null
    if (jobId && !j) throw new Error('This schedule no longer exists. Reload the page.')
    const src = j || { subject: mail?.subject, html: mail?.html, body: mail?.text, attachments: [] }
    const row = { id: genId(), kind: 'test', ref_id: issueId, to_addr: to || me?.email || '', bcc_addr: '', subject: `[Test] ${src.subject}`, html: src.html, body: `${note ? `${note}\n\n` : ''}${src.body || ''}`, attachments: src.attachments || [], status: 'ready', send_at: nowIso(), requested_by: me?.email, created_at: nowIso(), tries: 0, extra: {} }
    d.queue.push(row)
    lsWrite(d)
    return slim(row)
  }
  const { data, error } = await supabase.rpc('adm_newsletter_send_test', { p_issue: issueId, p_job: jobId, p_mail: mail, p_to: to || null, p_note: note || null })
  throwIf(error)
  return slim(data)
}

// ---------------- the trial-day email ----------------
/**
 * Puts a trial email in the outbox (supabase/updates-2026-11-18-trial-email.sql), or with
 * `test` sends it to yourself. `studentIds` = the children it is about (one family); `mail` =
 * { to, subject, text, html, attachments: [{ url, name }] }. The database notes the email on
 * each child's checklist; offline, lib/trialMail.js does that itself.
 */
export async function queueTrialMail({ studentIds, mail, test = false, me }) {
  if (!hasSupabase) {
    const d = local()
    const row = {
      id: genId(), kind: test ? 'trial_test' : 'trial_family', ref_id: studentIds[0], to_addr: test ? me?.email || 'local' : mail.to, bcc_addr: '',
      subject: `${test ? '[Test] ' : ''}${mail.subject}`, html: mail.html, body: mail.text, attachments: mail.attachments || [], lang: 'en',
      status: 'ready', send_at: nowIso(), requested_by: me?.email, created_at: nowIso(), tries: 0, extra: { students: studentIds },
    }
    d.queue.push(row)
    lsWrite(d)
    return slim(row)
  }
  const { data, error } = await supabase.rpc('adm_trial_mail_send', { p_students: studentIds, p_mail: mail, p_test: !!test })
  throwIf(error)
  return slim(data)
}

// ---------------- the weekly menu ----------------
// supabase/updates-2026-12-24-menu.sql. `mail` = { subject, html, text } from lib/menu/email.js. The
// database decides who gets it (parents_menu@ and allstaff@); any office account may schedule it,
// with no approval (Bowen, 24 December 2026).
const menuRow = (kind, menuId, mail, me, more) => ({
  id: genId(), kind, ref_id: menuId, bcc_addr: '', subject: mail.subject, html: mail.html, body: mail.text, attachments: [], lang: 'en',
  status: 'ready', send_at: nowIso(), requested_by: me?.email, created_at: nowIso(), tries: 0, extra: {}, ...more,
})

/** Where a menu's email stands: its live schedule, else the one sent, else the last that failed; null when none. */
export async function menuJob(menuId) {
  const rows = (await listMail({ refs: [menuId], kinds: ['menu'], limit: 50 })).filter((r) => r.status !== 'cancelled')
  const rank = (r) => (['ready', 'sending'].includes(r.status) ? 0 : r.status === 'sent' ? 1 : 2)
  return rows.map(slim).sort((a, b) => rank(a) - rank(b) || String(b.created_at).localeCompare(a.created_at))[0] || null
}

/** Puts the menu in the outbox for `sendAt`, in place of an earlier schedule. */
export async function scheduleMenu({ menuId, sendAt, mail, me }) {
  if (!hasSupabase) {
    const d = local()
    d.queue.forEach((r) => { if (r.ref_id === menuId && r.kind === 'menu' && ['ready', 'failed', 'skipped'].includes(r.status)) Object.assign(r, { status: 'cancelled', cancelled_by: me?.email, cancelled_at: nowIso() }) })
    const row = menuRow('menu', menuId, mail, me, { to_addr: SENDER, bcc_addr: '(the menu families and staff)', send_at: new Date(Math.max(Date.parse(sendAt), Date.now())).toISOString() })
    d.queue.push(row)
    lsWrite(d)
    return slim(row)
  }
  const { data, error } = await supabase.rpc('adm_menu_schedule', { p_menu: menuId, p_send_at: sendAt, p_mail: mail })
  throwIf(error)
  return slim(data)
}
export const unscheduleMenu = (id, me) => change('adm_menu_unschedule', id, (r) => {
  if (!['ready', 'failed', 'skipped'].includes(r.status)) throw new Error('This schedule cannot be cancelled now. Reload the page.')
  Object.assign(r, { status: 'cancelled', cancelled_by: me?.email, cancelled_at: nowIso() })
})

/** The menu as it is now, to staff only. `to` empty sends it to yourself. */
export async function sendMenuTest({ menuId, mail, to = '', me }) {
  if (!hasSupabase) {
    const d = local()
    const row = menuRow('menu_test', menuId, { ...mail, subject: `[Test] ${mail.subject}` }, me, { to_addr: to || me?.email || '' })
    d.queue.push(row)
    lsWrite(d)
    return slim(row)
  }
  const { data, error } = await supabase.rpc('adm_menu_test', { p_menu: menuId, p_mail: mail, p_to: to || null })
  throwIf(error)
  return slim(data)
}

/**
 * "Sending did not finish": the script took this email and never said how it went (adm_mailer_due), so
 * the family may have it already. Send again asks first (Bowen, 23 December 2026).
 */
export const mayHaveGone = (r) => r?.status === 'failed' && /^Sending did not finish/.test(r.error || '')
export const MAY_HAVE_GONE = {
  en: 'This email may have gone already. Have you looked in Sent in admin@’s Gmail? If it is not there, press OK to send it again.',
  vi: 'Email này có thể đã được gửi rồi. Bạn đã xem mục Thư đã gửi trong Gmail của admin@ chưa? Nếu không có ở đó, hãy bấm OK để gửi lại.',
}
export const retryMail = (id) => change('adm_mail_retry', id, (r) => {
  if (!['failed', 'skipped'].includes(r.status)) throw new Error('Only an email that was not sent can be sent again.')
  Object.assign(r, { status: 'ready', send_at: nowIso(), tries: 0, error: null })
})
