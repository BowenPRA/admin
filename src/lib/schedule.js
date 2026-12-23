// Reading the weekly timetable (src/data/schedule.js, or the edited copy in
// settings): times, who teaches what, one teacher's own week, and which room
// is in use when.

import { DEFAULT_SCHEDULE, DAYS } from '../data/schedule.js'

const clone = (x) => JSON.parse(JSON.stringify(x))

/**
 * Stored schedule, or the built-in one while nothing has been edited. A saved
 * copy from before rooms existed takes the built-in rooms, room rules and
 * bookings until someone saves them, and its classes with no room take the
 * built-in class's room (matched by key).
 */
export function normalizeSchedule(stored) {
  if (!stored || !Array.isArray(stored.classes) || !stored.classes.length) return clone(DEFAULT_SCHEDULE)
  const keep = (k) => (Array.isArray(stored[k]) ? stored[k] : clone(DEFAULT_SCHEDULE[k] || []))
  const out = { ...clone(DEFAULT_SCHEDULE), ...stored, duties: keep('duties'), rooms: keep('rooms'), roomRules: keep('roomRules'), bookings: keep('bookings') }
  if (!Array.isArray(stored.rooms)) {
    out.classes = stored.classes.map((c) => {
      const built = DEFAULT_SCHEDULE.classes.find((x) => x.key === c.key)
      return !String(c.room || '').trim() && built?.room ? { ...c, room: built.room } : c
    })
  }
  return out
}

/** "8:45–9:35" -> { start: 525, end: 575 } in minutes; afternoon times typed as "2:20" count as 14:20. */
export function parseTime(range) {
  const m = String(range || '').match(/(\d{1,2})[:.](\d{2})\s*[–—-]\s*(\d{1,2})[:.](\d{2})/)
  if (!m) return null
  const pm = (h) => (h < 7 ? h + 12 : h)
  const start = pm(Number(m[1])) * 60 + Number(m[2])
  let end = pm(Number(m[3])) * 60 + Number(m[4])
  if (end < start) end += 12 * 60
  return { start, end }
}

/** A time as the timetable writes it: '8:45 - 9:35' -> '8:45–9:35'. Rows are matched by this text. */
export const cleanTime = (text) => String(text || '').trim().replace(/\s*[-–—]\s*/, '–')

export const startOf = (range) => parseTime(range)?.start ?? 9999

/** Monday = 0 … Friday = 4, or -1 at the weekend. */
export const todayIndex = (d = new Date()) => (d.getDay() >= 1 && d.getDay() <= 5 ? d.getDay() - 1 : -1)
export const minutesNow = (d = new Date()) => d.getHours() * 60 + d.getMinutes()
export const isNow = (range, now = minutesNow()) => { const t = parseTime(range); return !!t && now >= t.start && now < t.end }

/** A row's cell for one day: { s, t, kind, r }. Whole-week rows give the same cell every day. */
export function cellOf(row, day) {
  if (row.days) return row.days[day] || { s: '', t: [] }
  return { s: row.all || '', t: row.t || [], kind: row.kind || 'routine', ...(row.r && { r: row.r }) }
}

export const isLesson = (cell) => !!(cell?.s || '').trim() && !cell.kind

/**
 * What a day's cell is once it says `s`: the break, lunch, routine or homeroom the
 * row already has under that name, otherwise a lesson (''). So "Snack / Break"
 * typed over as "Cooking" becomes a lesson, and the other way round.
 */
export const kindOfName = (row, s) => (row ? DAYS.map((_, d) => cellOf(row, d)).find((x) => x.kind && roomKey(x.s) === roomKey(s))?.kind || '' : '')

// "Ms. Thắm V", "Ms.Thắm V" and a Teachers-page name "Thắm V" are the same person.
// Names are compared thousands of times for one page, so each is worked out once.
const bareNames = new Map()
const bare = (name) => {
  const key = String(name || '')
  if (!bareNames.has(key)) bareNames.set(key, key.trim().replace(/^(mr|ms|mrs|dr)(\.\s*|\s+)/i, '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').trim().replace(/\s+/g, ' ').toLowerCase())
  return bareNames.get(key)
}
export const sameTeacher = (a, b) => !!bare(a) && bare(a) === bare(b)

