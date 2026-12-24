// One week's lunch menu: its days, how its dates read in each language, an empty grid, and
// what to look at before it goes to families. Pure functions, no browser and no database.
//
// A menu:
//   { monday: '2026-12-14',
//     quarter: 2, week: 10,
//     en: { morning: [[dish, …] × 5], lunch: [… × 5], afternoon: [… × 5] },
//     vi: the same }
//
// The email itself is email.js. Both follow the menus sent by hand from 30 October to
// 11 December 2026 (C:/Users/sbowe/Desktop/Admin Email/Menus).

import { addDays, quarterWeek, toDate } from '../newsletter/dates.js'
import { wordingNotes } from '../newsletter/text.js'

export const MEALS = ['morning', 'lunch', 'afternoon']
export const LANGS = ['en', 'vi']
export const MEAL_NAMES = {
  morning: { en: 'Morning snack', vi: 'Bữa phụ sáng' },
  lunch: { en: 'Lunch', vi: 'Bữa trưa' },
  afternoon: { en: 'Afternoon snack', vi: 'Bữa phụ xế chiều' },
}
export const DAY_NAMES = {
  en: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  vi: ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu'],
}
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MON_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const DAYS = [0, 1, 2, 3, 4]

/** The Monday of the week `iso` is in; a Saturday or Sunday belongs to the week that follows. */
export function mondayOf(iso) {
  const d = toDate(iso).getUTCDay()
  return addDays(iso, d === 0 ? 1 : d === 6 ? 2 : 1 - d)
}

/** The five dates, Monday to Friday. */
export const weekDays = (monday) => DAYS.map((i) => addDays(monday, i))

/** The day off on the academic calendar that covers `iso`, or null. */
export const dayOff = (iso, events) => (events || []).find((e) => e.tag === 'off' && iso >= e.iso && iso <= (e.end || e.iso)) || null

/** The week the office is most likely working on: the next one PRA is open in. */
export function nextMenuWeek(today, events) {
  const dow = toDate(today).getUTCDay()
  let monday = dow === 0 || dow === 6 ? mondayOf(today) : addDays(mondayOf(today), 7)
  for (let n = 0; n < 12 && weekDays(monday).every((d) => dayOff(d, events)); n++) monday = addDays(monday, 7)
  return monday
}

/** An empty menu for the week, with the calendar's days off already written in the lunch row. */
export function emptyMenu(monday, { calendar, events } = {}) {
  // Without the quarters every week would be "Quarter 1, Week 1", in the email's subject too.
  if (!calendar?.quarters?.some((q) => q.start)) throw new Error('The academic calendar has not loaded, so the week cannot be numbered.')
  const days = weekDays(monday)
  const off = days.map((iso) => dayOff(iso, events))
  const grid = (lang) => Object.fromEntries(MEALS.map((meal) => [meal, DAYS.map((i) => (meal === 'lunch' && off[i] ? [off[i][lang]] : []))]))
  // The week number is the newsletter's: counted at the week's Friday.
  return { monday, ...quarterWeek(days[4], calendar), en: grid('en'), vi: grid('vi') }
}

const count = (menu, lang, meal, i) => menu[lang][meal][i]?.length || 0
const noSnacks = (menu, i) => LANGS.every((l) => !count(menu, l, 'morning', i) && !count(menu, l, 'afternoon', i))
/** A day with nothing written at all: not filled in yet. */
const isBlank = (menu, i) => noSnacks(menu, i) && LANGS.every((l) => !count(menu, l, 'lunch', i))
/** A day PRA is closed: no snacks, and one line in the lunch box saying why. */
export const isClosed = (menu, i) => !isBlank(menu, i) && noSnacks(menu, i) && LANGS.every((l) => count(menu, l, 'lunch', i) <= 1)

/**
 * How the week's dates read. A day off at either end is left out of the range: the last week
 * before the winter break is "14–17 December", not "14–18".
 */
