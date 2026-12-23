// Birthdays: the Birthdays page (pages/Birthdays.jsx) and the card on Home for homeroom teachers
// (components/home/HomeBirthdays.jsx). Worked out from the date of birth on each record; nothing is saved.

import { afterEnd, isEnrolled, isPending } from './studentRecords.js'
import { classForYearGroup } from './schedule.js'

const pad = (n) => String(n).padStart(2, '0')
const isDate = (v) => /^\d{4}-\d{2}-\d{2}/.test(String(v || ''))
const leap = (y) => new Date(y, 1, 29).getMonth() === 1
const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const addDays = (iso, n) => { const d = new Date(`${iso}T00:00:00`); d.setDate(d.getDate() + n); return isoOf(d) }
export const daysUntil = (iso, today) => Math.round((new Date(`${iso}T00:00:00`) - new Date(`${today}T00:00:00`)) / 86400000)
/** '2027-01' and `n` months on. */
export const monthAfter = (key, n = 1) => { const [y, m] = key.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}` }
export const lastOfMonth = (key) => addDays(`${monthAfter(key)}-01`, -1)

/** The birthday in a year; 29 February is kept on 28 February when there is no 29th. */
export function birthdayIn(dob, year) {
  const md = String(dob).slice(5, 10)
  return `${year}-${md === '02-29' && !leap(year) ? '02-28' : md}`
}

/**
 * At PRA on that day: enrolled and not past their last day, or pending with a first day by then. A
 * child whose stay is over before the birthday, or starts after it, is left out.
 */
export function hereOn(s, date) {
  if (afterEnd(s, date)) return false
  const start = String(s.start_date || '').slice(0, 10)
  return isEnrolled(s) ? !(start > date) : isPending(s) && !!start && start <= date
}

/** The birthdays from one day to another, both included, in order: [{ s, date, age }]. `age` is null when the year on file cannot be right. */
export function birthdaysBetween(students, from, to) {
  const out = []
  for (const s of students || []) {
    if (!isDate(s.dob)) continue
    for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y += 1) {
      const date = birthdayIn(s.dob, y)
      const age = y - Number(String(s.dob).slice(0, 4))
      if (date >= from && date <= to && hereOn(s, date)) out.push({ s, date, age: age >= 1 && age <= 25 ? age : null })
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || String(a.s.full_name).localeCompare(String(b.s.full_name)))
}

/** The same for the people on the staff log who gave a birthday. No age. */
export const staffBirthdaysBetween = (staff, from, to) => (staff || []).filter((p) => p.active !== false && isDate(p.birthday))
  .flatMap((p) => { const out = []; for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y += 1) { const date = birthdayIn(p.birthday, y); if (date >= from && date <= to) out.push({ staff: p, date, age: null }) } return out })

/** The year groups in a homeroom teacher's class: the ones taught together with theirs too (Years 2 and 3). */
export const classLevels = (schedule, groups) => [...new Set((groups || []).filter((g) => g !== '*').flatMap((g) => [g, ...(classForYearGroup(schedule || {}, g)?.yearGroups || [])]))]

/** Children on the roll, or coming, with no birthday on file. */
export const withoutBirthday = (students) => (students || []).filter((s) => (isEnrolled(s) || isPending(s)) && !isDate(s.dob))
