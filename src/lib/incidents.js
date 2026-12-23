import { OFFICE_ACCOUNTS } from '../data/staff'
import { LEVELS } from './fees'
import { todayIso } from './leads'

// Incident reports: one row per incident (supabase/updates-2026-11-03-incidents.sql).
// They take over from the Word reports in the shared drive (HEALTH & SAFETY > NURSE'S
// ROOM > INJURY REPORT) and keep that form's parts: date, time, who, class, where,
// what happened, what was done, the teachers, the parents told, pictures, follow-up.
// A student incident can be written by anyone on staff; a staff incident only by an
// office account, and only office accounts see those.

export const KINDS = ['student', 'staff']

// Each type has its own colour for its chip and the edge of its row. Behaviour is
// called Conduct on a staff incident.
export const TYPES = [
  { id: 'injury', en: 'Injury', vi: 'Thương tích', tone: 'bg-rose-100 text-rose-800', bar: 'border-l-rose-400' },
  { id: 'behaviour', en: 'Behaviour', vi: 'Hành vi', staff: ['Conduct', 'Tác phong'], tone: 'bg-amber-100 text-amber-800', bar: 'border-l-amber-400' },
  { id: 'illness', en: 'Illness', vi: 'Sức khỏe', tone: 'bg-teal-100 text-teal-800', bar: 'border-l-teal-400' },
  { id: 'other', en: 'Other', vi: 'Khác', tone: 'bg-slate-100 text-slate-700', bar: 'border-l-slate-300' },
]

// From the Student Injury Assessment and Response Policy (April 2026, in HEALTH &
// SAFETY > HEALTH PROCEDURES on the shared drive).
export const SEVERITIES = [
  { id: 'minor', en: 'Minor', vi: 'Nhẹ', tone: 'bg-green-100 text-green-800', solid: 'bg-green-600 text-white',
    hint: ['Small cuts, scrapes and bruises, a mild headache, a nosebleed that stops quickly. First aid, then back to class. Tell the parents at pick-up.', 'Vết cắt nhỏ, trầy xước, bầm tím, đau đầu nhẹ, chảy máu cam cầm nhanh. Sơ cứu rồi cho học viên về lớp. Báo phụ huynh khi đón.'] },
  { id: 'moderate', en: 'Moderate', vi: 'Trung bình', tone: 'bg-amber-100 text-amber-800', solid: 'bg-amber-500 text-white',
    hint: ['Deeper cuts, a bump to the head, a sprain or swelling, pain that does not go away. Call the parents once the child is settled.', 'Vết cắt sâu, va đập ở đầu, bong gân hoặc sưng, đau không giảm. Gọi điện cho phụ huynh sau khi học viên đã ổn định.'] },
  { id: 'serious', en: 'Serious', vi: 'Nghiêm trọng', tone: 'bg-red-100 text-red-700', solid: 'bg-red-600 text-white',
    hint: ['A suspected broken bone, a head injury with worrying signs, heavy bleeding, trouble breathing. First aid first; someone else calls the ambulance and the parents. Times matter: write them down.', 'Nghi gãy xương, chấn thương đầu có dấu hiệu đáng lo, chảy máu nhiều, khó thở. Sơ cứu trước; người khác gọi cấp cứu và gọi phụ huynh. Ghi lại giờ của từng việc.'] },
]

// Open: someone is still following it up. Closed: nothing more to do.
export const INCIDENT_STATUSES = [
  { id: 'open', en: 'Follow-up', vi: 'Đang theo dõi', tone: 'bg-sky-100 text-sky-800', dot: 'bg-sky-500', solid: 'bg-sky-600 text-white', hover: 'hover:bg-sky-50' },
  { id: 'closed', en: 'Closed', vi: 'Đã xong', tone: 'bg-green-100 text-green-800', dot: 'bg-green-600', solid: 'bg-green-600 text-white', hover: 'hover:bg-green-50' },
]

const pick = (list, id) => list.find((x) => x.id === id)
export const typeOf = (id) => pick(TYPES, id) || TYPES[TYPES.length - 1]
export const severityOf = (id) => pick(SEVERITIES, id) || null
export const statusOfIncident = (id) => pick(INCIDENT_STATUSES, id) || INCIDENT_STATUSES[0]

/** 'Injury', or 'Conduct' for behaviour on a staff incident. */
export function typeLabel(x, lang = 'en') {
  const ty = typeOf(x?.type)
  if (x?.kind === 'staff' && ty.staff) return ty.staff[lang === 'vi' ? 1 : 0]
  return lang === 'vi' ? ty.vi : ty.en
}
export const label = (item, lang = 'en') => (item ? (lang === 'vi' ? item.vi : item.en) : '')

