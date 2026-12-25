// Expected end dates against the PRA calendar (To-Do #37). The quarters come from the
// calendar the app already keeps (db.getCalendar: the copy saved in Settings, or
// DEFAULT_CALENDAR in fees.js), the same one attendance and the invoices use.
//
// The end date only informs. Attendance stops expecting the student after it
// (attendanceSummary.js, pages/Attendance.jsx, Home), the invoice builder leaves them
// out of quarters that begin after it, Home and Students show who finishes this
// quarter, and Create reports leaves out a student on the roll for under 60% of the
// quarter (reportShare). Nothing here changes a student's status, an amount, a rate or
// a pro-rating.

import { endDateOf, isEnrolled } from './studentRecords'
import { shortDate, fullDate } from './printFormat'
import { periodQuarters, DEFAULT_CALENDAR } from './fees'

const isoOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const localToday = () => isoOf(new Date())

/** The calendar's quarters that have both dates, in order. */
export const quartersOf = (calendar) => (calendar?.quarters || []).filter((q) => q.start && q.end)

/**
 * The quarter "this quarter" means on `today`: the one it falls in; between two
 * quarters, the one that has just ended; before the year, the first.
 */
export function currentQuarter(calendar, today = localToday()) {
  const qs = quartersOf(calendar)
  return qs.find((q) => q.start <= today && today <= q.end) || [...qs].reverse().find((q) => q.end < today) || qs[0] || null
}

/**
 * Enrolled students expected to finish by the end of this quarter, the earliest first.
 * Someone whose end date has already gone by stays on the list until the office sets
 * them to Past: the status never changes by itself.
 */
export function finishingThisQuarter(students, calendar, today = localToday()) {
  const q = currentQuarter(calendar, today)
  if (!q) return { quarter: null, students: [] }
  const list = students.filter((s) => isEnrolled(s) && endDateOf(s) && endDateOf(s) <= q.end)
    .sort((a, b) => endDateOf(a).localeCompare(endDateOf(b)) || (a.nickname || a.full_name || '').localeCompare(b.nickname || b.full_name || ''))
  return { quarter: q, students: list }
}

const datesOf = (calendar) => (calendar?.closed || calendar?.makeup ? calendar
  : !calendar?.schoolYear || calendar.schoolYear === DEFAULT_CALENDAR.schoolYear ? DEFAULT_CALENDAR : {})

/**
 * The weekdays without classes, as a Set of 'YYYY-MM-DD': the calendar's closed days and
 * its make-up days. A calendar saved in Settings before these lists existed (3 November
 * 2026) has neither, so it borrows DEFAULT_CALENDAR's when it is for the same school year.
 */
export function noClassDays(calendar) {
  const cal = datesOf(calendar)
  const out = new Set(cal.makeup || [])
  for (const r of cal.closed || []) {
    const [a, b = a] = [].concat(r)
    for (const d = new Date(`${a}T00:00:00`); isoOf(d) <= b; d.setDate(d.getDate() + 1)) out.add(isoOf(d))
  }
  return out
}

/** Class days from `from` to `to`, both included: the weekdays the calendar does not close. */
export function classDaysBetween(calendar, from, to, off = noClassDays(calendar)) {
  let n = 0
  if (!from || !to) return n
  for (const d = new Date(`${from}T00:00:00`); isoOf(d) <= to; d.setDate(d.getDate() + 1)) {
    if (d.getDay() !== 0 && d.getDay() !== 6 && !off.has(isoOf(d))) n += 1
  }
  return n
}

/** Whether PRA has classes on this day: a weekday the academic calendar does not close. A make-up day is not one until it is used. */
export const isClassDay = (calendar, date) => classDaysBetween(calendar, date, date) > 0

/** A make-up day of the calendar: PRA may or may not be open, and no list says which until somebody is marked. */
export const isMakeupDay = (calendar, date) => (datesOf(calendar).makeup || []).includes(date)

/** The first class day after `date`, or '' when the calendar has none left (the next year is not in yet). */
export function nextClassDay(calendar, date) {
  const off = noClassDays(calendar)
  const d = new Date(`${date}T00:00:00`)
  for (let i = 0; i < 120; i++) {
    d.setDate(d.getDate() + 1)
    if (calendar?.lastDay && isoOf(d) > calendar.lastDay) return ''
    if (d.getDay() !== 0 && d.getDay() !== 6 && !off.has(isoOf(d))) return isoOf(d)
  }
  return ''
}

/**
 * The share of a period's class days a student must be on the roll for to get its progress
 * report: 60% (Bowen, 11 December 2026; half from 3 November). It also decides Regular or
 * Global (lib/program.js). 45 class days need 27, 44 need 27 too.
 */
export const REPORT_SHARE_PCT = 60
export const enoughDays = (days, of) => days * 100 >= of * REPORT_SHARE_PCT

/**
 * Leavers and late joiners (Bowen and the head teacher, 3 November 2026; 60% since 11 December):
 * a student gets a progress report for a period when they are on the roll for at least
 * REPORT_SHARE_PCT of its class days, from their start date (or the period's first day) to their expected end date (or
 * its last day). Days away ill or traveling still count: it is the days enrolled, not the
 * days attended. `period` has `start` and `end` (a report period or a calendar quarter).
 * `joined` and `left` are the dates that cut the period short, blank when they do not.
 */
export function reportShare(s, period, calendar) {
  if (!period?.start || !period?.end) return { days: 0, of: 0, enough: true, joined: '', left: '' }
  const off = noClassDays(calendar)
  const start = String(s?.start_date || '').slice(0, 10)
  const end = endDateOf(s)
  const joined = start > period.start ? start : ''
  const left = end && end < period.end ? end : ''
  const of = classDaysBetween(calendar, period.start, period.end, off)
  const days = classDaysBetween(calendar, joined || period.start, left || period.end, off)
  return { days, of, enough: enoughDays(days, of), joined, left }
}

/** '8 Oct' / '8/10', with the year when it is not this year's. */
export const dayText = (iso, lang = 'en', today = localToday()) => (!iso ? '' : iso.slice(0, 4) === today.slice(0, 4) ? shortDate(iso, lang) : fullDate(iso, lang))

/**
 * The quarters an invoice is for, from the invoice builder's choices: the quarters
 * ticked when paying by quarter, otherwise the period's. None for a custom period
 * (weekly, trial day), which has no quarter to compare with.
 */
export function invoiceQuarters(inputs, calendar) {
  const ids = inputs?.plan === 'quarterly' ? (inputs.billQuarters?.length ? inputs.billQuarters : ['q1']) : periodQuarters(inputs?.periodId)
  return quartersOf(calendar).filter((q) => ids.includes(q.id))
}

/**
 * How a student's expected end date bears on an invoice for these quarters: null when
 * it does not (no end date, no quarters, or every quarter begins on or before it).
 * Otherwise `after` are the quarters that begin after it, `first` the earliest of them,
 * and `out` is true when that is all of them: the builder then leaves the student off
 * unless someone adds them by hand.
 */
export function endOnInvoice(s, quarters) {
  const end = endDateOf(s)
  if (!end || !quarters?.length) return null
  const after = quarters.filter((q) => q.start > end)
  if (!after.length) return null
  return { end, after, first: after[0], out: after.length === quarters.length }
}
