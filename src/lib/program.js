// Regular or Global from the dates (Bowen, 11 December 2026: "we will actually smartly take the
// program from the number of days they are enrolled ... whatever our cut off is for reports").
//
// The cut-off is the one Create reports uses (reportShare in studentDates.js): a student gets a
// year-group progress report for a quarter when they are on the roll for at least 60% of its
// class days (REPORT_SHARE_PCT; Bowen raised it from half the same day). A stay with a start date
// and an expected end date that reaches 60% of no quarter would get no year-group report at all,
// so it is the Global Program, with one Global Program report for the whole stay. A stay that
// reaches 60% of any one quarter is the Regular Program.
//
// Only Regular and Global are decided this way. The other programs (Vocational, the Upper
// Secondary pathways, Staff child, No program) and a student without both dates keep the Program
// saved on the record. So does a stay that began before this school year's calendar, unless it is
// under 60% of a quarter long in weekdays: a Global stay of March to October 2026 stays Global as
// saved (Bowen, 11 December 2026), and a past year's short stay stays Global once next year's
// calendar is in.
//
// Nothing is saved: the record keeps the Program as it was typed (website enrollment forms save
// Regular), and the screens that need the program (Students, the student window, Create reports,
// the invoice builder, the exports) read it from here.

import { DEFAULT_CALENDAR } from './fees'
import { endDateOf } from './studentRecords'
import { quartersOf, classDaysBetween, noClassDays, reportShare, enoughDays, REPORT_SHARE_PCT } from './studentDates'

/** The programs the dates decide between. */
export const DATED_PROGRAMS = ['regular', 'global']

const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v)

/**
 * A student's program and where it comes from: `program` the one to use, `saved` the record's,
 * `fromDates` whether the dates decided it, `quarters` the quarters the stay touches (with its
 * class days in each, as Create reports counts them), `weekdays` the length of a stay outside
 * this year's calendar.
 */
export function programInfo(s, calendar) {
  const cal = calendar?.quarters?.length ? calendar : DEFAULT_CALENDAR
  const saved = s?.program || 'regular'
  const out = { program: saved, saved, fromDates: false, inYear: false, quarters: [], weekdays: 0 }
  if (!DATED_PROGRAMS.includes(saved)) return out
  const from = String(s?.start_date || '').slice(0, 10)
  const to = endDateOf(s)
  if (!isDay(from) || !isDay(to) || to < from) return out
  const qs = quartersOf(cal)
  const first = cal.firstDay || qs[0]?.start || ''
  const last = cal.lastDay || qs[qs.length - 1]?.end || ''
  if (first && last && from >= first && from <= last) {
    const quarters = qs.filter((q) => from <= q.end && to >= q.start)
      .map((q) => ({ id: q.id, en: q.en, vi: q.vi, ...reportShare(s, q, cal) }))
    return { ...out, program: quarters.some((q) => q.enough) ? 'regular' : 'global', fromDates: true, inYear: true, quarters }
  }
  // A stay outside this year's calendar: its weekdays against 60% of a quarter's class days.
  const weekdays = classDaysBetween(cal, from, to, new Set())
  const off = noClassDays(cal)
  const quarter = qs.length ? Math.round(qs.reduce((n, q) => n + classDaysBetween(cal, q.start, q.end, off), 0) / qs.length) : 45
  return enoughDays(weekdays, quarter) ? { ...out, weekdays } : { ...out, program: 'global', fromDates: true, weekdays }
}

/** The program to use for a student: 'regular' or 'global' from the dates where they decide, else the saved one. */
export const programOf = (s, calendar) => programInfo(s, calendar).program

/** The student with `program` worked out (the same object when it does not change). Never save the result. */
export function withProgram(s, calendar) {
  const p = programOf(s, calendar)
  return p === (s?.program || 'regular') ? s : { ...s, program: p }
}

/**
 * Why the dates give this program, for the student window: "17 of Quarter 2's 45 class days, under
 * 60%" (Global) or "36 of Quarter 3's 45 class days; 14 of Quarter 4's 44 class days" (Regular).
 * '' when the dates did not decide.
 */
export function programReason(info, lang = 'en') {
  if (!info?.fromDates) return ''
  const vi = lang === 'vi'
  const pct = `${REPORT_SHARE_PCT}%`
  const global = info.program === 'global'
  if (!info.inYear) return vi ? `${info.weekdays} ngày trong tuần, chưa đến ${pct} của một quý` : `${info.weekdays} weekdays, under ${pct} of a quarter`
  if (!info.quarters.length) return vi ? 'Không có ngày học nào trong các quý' : 'No class days in any quarter'
  const parts = info.quarters.map((q) => (vi ? `${q.days}/${q.of} ngày học của ${q.vi}` : `${q.days} of ${q.en}'s ${q.of} class days`)).join('; ')
  if (!global) return parts
  const each = info.quarters.length > 1
  return vi ? `${parts}, ${each ? 'mỗi quý ' : ''}chưa đến ${pct}` : `${parts}, under ${pct}${each ? ' of each' : ''}`
}
