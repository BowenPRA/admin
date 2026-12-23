// Cover for an absent teacher (pages/Cover.jsx, components/cover/*): what the
// person has that day comes from the Schedule (lib/schedule.js teacherDayOn,
// with that day's room bookings), and each lesson, homeroom or duty gets
// someone to cover it. A cover is a row of adm_covers
// (supabase/updates-2026-12-16-staff-log.sql):
//   { id, on_date, absent: 'Mr. David', from_time, to_time, note, slots: [slot] }
// and a slot is
//   { id, time: '9:35–10:25', what: 'English', kind: 'lesson' | 'homeroom' | 'duty',
//     classes: ['Year 7'], room, usual: 'Mr. David', cover: 'Mr. Seth', none, note, knock }
// `none`: no cover needed (the class joins another, say). `knock`: a lesson of
// someone who is covering, handed on to a third person, as in Mr. Seth's cover
// of 15 December 2026: "Year 5 Math: Seth (Vi to cover TEENS)".

import { teacherDay, teacherDayOn, teachersIn, parseTime, sameTeacher, startOf } from './schedule'
import { staffName, minutesOf, longDay, isAway, jobKey, STAFF_STATUSES } from './staffLog'

const norm = (s) => String(s || '').trim().replace(/^(mr|ms|mrs|dr)(\.\s*|\s+)/i, '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').trim().toLowerCase().replace(/\s+/g, ' ')
const overlap = (a, b) => !!(a && b && a.start < b.end && b.start < a.end)

/** Monday = 0 … Friday = 4 for a date, or -1 at the weekend. */
export const dayIndexOf = (iso) => { const d = new Date(`${iso}T00:00:00`).getDay(); return d >= 1 && d <= 5 ? d - 1 : -1 }

/** The part of the day someone is away, in minutes: the whole day unless times are given. */
export const awaySpan = (c) => ({ start: minutesOf(c?.from_time) ?? 0, end: minutesOf(c?.to_time) ?? 24 * 60 })
export const partOfDay = (c) => !!(minutesOf(c?.from_time) != null || minutesOf(c?.to_time) != null)
/** A part of the day that ends before it starts, as while the times are being typed. */
export const badPart = (c) => awaySpan(c).end <= awaySpan(c).start

/** 'Duty: Yard' from teacherDay -> 'Yard'. */
const whatOf = (x) => (x.duty ? String(x.s || '').replace(/^Duty:\s*/i, '') : String(x.s || ''))
/** A slot's id: the same lesson of the same person at the same time keeps its id when the slots are made again. */
export const slotId = (time, what, usual) => `${time}|${norm(what)}|${norm(usual)}`

const makeSlot = (x, usual, extra = {}) => ({
  id: slotId(x.time, whatOf(x), usual), time: x.time, what: whatOf(x),
  kind: x.duty ? 'duty' : x.kind === 'homeroom' ? 'homeroom' : 'lesson',
  classes: [...(x.classes || [])], room: x.room || '', usual, cover: '', none: false, note: '', ...extra,
})

/**
 * What `absent` has on `date` (between from_time and to_time when only part of
 * the day), as slots with no cover yet. `bookings`: that day's room bookings,
 * which move a lesson to another room.
 */
export function slotsFor(schedule, absent, date, { bookings = [], from_time = '', to_time = '' } = {}) {
  const day = dayIndexOf(date)
  if (!schedule || day < 0 || !String(absent || '').trim()) return []
  const part = awaySpan({ from_time, to_time })
  return teacherDayOn(schedule, absent, day, { date, bookings })
    .filter((x) => !x.booking && overlap(parseTime(x.time), part))
    .map((x) => makeSlot(x, absent))
}

/**
 * The slots without the handed-on lessons nobody needs any more: the slot each
 * came from is gone, or is covered by someone else now. A handed-on lesson can
 * have one of its own, so this goes on until nothing more comes off.
 */
export function pruneKnocks(slots) {
  let out = slots
  for (;;) {
    const list = out
    out = list.filter((s) => !s.knock || list.some((p) => p.id === s.knock && sameTeacher(p.cover, s.usual)))
    if (out.length === list.length) return out
  }
}

/**
 * The slots made again from the Schedule, keeping who covers each one that is
 * still there, and the handed-on lessons whose cover is still there. With
 * `on` = { schedule, date, bookings }, a handed-on lesson must also still be on
 * the Schedule that day (another day's, when the cover is copied to it), and
 * takes the class and room it has there.
 * { slots, dropped: slots with a cover that are no longer there }.
 */
