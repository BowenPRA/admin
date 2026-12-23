// Dates in the invoice builder (11 November 2026).
//
// A student who joins or leaves part-way through a quarter pays that quarter's tuition for
// the class days they are here. The office picks the first day (or the last day) and the
// days are counted from the PRA calendar: its quarters, less the weekends, the closed days
// and the make-up days (lib/studentDates.js).
//
// The rule (Bowen, 11 November 2026): tuition is counted in whole weeks. A first day on a
// Wednesday is charged from that week's Monday, and a last day is charged through that
// week's Friday. Meals are not rounded: they are counted from the first day itself to the
// last day itself. The handbook's fees chapter ("Proration") says the same for the office.
//
// Only a quarter the dates cut short is prorated. A quarter that ended before the first day
// (or begins after the last day) keeps its price in the table and is unticked from the
// quarters billed instead: every quarter still prints its price (Bowen, 20 October 2026).

import { classDaysBetween, noClassDays, quartersOf } from './studentDates'
import { billedDays, quarterDays } from './pricing'
import { periodInfo, periodQuarters } from './fees'
import { isoOf, weekday, fullDate, shortDate } from './printFormat'

const at = (iso) => new Date(`${iso}T00:00:00`)
const shift = (iso, n) => { const d = at(iso); d.setDate(d.getDate() + n); return isoOf(d) }

/** The Monday of the week a first day falls in. A Saturday or Sunday counts as the Monday after. */
export function weekStartOf(iso) {
  const g = at(iso).getDay()
  return shift(iso, g === 0 ? 1 : g === 6 ? 2 : 1 - g)
}

/** The Friday of the week a last day falls in. A Saturday or Sunday counts as the Friday before. */
export function weekEndOf(iso) {
  const g = at(iso).getDay()
  return shift(iso, g === 0 ? -2 : g === 6 ? -1 : 5 - g)
}

/** Weeks (Monday to Friday) with at least one class day from `from` to `to`, both included. */
export function classWeeksBetween(calendar, from, to, off = noClassDays(calendar)) {
  const weeks = new Set()
  if (!from || !to) return 0
  for (const d = at(from); isoOf(d) <= to; d.setDate(d.getDate() + 1)) {
    if (d.getDay() !== 0 && d.getDay() !== 6 && !off.has(isoOf(d))) weeks.add(weekStartOf(isoOf(d)))
  }
  return weeks.size
}

/** 'Wed 18 Nov 2026' / 'T4 18/11/2026': a date as the office reads it, whatever the browser shows in the box. */
export const dayEcho = (iso, lang = 'en') => (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso) ? '' : `${weekday(iso, lang === 'vi' ? 'vi' : 'en')} ${fullDate(iso, lang)}`)
/** 'Mon 16 Nov' / 'T2 16/11' */
export const dayEchoShort = (iso, lang = 'en') => (!iso ? '' : `${weekday(iso, lang === 'vi' ? 'vi' : 'en')} ${shortDate(iso, lang)}`)

/** `iso` plus `n` days. */
export const addDays = shift

/** Are the two dates usable together? (A last day before the first day is not.) */
export const datesOk = (opts) => !(opts?.startOn && opts?.endOn && opts.endOn < opts.startOn)

/**
 * One quarter against a first day and a last day (either can be blank).
 *   away      the student is not here at all in this quarter
 *   days      class days charged for tuition, in whole weeks
 *   attended  class days from the first day itself to the last day itself (meals)
 *   from, to  the first and last day charged; weeks  the weeks they cover
 *   cut       the dates make this quarter shorter than a full one
 * The days are the quarter's own number (45) less the class days missed, so a quarter
 * always counts in full when the dates do not touch it.
 */
export function quarterShare(calendar, q, startOn, endOn, off = noClassDays(calendar)) {
  const full = quarterDays(calendar, q.id)
  if ((startOn && startOn > q.end) || (endOn && endOn < q.start)) return { id: q.id, full, away: true, cut: false, days: 0, attended: 0, weeks: 0, from: '', to: '' }
  const missed = (from, to) => (from && from > q.start ? classDaysBetween(calendar, q.start, shift(from, -1), off) : 0)
    + (to && to < q.end ? classDaysBetween(calendar, shift(to, 1), q.end, off) : 0)
  const monday = startOn ? weekStartOf(startOn) : ''
  const friday = endOn ? weekEndOf(endOn) : ''
  const from = monday > q.start ? monday : q.start
  const to = friday && friday < q.end ? friday : q.end
  const days = Math.max(0, full - missed(monday, friday))
  const attended = Math.max(0, full - missed(startOn, endOn))
  return { id: q.id, full, away: false, cut: days < full, days, attended, from, to, weeks: classWeeksBetween(calendar, from, to, off) }
}

