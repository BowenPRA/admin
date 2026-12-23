// The staff log (pages/StaffLog.jsx, printed by pages/PrintStaffLog.jsx): Ms. Hien's
// monthly timesheet (Bảng chấm công) in The Current. Her own list of people
// (adm_staff), teachers or not, and one mark per person per day (adm_staff_days).
// Tables: supabase/updates-2026-12-16-staff-log.sql.
//
// The words of the staff log and the cover pages are here and in lib/cover.js
// (useW), not in lib/i18n.jsx, as the Lessons page keeps its own.

import { useT } from './i18n'
import { OFFICE_ACCOUNTS, OTHER_STAFF, hasLogin } from '../data/staff'
import { teachersIn, teacherDay, sameTeacher, hm } from './schedule'

/** L('English', 'Tiếng Việt') in the app's language. */
export function useW() {
  const { lang } = useT()
  return { L: (en, vi) => (lang === 'vi' && vi ? vi : en), lang }
}

// ---- Dates ----
const pad = (n) => String(n).padStart(2, '0')
export const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const today = () => isoOf(new Date())
const parse = (iso) => new Date(`${iso}T00:00:00`)
export const addDays = (iso, n) => { const d = parse(iso); d.setDate(d.getDate() + n); return isoOf(d) }
/** 1 Monday … 7 Sunday. */
export const isoWeekday = (iso) => parse(iso).getDay() || 7
export const monthKey = (iso) => iso.slice(0, 7)
export const addMonths = (key, n) => { const [y, m] = key.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}` }
/** Every date of a 'YYYY-MM' month. */
export const monthDates = (key) => {
  const [y, m] = key.split('-').map(Number)
  const n = new Date(y, m, 0).getDate()
  return Array.from({ length: n }, (_, i) => `${key}-${pad(i + 1)}`)
}
const WD = { en: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'], vi: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] }
/** 'Th' / 'T5' over a day's column. */
export const wdShort = (iso, lang) => WD[lang === 'vi' ? 'vi' : 'en'][parse(iso).getDay()]
/** 'Thursday 17 December' / 'Thứ Năm, 17/12' */
export const longDay = (iso, lang) => (lang === 'vi'
  ? `${['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][parse(iso).getDay()]}, ${Number(iso.slice(8))}/${Number(iso.slice(5, 7))}`
  : parse(iso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }))
/** 'Thu 17 Dec' / 'T5 17/12' */
export const shortDay = (iso, lang) => (lang === 'vi'
  ? `${WD.vi[parse(iso).getDay()]} ${Number(iso.slice(8))}/${Number(iso.slice(5, 7))}`
  : parse(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }))
/** 'December 2026' / 'Tháng 12/2026' */
export const monthTitle = (key, lang) => (lang === 'vi'
  ? `Tháng ${Number(key.slice(5))}/${key.slice(0, 4)}`
  : parse(`${key}-01`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }))
export const DAY_NAMES = { en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], vi: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] }