export function mergeSlots(fresh, old = [], on = null) {
  const byId = new Map(old.map((s) => [s.id, s]))
  const slots = fresh.map((s) => { const o = byId.get(s.id); return o ? { ...s, cover: o.cover || '', none: !!o.none, note: o.note || '' } : s })
  const again = (s) => {
    if (!on) return [s]
    const x = teacherDayOn(on.schedule, s.usual, dayIndexOf(on.date), on).find((y) => !y.booking && slotId(y.time, whatOf(y), s.usual) === s.id)
    return x ? [{ ...s, classes: [...(x.classes || [])], room: x.room || '' }] : []
  }
  const all = pruneKnocks([...slots, ...old.filter((s) => s.knock).flatMap(again)])
  const dropped = old.filter((s) => (s.cover || s.none) && !all.some((p) => p.id === s.id))
  return { slots: sortSlots(all), dropped }
}

/**
 * Whether a saved cover for `today` or later no longer has the lessons, classes
 * and rooms that the Schedule gives that day, room bookings included: what
 * "From the Schedule again" would change. A past cover is left as it was.
 */
export function outOfDate(c, schedule, { bookings = [], today }) {
  if (!c.id || !schedule || c.on_date < today || badPart(c)) return false
  const old = c.slots || []
  const { slots } = mergeSlots(slotsFor(schedule, c.absent, c.on_date, { bookings, from_time: c.from_time, to_time: c.to_time }), old, { schedule, date: c.on_date, bookings })
  const lessons = (list) => list.map((s) => JSON.stringify([s.id, [...(s.classes || [])].sort(), s.room || ''])).sort().join()
  return lessons(slots) !== lessons(old)
}

export const sortSlots = (slots) => [...slots].sort((a, b) => startOf(a.time) - startOf(b.time) || (a.knock ? 1 : 0) - (b.knock ? 1 : 0))

// Jobs that do not cover classes (in either language, lib/staffLog.js jobKey); anyone can still be typed in.
const NOT_COVERING = ['kitchen', 'cleaning', 'security', 'driver', 'maintenance']

/** Everyone who could cover: the names on the Schedule, then the staff log's people (not the kitchen, cleaning…). */
export function coverPeople(schedule, staff = []) {
  const names = []
  const add = (n) => { if (String(n || '').trim() && !names.some((x) => sameTeacher(x, n))) names.push(String(n).trim()) }
  for (const n of schedule ? teachersIn(schedule) : []) add(n)
  for (const p of staff) if (p.active !== false && !NOT_COVERING.includes(jobKey(p.job))) add(staffName(p))
  return names.sort((a, b) => norm(a).localeCompare(norm(b)))
}

/**
 * Who is away on a date: [{ name, span, why: 'cover' | 'log', status }], from
 * the covers of that date and, for the office, the staff log's marks.
 */
export function awayOn(date, { covers = [], staff = [], marks = [] } = {}) {
  const out = covers.filter((c) => c.on_date === date).map((c) => ({ name: c.absent, span: awaySpan(c), why: 'cover' }))
  for (const m of marks) {
    if (m.on_date !== date || !isAway(m.status)) continue
    const p = staff.find((x) => x.id === m.staff_id)
    if (p && !out.some((a) => sameTeacher(a.name, staffName(p)))) out.push({ name: staffName(p), span: { start: 0, end: 24 * 60 }, why: 'log', status: m.status })
  }
  return out
}

/**
 * One person at one slot's time: what they teach then that nobody has taken
 * over (`busy`), what else they are covering then (`covering`), whether they
 * are away (`away`), how many slots they cover that day (`load`) and `free`.
 * `cover` is the one being edited ({ id, absent, slots }); `others` the other
 * covers of the same date, those not saved yet (no id) included.
 */