/** Everyone named anywhere in the schedule, in order of first appearance. */
export function teachersIn(schedule) {
  const seen = new Map()
  const add = (n) => { if (bare(n) && !seen.has(bare(n))) seen.set(bare(n), n) }
  for (const cls of schedule.classes || []) {
    add(cls.homeroom)
    for (const row of cls.rows || []) DAYS.forEach((_, d) => (cellOf(row, d).t || []).forEach(add))
  }
  for (const duty of schedule.duties || []) (duty.who || []).forEach((list) => (list || []).forEach(add))
  return [...seen.values()].sort((a, b) => bare(a).localeCompare(bare(b)))
}

/** The class a year group follows ("Year 3" -> the Year 2–3 class). */
export const classForYearGroup = (schedule, yg) => (schedule.classes || []).find((c) => (c.yearGroups || []).includes(yg)) || null

/**
 * One teacher's week: rows of { time, days: [[{ s, classes: [names], kind }]] }
 * sorted by start time. A lesson shared by several classes (Years 2 to 5 in
 * the afternoon) appears once, with every class listed.
 */
export function teacherWeek(schedule, name) {
  const rows = new Map()
  const rowFor = (time) => {
    if (!rows.has(time)) rows.set(time, { time, days: DAYS.map(() => []) })
    return rows.get(time)
  }
  for (const cls of schedule.classes || []) {
    for (const row of cls.rows || []) {
      DAYS.forEach((_, d) => {
        const cell = cellOf(row, d)
        if (!(cell.t || []).some((t) => sameTeacher(t, name))) return
        if (cell.kind && cell.kind !== 'homeroom') return
        const list = rowFor(row.time).days[d]
        const same = list.find((x) => x.s === cell.s && !x.duty)
        if (same) same.classes.push(cls.name)
        else list.push({ s: cell.s, classes: [cls.name], kind: cell.kind, room: roomOf(schedule, cls, cell) })
      })
    }
  }
  for (const duty of schedule.duties || []) {
    DAYS.forEach((_, d) => {
      if ((duty.who?.[d] || []).some((t) => sameTeacher(t, name))) rowFor(duty.time).days[d].push({ s: `Duty: ${duty.area}`, classes: [], duty: true })
    })
  }
  return [...rows.values()].sort((a, b) => startOf(a.time) - startOf(b.time))
}

/** What one teacher has on one day, in time order: [{ time, s, classes, duty, kind }]. */
export function teacherDay(schedule, name, day) {
  if (day < 0) return []
  return teacherWeek(schedule, name).flatMap((row) => row.days[day].map((x) => ({ time: row.time, ...x })))
}

// ---- Rooms ----
// A lesson is in the room typed on it (cell.r); otherwise in the room its
// subject is always held in (schedule.roomRules, e.g. Cooking -> Kitchen);
// otherwise in its class's room. Homeroom is in the class's room. Breaks,
// lunch and routines take no room unless one is typed on them.

const roomKey = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ')
/** The people on a lesson, in whatever order they were typed. */
const sameWho = (a, b) => (a || []).map(bare).sort().join() === (b || []).map(bare).sort().join()
export const sameRoom = (a, b) => !!roomKey(a) && roomKey(a) === roomKey(b)

/** The room a subject is always held in, or ''. Names match whole, ignoring case. */
export function ruleRoom(schedule, subject) {
  const rule = (schedule.roomRules || []).find((x) => roomKey(x.subject) && roomKey(x.subject) === roomKey(subject))
  return String(rule?.room || '').trim()
}

/** The room one cell of a class's timetable is in, or '' when it takes none or none is set. */
export function roomOf(schedule, cls, cell) {
  if (String(cell?.r || '').trim()) return cell.r.trim()
  if (!String(cell?.s || '').trim()) return ''
  if (cell.kind === 'homeroom') return String(cls.room || '').trim()
  if (cell.kind) return ''
  return ruleRoom(schedule, cell.s) || String(cls.room || '').trim()
}