export function menuLabels(menu) {
  const days = weekDays(menu.monday)
  const open = DAYS.filter((i) => !isClosed(menu, i))
  const a = toDate(days[open[0] ?? 0])
  const b = toDate(days[open.at(-1) ?? 4])
  const [ad, am, bd, bm] = [a.getUTCDate(), a.getUTCMonth(), b.getUTCDate(), b.getUTCMonth()]
  const [ay, by] = [a.getUTCFullYear(), b.getUTCFullYear()]
  const one = ad === bd && am === bm
  const short = one ? `${ad} ${MON_FULL[am]}` : am === bm ? `${ad}–${bd} ${MON_FULL[bm]}` : `${ad} ${MON_FULL[am]} – ${bd} ${MON_FULL[bm]}`
  const shortVi = one ? `${ad}/${am + 1}` : am === bm ? `${ad}–${bd}/${bm + 1}` : `${ad}/${am + 1} – ${bd}/${bm + 1}`
  const first = ay === by ? '' : ` ${ay}`
  return {
    dates_en: am === bm ? `${short} ${by}` : `${ad} ${MON_FULL[am]}${first} – ${bd} ${MON_FULL[bm]} ${by}`,
    dates_short_en: short,
    dates_vi: one ? `${ad}/${am + 1}/${ay}` : `${ad}/${am + 1}${first && `/${ay}`} – ${bd}/${bm + 1}/${by}`,
    dates_short_vi: shortVi,
    day_dates: days.map((iso) => { const d = toDate(iso); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]}` }),
    day_dates_vi: days.map((iso) => { const d = toDate(iso); return `${d.getUTCDate()}/${d.getUTCMonth() + 1}` }),
  }
}

/** "2026-2027 | Weekly Menu - Quarter 2 Week 10", as the office has always written it. */
export const menuSubject = (menu, schoolYear) => `${schoolYear} | Weekly Menu - Quarter ${menu.quarter} Week ${menu.week}`

/** One box as text, a dish on each line, and back again. */
export const dishesToText = (dishes) => (dishes || []).join('\n')
export const textToDishes = (text) => String(text || '').split('\n').map((s) => s.replace(/^\s*[-–•*]\s*/, '').replace(/\s+/g, ' ').trim()).filter(Boolean)

/**
 * What a person should look at before the menu goes out: { level, day, meal, lang, en, vi }.
 *   stop   the menu cannot go: a box is empty in one language or both
 *   look   the two languages list a different number of dishes, or a word PRA does not use
 * Whether two dishes are the same dish ("pineapple" beside "chuối") takes reading: that is
 * what Claude is asked for, and nothing here claims to know it.
 */
export function menuChecks(menu) {
  const out = []
  const oneOnly = (en) => ({ lang: en ? 'vi' : 'en', en: `Written in ${en ? 'English' : 'Vietnamese'} only.`, vi: `Mới có tiếng ${en ? 'Anh' : 'Việt'}.` })
  for (const day of DAYS) {
    if (isBlank(menu, day)) {
      out.push({ level: 'stop', day, en: 'Nothing is written for this day. If PRA is closed, say so in the lunch box.', vi: 'Ngày này chưa có món nào. Nếu trung tâm nghỉ, hãy ghi vào ô bữa trưa.' })
      continue
    }
    for (const meal of isClosed(menu, day) ? ['lunch'] : MEALS) {
      const [en, vi] = LANGS.map((l) => count(menu, l, meal, day))
      if (!en && !vi) out.push({ level: 'stop', day, meal, en: 'Empty in both languages.', vi: 'Chưa có món trong cả hai ngôn ngữ.' })
      else if (!en || !vi) out.push({ level: 'stop', day, meal, ...oneOnly(en) })
      else if (en !== vi) out.push({ level: 'look', day, meal, en: `${en} in English, ${vi} in Vietnamese.`, vi: `Tiếng Anh ${en} món, tiếng Việt ${vi} món.` })
      const [enText, viText] = LANGS.map((l) => dishesToText(menu[l][meal][day]))
      for (const n of wordingNotes(enText, viText)) out.push({ level: 'look', day, meal, lang: n.lang, en: n.msg, vi: n.msg })
    }
  }
  return out
}
