// Home's list of trial children and new students, by day (components/home/TrialDays.jsx).

import { isEnrolled, isPending } from './studentRecords'
import { isTrial, trialOf, trialsFor } from './trial'
import { dayKey } from './printFormat'
import { allergyText } from './allergies'

/** What the allergy box says, or '' when it only says there is none ("No", "Không", "N/A"). */
export const allergyOf = (s) => allergyText(s?.allergies)

const nameOf = (s) => s.nickname || s.full_name || ''

/**
 * Students whose first day is today or later and who are not on trial, as on the trial calendar:
 * enrolled ones, and pending ones with a start date. A pending student added today has today as their
 * start date only because the form fills it in, so they are left out until it is changed.
 */
export function startersFor(students, { groups = null, today }) {
  return students.filter((s) => {
    const start = String(s.start_date || '').slice(0, 10)
    if (!start || start < today || !(isEnrolled(s) || isPending(s)) || (groups && !groups.includes(s.level))) return false
    const tr = trialOf(s)
    if (tr && start >= tr.from && start <= tr.to) return false // already listed as a trial day
    if (isTrial(s) && (tr.to >= today || start <= tr.to)) return false
    return !(isPending(s) && start === today && dayKey(s.created_at) === today)
  }).map((s) => ({ s, tr: null, kind: 'start', day: String(s.start_date).slice(0, 10) }))
}

/**
 * [{ id: 'ended' | 'YYYY-MM-DD', rows: [{ s, tr, kind: 'trial' | 'start' | 'ended', day }] }]: first the
 * trials that are over and wait for an answer (office), then today, with everyone on a trial day
 * today, then each later first day in order. Children of one family stand together.
 */
export function homeDays(students, { groups = null, today, withEnded = false }) {
  const trials = trialsFor(students, { groups, today, withEnded })
  const rows = [
    ...trials.today.map((x) => ({ ...x, kind: 'trial', day: today })),
    ...trials.coming.map((x) => ({ ...x, kind: 'trial', day: x.tr.from })),
    ...startersFor(students, { groups, today }),
  ]
  const family = (x) => x.s.family_id || x.s.id
  const byDay = new Map()
  rows.forEach((x) => byDay.set(x.day, [...(byDay.get(x.day) || []), x]))
  const together = (list) => {
    const sorted = [...list].sort((a, b) => nameOf(a.s).localeCompare(nameOf(b.s)))
    const order = [...new Set(sorted.map(family))]
    return sorted.sort((a, b) => order.indexOf(family(a)) - order.indexOf(family(b)))
  }
  const days = [...byDay].sort(([a], [b]) => a.localeCompare(b)).map(([id, list]) => ({ id, rows: together(list) }))
  return trials.ended.length ? [{ id: 'ended', rows: trials.ended.map((x) => ({ ...x, kind: 'ended', day: x.tr.to })) }, ...days] : days
}
