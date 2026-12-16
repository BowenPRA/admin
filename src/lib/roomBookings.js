// Room bookings on a date (adm_room_bookings,
// supabase/updates-2026-12-16-room-bookings.sql): one-off use of a room, or a
// class moved to another room for a lesson. How they sit on a room's week is
// in lib/schedule.js (roomWeek with `dated`, roomsAt, teacherDayOn).

import { hm } from './schedule'

const pad = (n) => String(n).padStart(2, '0')
/** A local date as 'YYYY-MM-DD'. */
export const isoDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const fromIso = (s) => new Date(`${s}T00:00:00`)
export const addDays = (iso, n) => { const d = fromIso(iso); d.setDate(d.getDate() + n); return isoDate(d) }

/** The Monday of a date's week (Sunday belongs to the week before). */
export const mondayOf = (iso) => { const wd = fromIso(iso).getDay(); return addDays(iso, wd === 0 ? -6 : 1 - wd) }
/** The week to show first: this week, or the coming one at the weekend. */
export const startingMonday = (today = isoDate()) => { const wd = fromIso(today).getDay(); return wd === 0 || wd === 6 ? addDays(mondayOf(today), 7) : mondayOf(today) }
/** Monday to Friday of the week that starts on `monday`. */
export const weekDates = (monday) => [0, 1, 2, 3, 4].map((n) => addDays(monday, n))

/** '16 Dec' / '16 thg 12' */
export const shortDate = (iso, lang = 'en') => fromIso(iso).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB', { day: 'numeric', month: 'short' })
/** 'Thu 17 Dec' */
export const dayDate = (iso, lang = 'en') => fromIso(iso).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

/** A new booking. */
export const blankBooking = ({ room = '', date = '', start = '', end = '', who = '' } = {}) => ({ room, on_date: date, start_time: start, end_time: end, what: '', who, classes: [] })

/** '8:45' -> '08:45', for <input type="time">. */
export const timeInput = (x) => { const v = hm(x); return v ? v.padStart(5, '0') : '' }

/** What is missing or wrong, as an i18n key, or ''. */
export function bookingProblem(b) {
  if (!String(b.room || '').trim()) return 'bookingNeedsRoom'
  if (!b.on_date) return 'bookingNeedsDate'
  if (!hm(b.start_time) || !hm(b.end_time)) return 'bookingNeedsTime'
  if (timeInput(b.end_time) <= timeInput(b.start_time)) return 'bookingEndsEarly'
  return ''
}

/** The person who made a booking, the office and the head can change or cancel it. */
export const canChangeBooking = (b, { me, isOffice, isHead }) => !!(isOffice || isHead || (b.created_by && me?.email && b.created_by.toLowerCase() === me.email.toLowerCase()))

/** The booking table is not in the database yet. */
export const bookingsMissing = (e) => /adm_room_bookings/.test(e?.message || '') && /(does not exist|schema cache|PGRST205|Could not find)/i.test(e?.message || '')

/** A message someone can act on. */
export function bookingError(e) {
  const m = e?.message || String(e)
  if (bookingsMissing(e)) return 'Room booking is not set up yet: run supabase/updates-2026-12-16-room-bookings.sql in Supabase > SQL Editor.'
  if (/row-level security|not allowed/i.test(m)) return 'Your account cannot do this: a booking can be changed or cancelled only by the person who made it, or by the office.'
  if (/times_check/.test(m)) return 'The booking must end after it starts.'
  return m
}
