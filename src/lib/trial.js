// Trial students: Pending students booked to try some days in class.
//
// `trial_from` and `trial_to` are the first and last trial day ('YYYY-MM-DD'). On those
// days the register lists the student at the top of their year group (pages/Attendance.jsx),
// and Home shows them to the teachers of that class and to the office. Everything else
// treats them as Pending: no progress reports, not counted as enrolled, invoiced as usual.
// Setting them to Enrolled ends the trial; the dates stay as a record. Since 30 November 2026
// (Bowen: trial dates kept for records and invoices) that record is shown whatever the status:
// the student window has a Trial days box for everyone, the trial calendar shows finished trials
// with what became of them (trialOutcome), and a trial that has started is never removed. Needs
// supabase/updates-2026-10-26-trial-students.sql (StudentModal only sends the dates once set).
// `trial_note` (the trial's time or a note) and the trial email need
// supabase/updates-2026-11-18-trial-email.sql.

import { isPending, isEnrolled } from './studentRecords'
import { shortDate } from './printFormat'

const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const parse = (s) => new Date(`${s}T00:00:00`)
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const weekend = (d) => d.getDay() === 0 || d.getDay() === 6

/** The trial's first and last day, or null when none is set. A last day before the first counts as a one-day trial. */
export function trialOf(s) {
  const from = String(s?.trial_from || '').slice(0, 10)
  const to = String(s?.trial_to || '').slice(0, 10)
  return from ? { from, to: to && to >= from ? to : from } : null
}
/** A Pending student with trial days. Enrolled and Past students are not, whatever dates they keep. */
export const isTrial = (s) => isPending(s) && !!trialOf(s)
/** On trial on this day: in class, so on the register. */
export const onTrial = (s, date) => { const tr = isTrial(s) ? trialOf(s) : null; return !!tr && tr.from <= date && date <= tr.to }

/**
 * What became of a student's trial, for the record, or null with no trial days: 'trial' while they
 * are Pending, 'joined' once Enrolled, and for a Past student 'left' when their end date is after
 * the trial (they joined, then left) or 'not_joined' when it is not.
 */
export function trialOutcome(s) {
  const tr = trialOf(s)
  if (!tr) return null
  if (isPending(s)) return 'trial'
  if (isEnrolled(s)) return 'joined'
  const end = String(s?.end_date || '').slice(0, 10)
  return end && end > tr.to ? 'left' : 'not_joined'
}
/** The first trial day has come: the trial is part of the record and is no longer removed, only corrected. */
export const trialStarted = (s, today = localToday()) => { const tr = trialOf(s); return !!tr && tr.from <= today }
/**
 * Trial days that can still come off (1 December 2026, Bowen: easy to take a child off the trial
 * calendar while they stay Pending): before the first trial day, or for a Pending student after it
 * when the register has no present or late mark on those days (the child never came). A trial the
 * child came to stays as the record. `marks` from trialMarks, null while not read.
 */
export function canRemoveTrial(s, marks, today = localToday()) {
  if (!trialOf(s)) return false
  if (!trialStarted(s, today)) return true
  return isPending(s) && !!marks && marks.present + marks.late === 0
}
/**
 * Earlier trial days, oldest first: [{ from, to, change: 'moved' | 'removed', on: 'YYYY-MM-DD', by }].
 * Kept by the database (supabase/updates-2026-11-30-trial-history.sql) whenever trial days are moved
 * or taken off; empty until that file has run.
 */
export function trialHistoryOf(s) {
  const list = Array.isArray(s?.trial_history) ? s.trial_history : []
  return list.filter((h) => h && h.from).map((h) => {
    const at = h.at ? new Date(h.at) : null
    return { from: String(h.from).slice(0, 10), to: String(h.to || h.from).slice(0, 10), change: h.change === 'removed' ? 'removed' : 'moved', on: at && !isNaN(at) ? iso(at) : '', by: h.by || '' }
  })
}
/** The register on the trial days, from the student's attendance rows: { present, late, absent, marked }. */
export function trialMarks(tr, rows) {
  const out = { present: 0, late: 0, absent: 0, marked: 0 }
  for (const r of rows || []) {
    const d = String(r.date || '').slice(0, 10)
    if (!tr || d < tr.from || d > tr.to || !(r.status in out)) continue
    out[r.status]++
    out.marked++
  }
  return out
}