/**
 * Every room: the room list first, then any other room named in the schedule.
 * [{ name, note, level, listed }]; level is the building level (1, 2, 3), 0
 * when it has none or none is set.
 */
export function roomsIn(schedule) {
  const out = []
  const add = (name, note = '', listed = false, level = 0) => {
    const n = String(name || '').trim()
    if (n && !out.some((x) => sameRoom(x.name, n))) out.push({ name: n, note, level: Number(level) || 0, listed })
  }
  for (const r of schedule.rooms || []) add(r.name, r.note || '', true, r.level)
  for (const cls of schedule.classes || []) {
    add(cls.room)
    for (const row of cls.rows || []) DAYS.forEach((_, d) => add(cellOf(row, d).r))
  }
  for (const x of schedule.roomRules || []) add(x.room)
  for (const b of schedule.bookings || []) add(b.room)
  return out
}

// ---- Bookings on a date ----
// A dated booking is a row of adm_room_bookings (supabase/updates-2026-12-16-
// room-bookings.sql): { id, room, on_date, start_time, end_time, what, who,
// classes: [class keys] }. `dated` = { dates: five 'YYYY-MM-DD', Monday to
// Friday, bookings: [rows] } puts one week's bookings on a room's week.

/** '08:45:00' or '8:45' -> '8:45'. */
export const hm = (x) => { const m = String(x || '').match(/^\s*(\d{1,2})[:.](\d{2})/); return m ? `${Number(m[1])}:${m[2]}` : '' }
/** A dated booking's time as the timetable writes it: '13:15–14:05'. */
export const bookingTime = (b) => `${hm(b.start_time)}–${hm(b.end_time)}`
const overlap = (a, b) => !!(a && b && a.start < b.end && b.start < a.end)
/** Whether a booking has a lesson out of its usual room for the whole of `part`; outside the booking's time the class is still there. */
const isOut = (x, part) => !!x.moved && part.start >= x.gone.start && part.end <= x.gone.end
const meet = (a, b) => ({ start: Math.max(a.start, b.start), end: Math.min(a.end, b.end) })

/** The dated booking that moves a class's lesson at `time` on weekday `d` to another room, or null. */
function moveOf(dated, cls, d, time) {
  if (!dated?.dates?.[d]) return null
  const span = parseTime(time)
  return (dated.bookings || []).find((b) => b.on_date === dated.dates[d] && (b.classes || []).includes(cls.key) && overlap(parseTime(bookingTime(b)), span)) || null
}

/**
 * One room's week: rows of { time, days: [[{ s, t, classes, kind, booking, dated, moved, clash }]] }
 * sorted by start time. A lesson several classes share (same name, same
 * teachers, same time) appears once with every class listed. Two different
 * things whose times overlap on the same day are both marked as a clash.
 *
 * With `dated`, that week's bookings are in it too: a booking `{ booking,
 * dated, id, row }`, and a lesson a booking moves out of this room stays as
 * `{ moved: 'Room 3.1', gone: the booking's time }`, which is not a clash in
 * that time. A lesson moved into this room shows only as its booking, with the
 * class and the lesson's name.
 */