// ---- Times ----
/** '07:45:00' or '7:45' -> '07:45' for <input type="time">, or ''. */
export const timeValue = (x) => { const v = hm(x); return v ? v.padStart(5, '0') : '' }
export const minutesOf = (x) => { const v = hm(x); if (!v) return null; const [h, m] = v.split(':').map(Number); return h * 60 + m }
export const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}` }

// ---- Marks ----
// `code` is what the monthly sheet shows, as on a Vietnamese timesheet: X a day
// worked, X/2 half a day, P leave (nghỉ phép), Ô sick (ốm), KL unpaid (không
// lương), V absent without leave (vắng), – a day off that is not counted.
// `worked` is how much of a working day it counts for; `away` marks the ones a
// teacher's lessons need cover for.
export const STAFF_STATUSES = [
  { key: 'in', code: 'X', en: 'In', vi: 'Đi làm', worked: 1, on: 'bg-green-600 text-white border-green-600', soft: 'bg-green-100 text-green-800', cell: 'text-green-700', stripe: 'shadow-[inset_4px_0_0_#16a34a]' },
  { key: 'half', code: 'X/2', en: 'Half day', vi: 'Nửa ngày', worked: 0.5, on: 'bg-lime-600 text-white border-lime-600', soft: 'bg-lime-100 text-lime-800', cell: 'text-lime-700', stripe: 'shadow-[inset_4px_0_0_#65a30d]' },
  { key: 'leave', code: 'P', en: 'Leave', vi: 'Nghỉ phép', away: true, on: 'bg-sky-600 text-white border-sky-600', soft: 'bg-sky-100 text-sky-800', cell: 'text-sky-700', stripe: 'shadow-[inset_4px_0_0_#0284c7]' },
  { key: 'sick', code: 'Ô', en: 'Sick', vi: 'Nghỉ ốm', away: true, on: 'bg-violet-600 text-white border-violet-600', soft: 'bg-violet-100 text-violet-800', cell: 'text-violet-700', stripe: 'shadow-[inset_4px_0_0_#7c3aed]' },
  { key: 'unpaid', code: 'KL', en: 'Unpaid', vi: 'Không lương', away: true, on: 'bg-amber-500 text-white border-amber-500', soft: 'bg-amber-100 text-amber-800', cell: 'text-amber-700', stripe: 'shadow-[inset_4px_0_0_#f59e0b]' },
  { key: 'absent', code: 'V', en: 'Absent', vi: 'Vắng', away: true, on: 'bg-red-600 text-white border-red-600', soft: 'bg-red-100 text-red-700', cell: 'text-red-700', stripe: 'shadow-[inset_4px_0_0_#dc2626]' },
  { key: 'off', code: '–', en: 'Day off', vi: 'Ngày nghỉ', on: 'bg-slate-600 text-white border-slate-600', soft: 'bg-slate-100 text-slate-600', cell: 'text-slate-400', stripe: 'shadow-[inset_4px_0_0_#94a3b8]' },
]
export const STATUS_OF = Object.fromEntries(STAFF_STATUSES.map((s) => [s.key, s]))
/** Longer words for the legend and the tooltips. */
export const STATUS_LONG = {
  in: ['At work', 'Đi làm'], half: ['Half a day', 'Làm nửa ngày'], leave: ['Leave (paid)', 'Nghỉ phép'], sick: ['Sick', 'Nghỉ ốm'],
  unpaid: ['Unpaid leave', 'Nghỉ không lương'], absent: ['Absent without notice', 'Vắng không phép'], off: ['Day off, not counted', 'Ngày nghỉ, không tính'],
}
export const isAway = (status) => !!STATUS_OF[status]?.away

/**
 * Minutes late (time in after the usual start), or 0. On a half day, someone who
 * comes in from midday (or the middle of their usual hours, if that is earlier)
 * works the second half: they are not late.
 */
export function lateBy(person, mark) {
  if (!mark || !['in', 'half'].includes(mark.status)) return 0
  const a = minutesOf(mark.time_in)
  const b = minutesOf(person?.usual_in)
  if (a == null || b == null || a <= b) return 0
  const end = minutesOf(person?.usual_out)
  const secondHalf = Math.min(12 * 60, end != null && end > b ? (b + end) / 2 : 12 * 60)
  return mark.status === 'half' && a >= secondHalf ? 0 : a - b
}

// ---- People ----
export const TITLES = ['Mr.', 'Ms.', 'Mrs.', '']
// Suggestions for the Job box; anything can be typed.
export const JOBS = [
  ['Head of Academy', 'Giám đốc học thuật'], ['Teacher', 'Giáo viên'], ['Teaching assistant', 'Trợ giảng'], ['Office', 'Văn phòng'], ['Kitchen', 'Nhà bếp'],
  ['Cleaning', 'Tạp vụ'], ['Security', 'Bảo vệ'], ['Driver', 'Tài xế'], ['Maintenance', 'Bảo trì'],
]
const JOB_ORDER = JOBS.map(([en]) => en.toLowerCase())
// The Job box suggests in the app's language, so a job is saved as 'Kitchen' or as 'Nhà bếp': both are the same job.
const jobOf = (job) => { const v = String(job || '').trim().normalize('NFC').toLowerCase(); return JOBS.find((pair) => pair.some((x) => x.normalize('NFC').toLowerCase() === v)) }
/** 'kitchen' for 'Kitchen' and for 'Nhà bếp'; any other job as typed, in small letters. */
export const jobKey = (job) => (jobOf(job)?.[0] || String(job || '').trim()).toLowerCase()
/** The job in the app's language when it is one of the suggestions. */
export const jobLabel = (job, lang) => { const j = jobOf(job); return j ? (lang === 'vi' ? j[1] : j[0]) : String(job || '').trim() }

/** 'Mr. David' */
export const staffName = (p) => [String(p?.title || '').trim(), String(p?.name || '').trim()].filter(Boolean).join(' ')
/** Whether a person usually works on a date's weekday. */
export const worksOn = (p, iso) => (Array.isArray(p?.work_days) && p.work_days.length ? p.work_days : [1, 2, 3, 4, 5]).map(Number).includes(isoWeekday(iso))

/** Teachers first, then assistants, the office and the rest; by name within each. People who have left go last. */
export function sortStaff(list) {
  const rank = (p) => { const i = JOB_ORDER.indexOf(jobKey(p.job)); return i < 0 ? JOB_ORDER.length : i }
  return [...list].sort((a, b) => (a.active === false) - (b.active === false) || rank(a) - rank(b) || String(a.name || '').localeCompare(String(b.name || '')))
}

export const blankPerson = () => ({ title: 'Ms.', name: '', job: '', email: '', usual_in: '07:45', usual_out: '16:30', work_days: [1, 2, 3, 4, 5], note: '', active: true })

/** "Ms. Thắm V" -> { title: 'Ms.', name: 'Thắm V' } */
export function splitTitle(full) {
  const m = String(full || '').trim().match(/^(mr|ms|mrs|dr)\.?\s+(.+)$/i)
  return m ? { title: `${m[1][0].toUpperCase()}${m[1].slice(1).toLowerCase()}.`, name: m[2].trim() } : { title: '', name: String(full || '').trim() }
}

// The same person always gets the same id, so two office computers that open the page at the same
// moment, or a person whose name was changed on the staff log, never make a second row.
function idFor(text) {
  let hex = ''
  for (let seed = 1; hex.length < 32; seed += 1) {
    let h = 2166136261 ^ (seed * 16777619)
    for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619)
    h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909)
    hex += ((h ^ (h >>> 16)) >>> 0).toString(16).padStart(8, '0')
  }
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

/** The weekdays someone is on the Schedule (1 Monday … 5 Friday), or Monday to Friday when they are not on it. */
function daysOnSchedule(schedule, name) {
  const days = schedule ? [1, 2, 3, 4, 5].filter((d) => teacherDay(schedule, name, d - 1).length) : []
  return days.length ? days : [1, 2, 3, 4, 5]
}

/**
 * Everyone on staff The Current knows of, less anyone already on the staff log (same login,
 * same name, or the same id under a new name): the Teachers page, the office, and names only on
 * the Schedule (Ms. Vi). [{ id, title, name, email, job, work_days, from }]. The page adds them by
 * itself (joinStaff). A name only on the Schedule has no job yet; a teacher with no login (part
 * time) works the days they have lessons.
 */
export function peopleToAdd({ teachers = [], schedule = null, staff = [] }) {
  const out = []
  const taken = (p) => [...staff, ...out].some((x) => x.id === p.id || (p.email && x.email && x.email.toLowerCase() === p.email.toLowerCase()) || sameTeacher(staffName(x), staffName(p)) || sameTeacher(x.name, p.name))
  const jobs = new Map(OFFICE_ACCOUNTS.filter((a) => a.job).map((a) => [a.email, a.job]))
  const add = (p) => {
    const who = { ...p, id: idFor((p.email || staffName(p)).normalize('NFC').toLowerCase()) }
    if (p.name && !taken(who)) out.push({ ...who, work_days: p.email ? [1, 2, 3, 4, 5] : daysOnSchedule(schedule, staffName(p)) })
  }
  for (const t of teachers) {
    if (t.active === false || !String(t.name || '').trim()) continue
    add({ title: t.title || '', name: t.name.trim(), email: hasLogin(t) ? t.email : '', job: jobs.get(String(t.email).toLowerCase()) || 'Teacher', from: 'teachers' })
  }
  for (const a of OFFICE_ACCOUNTS) {
    add({ title: a.title || '', name: a.name, email: a.email, job: a.job || (a.access === 'admin' ? 'Office' : 'Teacher'), from: 'office' })
  }
  for (const a of OTHER_STAFF) add({ title: a.title, name: a.name, email: a.email, job: a.job, from: 'office' })
  for (const full of schedule ? teachersIn(schedule) : []) {
    add({ ...splitTitle(full), email: '', job: '', from: 'schedule' })
  }
  return out
}

/** The rows that put `people` (from peopleToAdd) on the staff log, with the usual hours. */
export const joinRows = (people) => people.map(({ id, title, name, email, job, work_days }) => ({ ...cleanPerson({ ...blankPerson(), title, name, email, job, work_days }), id }))

/** Whether The Current would put this person back by itself: they can be marked as left, not deleted. */
export const comesBack = (person, { teachers, schedule, staff }) => {
  const rest = staff.filter((p) => p.id !== person.id)
  return peopleToAdd({ teachers, schedule, staff: rest }).length > peopleToAdd({ teachers, schedule, staff }).length
}

/** A person ready to save: blanks as null, times as 'HH:MM'. */
export function cleanPerson(p) {
  return {
    ...p,
    name: String(p.name || '').trim(), title: String(p.title || '').trim() || null, job: String(p.job || '').trim() || null,
    email: String(p.email || '').trim().toLowerCase() || null, note: String(p.note || '').trim() || null,
    usual_in: timeValue(p.usual_in) || null, usual_out: timeValue(p.usual_out) || null,
    work_days: (p.work_days || []).map(Number).sort(),
    // Only when the window showed the box: the column is newer than the table (supabase/updates-2026-12-23-birthday.sql).
    ...('birthday' in p && { birthday: String(p.birthday || '').slice(0, 10) || null }),
    active: p.active !== false,
  }
}

/** A mark ready to save. */
export const cleanMark = (m) => ({
  staff_id: m.staff_id, on_date: m.on_date, status: m.status || 'in',
  time_in: timeValue(m.time_in) || null, time_out: timeValue(m.time_out) || null, note: String(m.note || '').trim() || null,
})

/**
 * Only what was changed on a person's day, ready to save: the rest of the mark
 * stays as it is in the database, whatever this page loaded earlier, so two
 * people working on one day keep each other's times and notes.
 */
export function markPatch(staffId, date, patch) {
  const clean = cleanMark(patch)
  return { staff_id: staffId, on_date: date, ...Object.fromEntries(['status', 'time_in', 'time_out', 'note'].filter((k) => k in patch).map((k) => [k, clean[k]])) }
}

/** What would go with a mark that is taken off: 'in 07:40, out 11:30, "Dentist"', or '' for a mark with no time or note. */
export const markExtras = (mark, L = (en) => en) => [
  timeValue(mark?.time_in) && `${L('in', 'đến')} ${timeValue(mark.time_in)}`,
  timeValue(mark?.time_out) && `${L('out', 'về')} ${timeValue(mark.time_out)}`,
  String(mark?.note || '').trim() && `"${mark.note.trim()}"`,
].filter(Boolean).join(', ')

// ---- A month ----
/**
 * Totals for each person over a month's marks: { worked (days, a half day is
 * 0.5), late (days), leave, sick, unpaid, absent, off, marked }.
 */
export function monthTotals(person, marks) {
  const t = { worked: 0, late: 0, leave: 0, sick: 0, unpaid: 0, absent: 0, off: 0, half: 0, marked: 0 }
  for (const m of marks) {
    const st = STATUS_OF[m.status]
    if (!st) continue
    t.marked += 1
    t.worked += st.worked || 0
    if (m.status in t) t[m.status] += 1
    if (lateBy(person, m) > 0) t.late += 1
  }
  return t
}

/** '20', '19.5' ('19,5' in Vietnamese) */
export const daysText = (n, lang) => { const t = Number.isInteger(n) ? String(n) : n.toFixed(1); return lang === 'vi' ? t.replace('.', ',') : t }

// ---- When the tables are not there yet ----
export const staffTablesMissing = (e) => /adm_staff|adm_covers/.test(e?.message || '') && /(does not exist|schema cache|PGRST205|Could not find)/i.test(e?.message || '')
export const SETUP_FILE = 'supabase/updates-2026-12-16-staff-log.sql'
/** A message someone can act on. */
export function staffError(e, L = (en) => en) {
  const m = e?.message || String(e)
  if (staffTablesMissing(e)) return L(`The staff log is not set up yet: run ${SETUP_FILE} in Supabase > SQL Editor.`, `Chưa cài đặt chấm công: chạy ${SETUP_FILE} trong Supabase > SQL Editor.`)
  if (/row-level security|not allowed/i.test(m)) return L('Your account cannot change this: the staff log is for the office and the head teacher.', 'Tài khoản của bạn không sửa được mục này: chấm công dành cho văn phòng và trưởng chuyên môn.')
  return m
}