/** The day itself when it is a weekday, else the Monday after. */
export const nextSchoolDay = (date = localToday()) => { const d = parse(date); while (weekend(d)) d.setDate(d.getDate() + 1); return iso(d) }
/** The last day of `n` school days (weekdays) starting on `from`. */
export function addSchoolDays(from, n) {
  const d = parse(nextSchoolDay(from))
  for (let left = Math.max(1, n) - 1; left > 0;) { d.setDate(d.getDate() + 1); if (!weekend(d)) left-- }
  return iso(d)
}
/** Weekdays from `from` to `to`, both counted. */
export function schoolDays(from, to) {
  let n = 0
  for (const d = parse(from); iso(d) <= to; d.setDate(d.getDate() + 1)) if (!weekend(d)) n++
  return n
}
/** Which trial day `date` is: { n, of }, e.g. day 2 of 3. */
export const trialDay = (tr, date) => ({ n: schoolDays(tr.from, date), of: schoolDays(tr.from, tr.to) })

/** 'Tue 27 Oct' / 'T3, 27 thg 10'. */
export const trialDayLabel = (date, lang = 'en') => parse(date).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
/** 'Tue 27 Oct' or 'Tue 27 Oct – Thu 29 Oct'. */
export const trialLine = (tr, lang = 'en') => (tr.to === tr.from ? trialDayLabel(tr.from, lang) : `${trialDayLabel(tr.from, lang)} – ${trialDayLabel(tr.to, lang)}`)

/** '26–28 Oct', '30 Oct – 2 Nov' or '26/10 – 28/10': short enough for a tag on a list. */
export function trialShort(tr, lang = 'en') {
  if (tr.to === tr.from) return shortDate(tr.from, lang)
  if (lang !== 'vi' && tr.from.slice(0, 7) === tr.to.slice(0, 7)) return `${Number(tr.from.slice(8))}–${shortDate(tr.to, lang)}`
  return `${shortDate(tr.from, lang)} – ${shortDate(tr.to, lang)}`
}

/** The trial's time or note ("8:30 to 9:00, with a parent"), or ''. Needs supabase/updates-2026-11-18-trial-email.sql. */
export const trialNote = (s) => String(s?.trial_note || '').trim()

// The trial email (lib/trialMail.js, supabase/updates-2026-11-18-trial-email.sql): one email
// to each trial family before the first trial day. When it goes, the database notes it on each
// child's new-student checklist: onboarding.steps.trial_mail = { at, by, job, for, to }, `for`
// being the first trial day it was written for.

/** How many days before the first trial day the flag turns urgent, unless the wording says otherwise. */
export const TRIAL_FLAG_DAYS = 7
/** The trial email noted on this child, or null. */
export function trialMailOf(s) {
  const ob = s?.onboarding
  return ob && typeof ob === 'object' && !Array.isArray(ob) ? ob.steps?.trial_mail || null : null
}
const daysUntil = (iso, today) => Math.round((parse(iso) - parse(today)) / 86400000)
/**
 * Where the trial email stands for one child, or null when there is nothing to say (no trial,
 * or the trial has started and none went: too late to matter).
 * { sent: it went for these trial days, moved: one went for other days (the trial moved since),
 *   soon: not sent and the first trial day is `flagDays` days away or less, rec, tr }.
 */
export function trialMailState(s, { today = localToday(), flagDays = TRIAL_FLAG_DAYS } = {}) {
  const tr = isTrial(s) ? trialOf(s) : null
  if (!tr) return null
  const rec = trialMailOf(s)
  const sent = !!rec && String(rec.for || '').slice(0, 10) === tr.from
  if (!sent && tr.from < today) return null
  return { sent, moved: !!rec && !sent, soon: !sent && daysUntil(tr.from, today) <= Number(flagDays ?? TRIAL_FLAG_DAYS), rec, tr }
}

/**
 * Trial students for Home, the first trial day first: `today` are in class today, `coming`
 * start later, and `ended` (only with `withEnded`) finished in the last 30 days and are
 * still Pending, waiting for the office to set them to Enrolled or Past.
 */
export function trialsFor(students, { groups = null, today = localToday(), withEnded = false } = {}) {
  const list = students.filter((s) => isTrial(s) && (!groups || groups.includes(s.level)))
    .map((s) => ({ s, tr: trialOf(s) }))
    .sort((a, b) => a.tr.from.localeCompare(b.tr.from) || (a.s.nickname || a.s.full_name || '').localeCompare(b.s.nickname || b.s.full_name || ''))
  // 30 days, not two weeks: a trial that ended the day before the winter break is still asked about after it.
  const monthAgo = (() => { const d = parse(today); d.setDate(d.getDate() - 30); return iso(d) })()
  return {
    today: list.filter((x) => x.tr.from <= today && today <= x.tr.to),
    coming: list.filter((x) => x.tr.from > today),
    ended: withEnded ? list.filter((x) => x.tr.to < today && x.tr.to >= monthAgo) : [],
  }
}
