// The Short-term tab on Students (23 December 2026): who is on a short stay, and what is still
// missing about them. It only reads the records; nothing here is saved.
//
// Who counts as short-term:
// - a stay that is the Global Program (lib/program.js: from the dates where they decide, else saved);
// - a Pending student with an expected end date: they are coming for a while, whatever the dates
//   make their program (a family coming from 5 January to 31 March is Regular by the 60% rule,
//   and the office still has to plan for the day they leave);
// - anyone whose first and last day are both known and no more than SHORT_STAY_WEEKS apart, so that
//   same child stays on the tab after they are set to Enrolled.
// A Pending student with no last day is listed under 'dates' (Dates missing): nobody has said yet
// whether they are staying. One who is staying needs no last day, and leaves the tab once Enrolled.
// An Enrolled student with a longer stay, or no last day and not Global, is not short-term.

import { isPending, isPast, endDateOf } from './studentRecords'
import { programInfo } from './program'
import { currentQuarter } from './studentDates'
import { trialOf, schoolDays } from './trial'
import { shortDate, fullDate } from './printFormat'
import { formFor, parentEmails } from './onboarding'

/** About one quarter: a stay this long or shorter is a short one. */
export const SHORT_STAY_WEEKS = 13

const isoOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const localToday = () => isoOf(new Date())
const day = (v) => (/^\d{4}-\d{2}-\d{2}/.test(String(v || '')) ? String(v).slice(0, 10) : '')
/** Days from `a` to `b`: 1 from today to tomorrow. */
export const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000)

/** '5 Jan' / '5/1', with the year only when the day is more than half a year away: in December, 5 January needs none. */
export const nearDay = (iso, lang = 'en', today = localToday()) => (!iso ? '' : Math.abs(daysBetween(today, iso)) <= 183 ? shortDate(iso, lang) : fullDate(iso, lang))

/**
 * One student's short stay, or null when they are not on one:
 * { group, from, to, weekdays, left, trial }.
 * `group`: 'here' (the stay has begun), 'coming' (it starts on `from`), 'dates' (a first or last day
 * is missing, or they are the wrong way round) or 'finished' (the last day has gone by: Past students
 * who finished this quarter, and anyone not yet set to Past). `left` is the days until the last day,
 * null when the stay has not begun or the last day is not known.
 */
export function shortStayOf(s, calendar, today = localToday()) {
  const from = day(s?.start_date)
  const to = day(endDateOf(s))
  const bounded = !!from && !!to && to >= from
  const short = programInfo(s, calendar).program === 'global'
    || (isPending(s))
    || (bounded && daysBetween(from, to) < SHORT_STAY_WEEKS * 7)
  if (!short) return null
  const out = { from, to, weekdays: bounded ? schoolDays(from, to) : 0, left: null, trial: trialOf(s) }
  if (isPast(s)) {
    const q = currentQuarter(calendar, today)
    return to && q && to >= q.start && to <= today ? { ...out, group: 'finished' } : null
  }
  if (!bounded) return { ...out, group: 'dates' }
  if (to < today) return { ...out, group: 'finished' }
  if (from > today) return { ...out, group: 'coming' }
  return { ...out, group: 'here', left: daysBetween(today, to) }
}

/** "Mia": a full name of one word has no family name yet. Words in brackets do not count. */
export const surnameMissing = (s) => String(s?.full_name || '').replace(/\(.*?\)/g, ' ').trim().split(/\s+/).filter(Boolean).length < 2

/**
 * What is still missing for a short stay, as [{ key, part, field }] or, for the form, { key, form }:
 * where the student window opens to fill it in, or the enrollment form to check.
 * `ctx` = { students, families, enrollments } (`enrollments` null when it was not read: nothing is said).
 */
export function missingFor(s, stay, { students = [], families = [], enrollments = null } = {}, today = localToday()) {
  const out = []
  const add = (key, part, field) => out.push({ key, part, field })
  if (!isPast(s)) {
    if (stay.to && stay.to < today) add('setPast', 'overview', 'status')
    else if (isPending(s) && stay.from && stay.from <= today) add('setEnrolled', 'overview', 'status')
    if (stay.from && stay.to && stay.to < stay.from) add('order', 'dates', 'end_date')
    if (!stay.from) add('first', 'dates', 'start_date')
    if (!stay.to) add('last', 'dates', 'end_date')
  }
  if (surnameMissing(s)) add('surname', 'overview', 'full_name')
  if (!s.photo) add('photo', 'overview', 'photo')
  const form = formFor(s, enrollments)
  if (form && !form.checked_at) out.push({ key: 'form', form: form.id })
  if (!isPast(s) && !parentEmails(s, families.find((f) => f.id === s.family_id), students).length) add('email', 'family', 'parents_email')
  return out
}

const nameOf = (s) => s.nickname || s.full_name || ''
/** Siblings next to each other: families in the order of their first child under `keyOf`, then by name; the eldest first inside a family. */
export function siblingsTogether(items, keyOf = () => '') {
  const byFamily = new Map()
  for (const x of items) {
    const k = x.s.family_id || `student:${x.s.id}`
    byFamily.set(k, [...(byFamily.get(k) || []), x])
  }
  const first = (list) => list.map((x) => `${keyOf(x)}|${nameOf(x.s).toLowerCase()}`).sort()[0]
  return [...byFamily.values()].map((list) => ({ list: [...list].sort((a, b) => String(a.s.dob || '9999').localeCompare(String(b.s.dob || '9999')) || nameOf(a.s).localeCompare(nameOf(b.s))), key: first(list) }))
    .sort((a, b) => a.key.localeCompare(b.key)).flatMap((x) => x.list)
}

/**
 * The tab's groups, in order: here now, one for each first day still to come, dates missing (the
 * first day known soonest first), finished this quarter (the latest first). Empty groups are left out.
 * [{ id, kind: 'here' | 'coming' | 'dates' | 'finished', date, items: [{ s, stay }] }]
 */
export function shortStayGroups(students, calendar, today = localToday()) {
  const all = students.map((s) => ({ s, stay: shortStayOf(s, calendar, today) })).filter((x) => x.stay)
  const of = (kind) => all.filter((x) => x.stay.group === kind)
  const out = []
  const push = (id, kind, items, date = '') => { if (items.length) out.push({ id, kind, date, items }) }
  push('here', 'here', siblingsTogether(of('here'), (x) => x.stay.to))
  const coming = of('coming')
  for (const d of [...new Set(coming.map((x) => x.stay.from))].sort()) push(`from-${d}`, 'coming', siblingsTogether(coming.filter((x) => x.stay.from === d)), d)
  push('dates', 'dates', siblingsTogether(of('dates'), (x) => x.stay.from || x.stay.trial?.from || '9999'))
  const upsideDown = (d) => String(99999999 - Number((d || '').replace(/-/g, '') || 0)).padStart(8, '0')
  push('finished', 'finished', siblingsTogether(of('finished'), (x) => upsideDown(x.stay.to)))
  return out
}

/** A group's heading: "Here now", "Starting Tuesday 5 January", "Dates missing", "Finished in Quarter 2". */
export function shortTitle(g, t, lang, quarter) {
  if (g.kind === 'here') return t('stHereNow')
  if (g.kind === 'dates') return t('stDatesMissing')
  if (g.kind === 'finished') return t('stFinishedQuarter', { quarter })
  const how = lang === 'vi' ? { weekday: 'long', day: 'numeric', month: 'numeric' } : { weekday: 'long', day: 'numeric', month: 'long' }
  return t('stStarting', { date: new Date(`${g.date}T00:00:00`).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB', how) })
}