export function roomWeek(schedule, room, dated = null) {
  const rows = new Map()
  const rowFor = (time) => {
    if (!rows.has(time)) rows.set(time, { time, days: DAYS.map(() => []) })
    return rows.get(time)
  }
  const movedLessons = new Map() // booking id -> lesson names it moves
  for (const cls of schedule.classes || []) {
    for (const row of cls.rows || []) {
      DAYS.forEach((_, d) => {
        const cell = cellOf(row, d)
        const usual = roomOf(schedule, cls, cell)
        const move = usual ? moveOf(dated, cls, d, row.time) : null
        if (move && !sameRoom(move.room, usual)) {
          if (!movedLessons.has(move.id)) movedLessons.set(move.id, [])
          if (!movedLessons.get(move.id).includes(cell.s)) movedLessons.get(move.id).push(cell.s)
          if (!sameRoom(usual, room)) return
          const list = rowFor(row.time).days[d]
          const same = list.find((x) => x.moved && sameRoom(x.moved, move.room) && roomKey(x.s) === roomKey(cell.s))
          if (same) same.classes.push(cls.name)
          else list.push({ s: cell.s, t: [...(cell.t || [])], classes: [cls.name], kind: cell.kind, moved: move.room.trim(), gone: parseTime(bookingTime(move)) })
          return
        }
        if (!sameRoom(usual, room)) return
        const list = rowFor(row.time).days[d]
        const same = list.find((x) => !x.booking && !x.moved && roomKey(x.s) === roomKey(cell.s) && sameWho(x.t, cell.t))
        if (same) same.classes.push(cls.name)
        else list.push({ s: cell.s, t: [...(cell.t || [])], classes: [cls.name], kind: cell.kind })
      })
    }
  }
  for (const b of schedule.bookings || []) {
    if (!sameRoom(b.room, room) || !parseTime(b.time)) continue
    for (const d of b.days || []) {
      if (d >= 0 && d < DAYS.length) rowFor(b.time).days[d].push({ s: String(b.what || '').trim(), t: [...(b.who || [])], classes: [], booking: true })
    }
  }
  if (dated) {
    const classNames = new Map((schedule.classes || []).map((c) => [c.key, c.name]))
    for (const b of dated.bookings || []) {
      const d = (dated.dates || []).indexOf(b.on_date)
      if (d < 0 || !sameRoom(b.room, room) || !parseTime(bookingTime(b))) continue
      rowFor(bookingTime(b)).days[d].push({
        s: String(b.what || '').trim(), t: splitWho(b.who), classes: (b.classes || []).map((k) => classNames.get(k) || k),
        lessons: movedLessons.get(b.id) || [], booking: true, dated: true, id: b.id, row: b,
      })
    }
  }
  const sorted = [...rows.values()].sort((a, b) => startOf(a.time) - startOf(b.time) || (parseTime(a.time)?.end ?? 0) - (parseTime(b.time)?.end ?? 0))
  // A booking that brings a class into a room does not clash with that class's own lessons there.
  const ownClass = (bk, lesson) => bk.dated && !lesson.booking && lesson.classes.length > 0 && lesson.classes.every((n) => bk.classes.includes(n))
  const alike = (a, b) => (!a.booking && !b.booking && roomKey(a.s) === roomKey(b.s) && sameWho(a.t, b.t)) || ownClass(a, b) || ownClass(b, a)
  DAYS.forEach((_, d) => {
    const all = sorted.flatMap((row) => row.days[d].map((x) => ({ x, span: parseTime(row.time) })))
    all.forEach((a, i) => all.slice(i + 1).forEach((b) => {
      if (!overlap(a.span, b.span) || alike(a.x, b.x)) return
      const both = meet(a.span, b.span)
      if (!isOut(a.x, both) && !isOut(b.x, both)) { a.x.clash = true; b.x.clash = true }
    }))
  })
  return sorted
}

/** Names typed in a booking's "who" box. */
export const splitWho = (text) => String(text || '').split(/[,;]/).map((x) => x.trim()).filter(Boolean)

/**
 * What else is in each room on one date between two times ('13:15', '14:05'):
 * [{ name, note, level, listed, busy: [entries as in roomWeek] }]. `bookings`
 * are that week's dated bookings; the one being edited is left out by id.
 */