/** Every quarter of the calendar against a student's first and last day on this invoice. None without dates. */
export function dateShares(opts, calendar) {
  if ((!opts?.startOn && !opts?.endOn) || !datesOk(opts)) return []
  const off = noClassDays(calendar)
  return quartersOf(calendar).map((q) => quarterShare(calendar, q, opts.startOn || '', opts.endOn || '', off))
}

/**
 * A student's options with a first day and/or a last day changed (`patch` = { startOn } or
 * { endOn }, '' clears one). The quarters the dates cut short are prorated to the days
 * counted; a quarter the old dates cut and the new ones do not goes back to a full one.
 * A quarter prorated by hand that the dates do not touch is left alone. `attend` keeps the
 * class days actually attended, for the meal days.
 */
export function withDates(opts, patch, calendar) {
  const next = { ...opts, ...patch }
  const prorate = { ...(opts.prorate || {}) }
  dateShares(opts, calendar).filter((c) => c.cut).forEach((c) => { delete prorate[c.id] })
  const now = dateShares(next, calendar)
  now.filter((c) => c.cut).forEach((c) => { prorate[c.id] = c.days })
  const attend = Object.fromEntries(now.filter((c) => !c.away && c.attended < c.full).map((c) => [c.id, c.attended]))
  return { ...next, prorate, attend }
}

/** A custom period's class days and weeks, from the calendar. Null until both dates are picked, the right way round. */
export function customPeriod({ customFrom, customTo }, calendar) {
  if (!customFrom || !customTo || customTo < customFrom) return null
  return { days: classDaysBetween(calendar, customFrom, customTo), weeks: classWeeksBetween(calendar, customFrom, customTo) }
}

/**
 * A student's meal days when the plan or the period of the invoice changes to those of `inputs`.
 * By quarter: the quarters billed, less the days a prorated student is not here. A custom period:
 * its two dates (the days stay as they are until both are picked). Otherwise the period's days.
 */
export function mealDaysFor(inputs, opts, calendar) {
  if (inputs.periodId === 'custom') return customPeriod(inputs, calendar)?.days ?? opts.mealDays
  if (inputs.plan === 'quarterly' && periodQuarters(inputs.periodId).length) return billedDays(inputs.billQuarters, opts, calendar)
  return periodInfo(inputs.periodId, calendar).days
}

/**
 * The quarters to bill after a date was picked for `changed` (one of `entries`, the students
 * on the invoice). A ticked quarter that nobody on the invoice is here for (it ended before
 * everyone's first day, or begins after everyone's last day) is unticked. If that leaves
 * none, the first quarter the student is here for is ticked (the last one, for a last day).
 * Returns { quarters, dropped, added }.
 */
export function quartersAfterDates(billQuarters, entries, calendar, changed) {
  const qs = quartersOf(calendar)
  const same = { quarters: billQuarters, dropped: [], added: [] }
  const awayFor = (q, o) => datesOk(o) && ((!!o?.startOn && q.end < o.startOn) || (!!o?.endOn && q.start > o.endOn))
  const dropped = (billQuarters || []).filter((k) => { const q = qs.find((x) => x.id === k); return q && entries.length > 0 && entries.every((e) => awayFor(q, e.opts)) })
  if (!dropped.length) return same
  const kept = billQuarters.filter((k) => !dropped.includes(k))
  if (kept.length) return { quarters: kept, dropped, added: [] }
  const o = changed?.opts || {}
  const here = qs.filter((q) => !awayFor(q, o))
  const q = o.startOn ? here[0] : here[here.length - 1]
  return q ? { quarters: [q.id], dropped, added: [q.id] } : same
}

/**
 * The quarter a new invoice most likely bills, on `today`: the one in progress; in a break,
 * the one about to begin; after the last one, the last. 'q1' when the calendar has no dates.
 */
export function billingQuarter(calendar, today = isoOf(new Date())) {
  const qs = quartersOf(calendar)
  return (qs.find((q) => q.end >= today) || qs[qs.length - 1])?.id || 'q1'
}