export function personAt(schedule, name, { date, slot, cover, others = [], away = [] }) {
  const day = dayIndexOf(date)
  const span = parseTime(slot.time)
  const all = [cover, ...others.filter((c) => c !== cover && !(c.id && c.id === cover.id))]
  const handed = (x) => all.some((c) => (c.slots || []).some((k) => sameTeacher(k.usual, name) && overlap(parseTime(k.time), parseTime(x.time)) && norm(k.what) === norm(whatOf(x)) && (k.cover || k.none)))
  const busy = (schedule && day >= 0 ? teacherDay(schedule, name, day) : []).filter((x) => overlap(parseTime(x.time), span) && !handed(x))
  const covering = all.flatMap((c) => (c.slots || [])
    .filter((k) => k.cover && sameTeacher(k.cover, name) && !(c === cover && k.id === slot.id) && overlap(parseTime(k.time), span))
    .map((k) => ({ ...k, absent: c.absent })))
  const off = away.find((a) => sameTeacher(a.name, name) && overlap(a.span, span)) || null
  const load = all.reduce((n, c) => n + (c.slots || []).filter((k) => k.cover && sameTeacher(k.cover, name)).length, 0)
  return { name, busy, covering, away: off, load, free: !busy.length && !covering.length && !off }
}

/**
 * Everyone but the absent person at a slot's time, free people first (fewest
 * covers that day first), then those teaching or covering, then those away.
 */
export function choicesAt(schedule, people, ctx) {
  const rank = (x) => (x.away ? 2 : x.free ? 0 : 1)
  // Not the person away, nor (for a lesson handed on) the person handing it on.
  return people.filter((n) => !sameTeacher(n, ctx.cover.absent) && !sameTeacher(n, ctx.slot.usual))
    .map((n) => personAt(schedule, n, ctx))
    .sort((a, b) => rank(a) - rank(b) || a.load - b.load || norm(a.name).localeCompare(norm(b.name)))
}

/**
 * What needs looking at on each slot: { open, busy, covering, away } by slot id.
 * `open`: nobody covers it yet.
 */
export function coverIssues(schedule, cover, { others = [], away = [] } = {}) {
  const out = {}
  for (const slot of cover.slots || []) {
    if (slot.none) { out[slot.id] = {}; continue }
    if (!String(slot.cover || '').trim()) { out[slot.id] = { open: true }; continue }
    const p = personAt(schedule, slot.cover, { date: cover.on_date, slot, cover, others, away })
    out[slot.id] = { busy: p.busy, covering: p.covering, away: p.away }
  }
  return out
}

/** A lesson of the person covering, handed on to someone else. */
export const knockSlot = (x, usual, parentId) => makeSlot(x, usual, { knock: parentId })
/** The lessons (`items` of teacherDay) that the person covering `slot` hands on, each in the room that day's bookings put it in. */
export function handOnSlots(schedule, slot, items, { date, bookings = [] }) {
  const day = teacherDayOn(schedule, slot.cover, dayIndexOf(date), { date, bookings })
  return items.map((x) => knockSlot(day.find((y) => !y.booking && y.time === x.time && y.s === x.s) || x, slot.cover, slot.id))
}

/** { done, total }: slots with someone (or no cover needed) out of all. */
export const coverCount = (cover) => {
  const list = cover?.slots || []
  return { done: list.filter((s) => s.none || String(s.cover || '').trim()).length, total: list.length }
}

/** 'Duty: Yard', 'Homeroom', 'English' */
export const slotTitle = (s, L) => (s.kind === 'duty' ? `${L('Duty', 'Trực')}: ${s.what}` : s.what)
/** 'Year 7 · Room 2.4' */
export const slotWhere = (s) => [(s.classes || []).join(', '), s.room].filter(Boolean).join(' · ')

/** The covers in which `name` covers something: [{ cover, slots }]. */
export const coversBy = (covers, name) => covers
  .map((c) => ({ cover: c, slots: sortSlots((c.slots || []).filter((s) => s.cover && sameTeacher(s.cover, name))) }))
  .filter((x) => x.slots.length)

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]))

/** The heading of one cover: 'Mr. David is away on Thursday 17 December (all day).' */
export function coverHeading(c, L, lang) {
  const part = partOfDay(c) ? `${c.from_time ? c.from_time.slice(0, 5) : ''}–${c.to_time ? c.to_time.slice(0, 5) : ''}` : L('all day', 'cả ngày')
  return L(`${c.absent} is away on ${longDay(c.on_date, lang)} (${part}).`, `${c.absent} vắng ${longDay(c.on_date, lang)} (${part}).`)
}

/** Plain text of the covers of a day, for an email or a chat. */
export function coverText(covers, L, lang) {
  return covers.map((c) => {
    const lines = sortSlots(c.slots || []).map((s) => {
      const who = s.none ? L('no cover needed', 'không cần dạy thay') : s.cover || L('NOT COVERED YET', 'CHƯA CÓ NGƯỜI')
      const extra = [slotWhere(s), s.knock ? L(`for ${s.usual}`, `thay ${s.usual}`) : ''].filter(Boolean).join(', ')
      return `${s.time}  ${slotTitle(s, L)}${extra ? ` (${extra})` : ''}: ${who}${s.note ? `. ${s.note}` : ''}`
    })
    return [coverHeading(c, L, lang), ...lines, c.note ? `${L('Note', 'Ghi chú')}: ${c.note}` : ''].filter(Boolean).join('\n')
  }).join('\n\n')
}

