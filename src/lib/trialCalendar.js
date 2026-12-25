// The trial calendar (pages/TrialCalendar.jsx, /trials): every trial day (lib/trial.js) and
// every new student's first day, day by day, for the whole staff. Built 24 November 2026 for
// Bowen: "somewhere on The Current a calendar with all our upcoming trial dates". It reads
// the students as they are; nothing here is stored. Since 30 November 2026 it also shows trials
// that have ended, for children who have since enrolled or left (Bowen: keep them for records).

import { isTrial, trialOf, trialDay, trialNote, trialOutcome } from './trial'
import { isEnrolled, isPending } from './studentRecords'
import { classForYearGroup } from './schedule'
import { dayKey } from './printFormat'

const pad = (n) => String(n).padStart(2, '0')
const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const parse = (s) => new Date(`${s}T00:00:00`)
const weekday = (d) => d.getDay() >= 1 && d.getDay() <= 5

/** 'YYYY-MM' of a day. */
export const monthOf = (iso) => String(iso).slice(0, 7)
/** The month `n` months after `month` ('YYYY-MM'). */
export function shiftMonth(month, n) {
  const d = parse(`${month}-01`)
  d.setMonth(d.getMonth() + n)
  return isoOf(d).slice(0, 7)
}
/** The day `n` days after `iso`. */
export function addDays(iso, n) { const d = parse(iso); d.setDate(d.getDate() + n); return isoOf(d) }

/** The weeks of a month as rows of its five weekdays (Monday to Friday); days of the next or last month are null. */
export function monthWeeks(month) {
  const first = parse(`${month}-01`)
  const d = new Date(first)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7)) // back to Monday
  const weeks = []
  while (true) {
    const row = []
    for (let i = 0; i < 5; i++) { const x = new Date(d); x.setDate(d.getDate() + i); row.push(monthOf(isoOf(x)) === month ? isoOf(x) : null) }
    if (row.some(Boolean)) weeks.push(row)
    d.setDate(d.getDate() + 7)
    if (monthOf(isoOf(d)) > month) break
  }
  return weeks
}

/** A child's name for the calendar: nickname, else first name; an all-lowercase name gets capitals (forms come in as typed). */
export function shortName(s) {
  const n = String(s?.nickname || s?.first_name || s?.full_name || '').trim()
  return n && n === n.toLowerCase() ? n.replace(/(^|[\s-])(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase()) : n
}

/** The class a year group is taught in (the timetable's classes), e.g. Year 4 is in "Year 5". */
export function classOf(schedule, level) {
  const c = schedule ? classForYearGroup(schedule, level) : null
  return c ? { key: c.key, name: c.name } : { key: level || '', name: level || '' }
}

/** A colour for each class of the timetable, the same on the calendar and its key. */
const TONES = {
  nursery: 'bg-rose-100 text-rose-800 ring-rose-200',
  kindergarten: 'bg-orange-100 text-orange-800 ring-orange-200',
  year1: 'bg-amber-100 text-amber-900 ring-amber-200',
  year2_3: 'bg-lime-100 text-lime-900 ring-lime-200',
  year5: 'bg-sky-100 text-sky-800 ring-sky-200',
  year7: 'bg-violet-100 text-violet-800 ring-violet-200',
  teens: 'bg-indigo-100 text-indigo-800 ring-indigo-200',
}
export const toneOf = (key) => TONES[key] || 'bg-slate-100 text-slate-700 ring-slate-200'

/**
 * What happens on each weekday from `from` to `to`, PRA's closed days left out:
 * { 'YYYY-MM-DD': [{ s, kind, cls, day, note, outcome }] }.
 * kind 'trial': a trial day; `day` is { n, of } (day 2 of 3); `outcome` is lib/trial.js trialOutcome:
 * 'trial' for a Pending student, else what became of them ('joined', 'not_joined', 'left').
 * With `records` (30 Nov 2026, Bowen: past trials stay visible after the child enrolls) the trial
 * days of Enrolled and Past students are there too; without it only Pending students' trials.
 * kind 'start': the first day of a student who is not on trial: a Pending student with a start
 * date, or an Enrolled one whose start date is still to come (`today`), unless that day is already
 * one of their trial days. A Pending student whose trial has ended is no longer on trial: a start date
 * after it is shown (Bowen, 23 December 2026). Only with `starts`.
 * `closed` is a Set of closed days (lib/studentDates.js noClassDays).
 */
export function calendarEntries(students, { from, to, today, closed = new Set(), starts = true, records = true, schedule = null }) {
  const out = {}
  const add = (iso, e) => { (out[iso] ||= []).push(e) }
  for (const s of students || []) {
    const tr = trialOf(s)
    const outcome = trialOutcome(s)
    if (tr && (isTrial(s) || records)) {
      const a = tr.from > from ? tr.from : from
      const b = tr.to < to ? tr.to : to
      for (let d = a; d <= b; d = addDays(d, 1)) {
        if (!weekday(parse(d)) || closed.has(d)) continue
        add(d, { s, kind: 'trial', cls: classOf(schedule, s.level), day: trialDay(tr, d), note: trialNote(s), outcome })
      }
    }
    const start = String(s.start_date || '').slice(0, 10)
    const trialOver = !!tr && tr.to < today && start > tr.to
    if (starts && (!isTrial(s) || trialOver) && (isPending(s) || isEnrolled(s))) {
      if (!start || start < from || start > to) continue
      // Add student fills in today: for a Pending child that is the day they were typed in, not a first day anyone chose (as on Home).
      if (isPending(s) && start === dayKey(s.created_at)) continue
      if (isEnrolled(s) && start < today) continue
      if (tr && records && start >= tr.from && start <= tr.to) continue // already there as a trial day
      add(start, { s, kind: 'start', cls: classOf(schedule, s.level), day: null, note: '' })
    }
  }
  const order = (schedule?.classes || []).map((c) => c.key)
  const rank = (e) => { const i = order.indexOf(e.cls.key); return i < 0 ? 99 : i }
  const done = (e) => (e.kind === 'trial' && e.outcome !== 'trial' ? 1 : 0)
  for (const list of Object.values(out)) list.sort((x, y) => rank(x) - rank(y) || done(x) - done(y) || shortName(x.s).localeCompare(shortName(y.s)))
  return out
}

/** The entries of one day grouped by class, in timetable order: [{ cls, items }]. */
export function byClass(list) {
  const groups = []
  for (const e of list) {
    const g = groups.find((x) => x.cls.key === e.cls.key)
    if (g) g.items.push(e); else groups.push({ cls: e.cls, items: [e] })
  }
  return groups
}

/**
 * The coming days as plain text, like Yvonne's "Upcoming students" email to all staff:
 *   Wed 25 Nov
 *   - Year 1: Lan (trial)
 * `label(iso)` writes the day; `words` is { trial, start }.
 */
export function comingText(days, entries, { label, words, title }) {
  const lines = [title, '']
  for (const d of days) {
    lines.push(label(d))
    for (const g of byClass(entries[d])) {
      const kids = g.items.map((e) => `${shortName(e.s)} (${[e.kind === 'trial' ? words.trial : words.start, e.day && e.day.of > 1 ? `${e.day.n}/${e.day.of}` : '', e.note].filter(Boolean).join(', ')})`)
      lines.push(`- ${g.cls.name}: ${kids.join(', ')}`)
    }
    lines.push('')
  }
  return lines.join('\n').trim()
}