export function roomsAt(schedule, { date, start, end, bookings = [], dates, ignoreId }) {
  const d = (dates || []).indexOf(date)
  const span = parseTime(`${hm(start)}–${hm(end)}`)
  const dated = { dates: dates || [], bookings: bookings.filter((b) => b.id !== ignoreId) }
  return roomsIn(schedule).map((r) => {
    if (!span || d < 0) {
      // A weekend day has no timetable: only other bookings on that date.
      const busy = span ? dated.bookings.filter((b) => b.on_date === date && sameRoom(b.room, r.name) && overlap(parseTime(bookingTime(b)), span))
        .map((b) => ({ s: String(b.what || '').trim(), t: splitWho(b.who), classes: [], booking: true, dated: true, id: b.id, row: b })) : []
      return { ...r, busy }
    }
    const busy = roomWeek(schedule, r.name, dated).map((row) => ({ row, at: parseTime(row.time) })).filter(({ at }) => overlap(at, span))
      .flatMap(({ row, at }) => row.days[d].filter((x) => !isOut(x, meet(at, span))))
    return { ...r, busy }
  })
}

/**
 * One teacher's day on a date: teacherDay, with a lesson that a booking moves
 * shown in its new room ({ room, moved: true }), and their own bookings that
 * day added ({ booking: true }). `mine(b)` says whether a booking is theirs.
 */
export function teacherDayOn(schedule, name, day, { date, bookings = [], mine = () => false } = {}) {
  if (day < 0) return []
  const keyOf = new Map((schedule.classes || []).map((c) => [c.name, c.key]))
  const today = bookings.filter((b) => b.on_date === date && parseTime(bookingTime(b)))
  const used = new Set() // bookings already shown as a moved lesson
  const items = teacherDay(schedule, name, day).map((x) => {
    if (x.duty || !x.classes.length) return x
    const keys = x.classes.map((n) => keyOf.get(n))
    const b = today.find((y) => (y.classes || []).some((k) => keys.includes(k)) && overlap(parseTime(bookingTime(y)), parseTime(x.time)))
    if (!b || sameRoom(b.room, x.room)) return x
    used.add(b.id)
    // Only some of the classes move: "Room 2.2; Year 5: Room 3.1".
    const going = x.classes.filter((n) => (b.classes || []).includes(keyOf.get(n)))
    const room = going.length === x.classes.length ? b.room.trim() : `${x.room ? `${x.room}; ` : ''}${going.join(', ')}: ${b.room.trim()}`
    return { ...x, room, moved: true }
  })
  for (const b of today) {
    if (!mine(b) || used.has(b.id)) continue
    items.push({ time: bookingTime(b), s: String(b.what || '').trim(), classes: [], room: b.room.trim(), booking: true })
  }
  return items.sort((a, b) => startOf(a.time) - startOf(b.time))
}

/** What is in a room at one minute of the day, from its week's rows. */
export const inRoomAt = (rows, day, now) => (day < 0 ? [] : rows.filter((r) => isNow(r.time, now)).flatMap((r) => r.days[day]).filter((x) => !isOut(x, { start: now, end: now + 1 })))

/** Two things in one room at once: [{ room, day, time, items }], one per room, day and time row. With `dated`, that week's bookings count. */
export function roomClashes(schedule, dated = null) {
  const out = []
  for (const r of roomsIn(schedule)) {
    for (const row of roomWeek(schedule, r.name, dated)) {
      row.days.forEach((list, day) => {
        const items = list.filter((x) => x.clash)
        if (items.length) out.push({ room: r.name, day, time: row.time, items })
      })
    }
  }
  return out
}

/** Classes with no room of their own. */
export const classesWithoutRoom = (schedule) => (schedule.classes || []).filter((c) => !String(c.room || '').trim())

/** A class with a new homeroom teacher: the old one's name on its Homeroom rows changes with it. */
export function withHomeroom(cls, from) {
  if (!bare(from) || !bare(cls.homeroom) || sameTeacher(from, cls.homeroom)) return cls
  const swap = (x) => (x.kind === 'homeroom' && (x.t || []).some((n) => sameTeacher(n, from)) ? { ...x, t: x.t.map((n) => (sameTeacher(n, from) ? cls.homeroom.trim() : n)) } : x)
  return { ...cls, rows: (cls.rows || []).map((r) => (r.days ? { ...r, days: r.days.map(swap) } : swap(r))) }
}