/** The same as a table, to paste into Gmail. */
export function coverHtml(covers, L, lang) {
  const th = 'style="text-align:left;padding:4px 10px;border:1px solid #cbd5e1;background:#f1f5f9;font-size:13px"'
  const td = 'style="padding:4px 10px;border:1px solid #cbd5e1;font-size:13px;vertical-align:top"'
  return covers.map((c) => {
    const rows = sortSlots(c.slots || []).map((s) => {
      const who = s.none ? `<i>${esc(L('No cover needed', 'Không cần dạy thay'))}</i>` : s.cover ? `<b>${esc(s.cover)}</b>` : `<b style="color:#dc2626">${esc(L('Not covered yet', 'Chưa có người'))}</b>`
      const what = `${esc(slotTitle(s, L))}${s.knock ? ` <span style="color:#64748b">(${esc(L(`for ${s.usual}`, `thay ${s.usual}`))})</span>` : ''}`
      return `<tr><td ${td}>${esc(s.time)}</td><td ${td}>${what}</td><td ${td}>${esc((s.classes || []).join(', '))}</td><td ${td}>${esc(s.room)}</td><td ${td}>${who}${s.note ? `<br><span style="color:#64748b">${esc(s.note)}</span>` : ''}</td></tr>`
    }).join('')
    const head = `<tr><th ${th}>${esc(L('Time', 'Giờ'))}</th><th ${th}>${esc(L('Lesson', 'Tiết'))}</th><th ${th}>${esc(L('Class', 'Lớp'))}</th><th ${th}>${esc(L('Room', 'Phòng'))}</th><th ${th}>${esc(L('Covered by', 'Người dạy thay'))}</th></tr>`
    return `<p style="margin:12px 0 6px"><b>${esc(coverHeading(c, L, lang))}</b></p><table style="border-collapse:collapse">${head}${rows}</table>${c.note ? `<p style="margin:6px 0">${esc(L('Note', 'Ghi chú'))}: ${esc(c.note)}</p>` : ''}`
  }).join('')
}

/** Copies the covers as a table (and as text for places that take only text). */
export async function copyCovers(covers, L, lang) {
  const text = coverText(covers, L, lang)
  const html = coverHtml(covers, L, lang)
  try {
    if (window.ClipboardItem && navigator.clipboard?.write) {
      await navigator.clipboard.write([new window.ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([text], { type: 'text/plain' }) })])
      return true
    }
  } catch { /* fall back to text */ }
  await navigator.clipboard.writeText(text)
  return true
}

/** A cover ready to save: times 'HH:MM' or null, slots as they are. */
export const cleanCover = (c) => ({
  ...(c.id ? { id: c.id } : {}), on_date: c.on_date, absent: String(c.absent || '').trim(),
  from_time: c.from_time ? String(c.from_time).slice(0, 5) : null, to_time: c.to_time ? String(c.to_time).slice(0, 5) : null,
  note: String(c.note || '').trim() || null, slots: sortSlots(c.slots || []).map((s) => ({ ...s, cover: String(s.cover || '').trim() })),
})

/**
 * What someone else did to this cover since it was opened, from that date's
 * covers as they are now: { why: 'changed' | 'deleted' | 'exists', row } or null.
 * 'exists': a new cover for someone who has one that day already.
 */
export function coverConflict(c, now) {
  const row = c.id ? now.find((x) => x.id === c.id) : now.find((x) => x.on_date === c.on_date && sameTeacher(x.absent, c.absent))
  if (!c.id) return row ? { why: 'exists', row } : null
  if (!row) return { why: 'deleted', row: null }
  return row.updated_at !== c.updated_at ? { why: 'changed', row } : null
}

/** The staff log marks a cover can set on saving: the ones for someone away, and Half day when it is for part of the day. */
export const coverMarks = (c) => STAFF_STATUSES.filter((s) => s.away || (s.key === 'half' && partOfDay(c)))

/** Office and head make and change covers; everyone on staff reads them. */
export const canEditCovers = ({ isOffice, isHead }) => !!(isOffice || isHead)