/** The printed title: an injury is an Injury report, anything else an Incident report. */
export const reportTitleKey = (x) => (x?.type === 'injury' ? 'incInjuryReport' : 'incIncidentReport')

export const studentName = (s) => s?.nickname || s?.full_name || ''

/** The students an incident is about, in the order they were picked; a student no longer on the list is left out. */
export const studentsOf = (x, students = []) => (x?.student_ids || []).map((id) => students.find((s) => s.id === id)).filter(Boolean)

/** 'Year 1' or 'Year 1, Year 2': the year groups of the picked students, in year order. */
export function classesOf(list) {
  const levels = [...new Set(list.map((s) => s.level).filter(Boolean))]
  return levels.sort((a, b) => LEVELS.indexOf(a) - LEVELS.indexOf(b)).join(', ')
}

/** Who an incident is about, as one line: the students' names, or the member of staff. */
export function whoLine(x, students = []) {
  if (x?.kind === 'staff') return x.staff_name || ''
  return studentsOf(x, students).map(studentName).join(', ')
}

/** '14:15' from what the database gives back ('14:15:00'). */
export const timeText = (v) => String(v || '').slice(0, 5)

/**
 * Everyone on staff, for the staff-member and teacher boxes: the office accounts and every
 * active Teachers row (people with no login too), by name. `label` is how a report names
 * them ('Ms. Kiu'); `email` is their sign-in, when they have one.
 */
export function staffPeople(teachers = []) {
  const out = new Map()
  for (const tr of teachers) {
    if (tr.active === false) continue
    const name = `${tr.title ? `${tr.title} ` : ''}${tr.name || ''}`.trim()
    if (!name) continue
    const email = String(tr.email || '').includes('@') ? tr.email.toLowerCase() : ''
    out.set(email || name, { label: name, email })
  }
  for (const a of OFFICE_ACCOUNTS) if (!out.has(a.email)) out.set(a.email, { label: a.name, email: a.email })
  return [...out.values()].sort((a, b) => a.label.replace(/^(Mr|Ms|Mrs|Miss|Dr)\.?\s+/i, '').localeCompare(b.label.replace(/^(Mr|Ms|Mrs|Miss|Dr)\.?\s+/i, '')))
}

export const blankIncident = (kind = 'student', today = todayIso()) => ({
  kind, type: 'injury', severity: '', happened_on: today, happened_at: '',
  student_ids: [], class_label: '', staff_name: '', staff_email: '',
  location: '', description: '', witnesses: '', teacher_on_duty: '', main_teacher: '',
  action_taken: '', parent_contact: '', follow_up: '', status: 'open', files: [],
})

/** The parts a person types or picks; the rest the database sets. */
export const INCIDENT_FIELDS = ['type', 'severity', 'happened_on', 'happened_at', 'student_ids', 'class_label', 'staff_name', 'staff_email',
  'location', 'description', 'witnesses', 'teacher_on_duty', 'main_teacher', 'action_taken', 'parent_contact', 'follow_up', 'status']

/** What still stops a report from saving: a translation key, or ''. */
export function incidentProblem(x) {
  if (!x.happened_on) return 'incNeedsDate'
  if (x.kind === 'student' && !(x.student_ids || []).length) return 'incNeedsStudent'
  if (x.kind === 'staff' && !String(x.staff_name || '').trim()) return 'incNeedsStaff'
  if (!String(x.description || '').trim()) return 'incNeedsWhat'
  return ''
}

/** Newest first: by day, then time, then number. */
export const byNewest = (a, b) => String(b.happened_on || '').localeCompare(String(a.happened_on || ''))
  || timeText(b.happened_at).localeCompare(timeText(a.happened_at))
  || (b.number || 0) - (a.number || 0)

/** Only office accounts delete an incident (the database says the same). */
export const canDeleteIncident = (isOffice) => !!isOffice

const setupHint = 'Incidents are not set up in the database yet. Run supabase/updates-2026-11-03-incidents.sql in Supabase, then reload.'
/** Turns "no such table / bucket" and refusals into something staff can act on. */
export function incidentsError(e) {
  const msg = e?.message || String(e)
  if (/adm_incidents|adm-incidents|bucket not found/i.test(msg) && /does not exist|not found|schema cache|could not find/i.test(msg)) return `${setupHint} (${msg})`
  if (/row-level security/i.test(msg)) return 'Your account cannot save this incident. Teachers can write incidents about students; only office accounts can write about staff.'
  return msg
}