// ---- Two people editing ----
// The schedule is saved whole. What each person changed is told apart class by
// class, then the duties, the rooms, the room rules and the weekly bookings.

/** The same content, whatever order the keys come in (the database keeps its own). */
export function sameContent(a, b) {
  const plain = (x) => JSON.stringify(x ?? null, (_k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v))
  return plain(a) === plain(b)
}

/**
 * An edit put onto what someone else saved in the meantime: `base` is the
 * schedule the edit started from, `mine` the edit, `theirs` what is saved now.
 * { schedule, both: what both of them changed (class names, 'duties', 'rooms'…) };
 * for those `mine` is taken, so ask first when there are any.
 */
export function mergeSchedule(base, mine, theirs) {
  const both = []
  const pick = (label, b, m, t) => {
    if (sameContent(m, b) || sameContent(m, t)) return t
    if (!sameContent(t, b)) both.push(label)
    return m
  }
  const out = {}
  for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) if (k !== 'classes') out[k] = pick(k, base[k], mine[k], theirs[k])
  const find = (s, key) => (s.classes || []).find((c) => c.key === key)
  const keys = [...new Set([...(mine.classes || []), ...(theirs.classes || [])].map((c) => c.key))]
  out.classes = keys.map((key) => { const [b, m, t] = [find(base, key), find(mine, key), find(theirs, key)]; return pick((m || t).name, b, m, t) }).filter(Boolean)
  return { schedule: out, both }
}

/** A copy of the schedule with one room renamed everywhere it is named. */
export function renameRoom(schedule, from, to) {
  const next = clone(schedule)
  const name = String(to || '').trim()
  if (!name || name === from) return next
  const swap = (x) => (sameRoom(x, from) ? name : x)
  next.rooms = (next.rooms || []).map((r) => ({ ...r, name: swap(r.name) }))
  next.roomRules = (next.roomRules || []).map((r) => ({ ...r, room: swap(r.room) }))
  next.bookings = (next.bookings || []).map((b) => ({ ...b, room: swap(b.room) }))
  for (const cls of next.classes || []) {
    if (cls.room) cls.room = swap(cls.room)
    for (const row of cls.rows || []) {
      if (row.r) row.r = swap(row.r)
      for (const cell of row.days || []) if (cell.r) cell.r = swap(cell.r)
    }
  }
  return next
}

// A soft colour per subject, the same everywhere it appears.
const TONES = [
  'bg-sky-50 text-sky-900 border-sky-200', 'bg-indigo-50 text-indigo-900 border-indigo-200', 'bg-emerald-50 text-emerald-900 border-emerald-200',
  'bg-amber-50 text-amber-900 border-amber-200', 'bg-rose-50 text-rose-900 border-rose-200', 'bg-violet-50 text-violet-900 border-violet-200',
  'bg-teal-50 text-teal-900 border-teal-200', 'bg-orange-50 text-orange-900 border-orange-200', 'bg-fuchsia-50 text-fuchsia-900 border-fuchsia-200',
  'bg-lime-50 text-lime-900 border-lime-200', 'bg-cyan-50 text-cyan-900 border-cyan-200',
]
const FIXED = [[/english|literacy|phonic|book/i, 0], [/math/i, 1], [/science|world/i, 2], [/review|study/i, 3], [/well/i, 4], [/art|craft/i, 5], [/techn|maker/i, 6], [/cook/i, 7], [/movement|pe\b|dance|play/i, 9], [/duty/i, 8]]
export function subjectTone(subject) {
  const s = String(subject || '')
  const fixed = FIXED.find(([re]) => re.test(s))
  if (fixed) return TONES[fixed[1]]
  return TONES[[...s.toLowerCase()].reduce((a, ch) => a + ch.charCodeAt(0), 0) % TONES.length]
}

export const KIND_TONE = {
  routine: 'bg-slate-50 text-slate-500', homeroom: 'bg-slate-100 text-slate-600', break: 'bg-amber-50/60 text-amber-800', lunch: 'bg-green-50/70 text-green-800',
}
