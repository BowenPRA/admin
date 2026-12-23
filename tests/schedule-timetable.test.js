// The Schedule page's logic: times, clashes, rooms free then, bookings that move a class, and two people editing.
import { describe, it, expect } from 'vitest'
import {
  cleanTime, inRoomAt, kindOfName, mergeSchedule, normalizeSchedule, parseTime, renameRoom, roomClashes, roomOf, roomsAt, roomWeek, sameContent, sameTeacher,
  teacherDay, teacherDayOn, todayIndex, withHomeroom,
} from '../src/lib/schedule.js'
import { addDays, bookingProblem, canChangeBooking, isoDate, mondayOf, startingMonday, weekDates } from '../src/lib/roomBookings.js'
import { DEFAULT_SCHEDULE } from '../src/data/schedule.js'

const all = (s, ...t) => [0, 1, 2, 3, 4].map(() => ({ s, t }))
const cls = (key, room, rows, extra = {}) => ({ key, name: `Class ${key.toUpperCase()}`, yearGroups: [], room, homeroom: '', rows, ...extra })
const make = (classes, extra = {}) => ({ classes, duties: [], rooms: [], roomRules: [], bookings: [], ...extra })
const MON = '2026-12-14'
const THU = '2026-12-17'
const dates = weekDates(MON)
const book = (p) => ({ id: 'b1', room: 'Lab', on_date: THU, start_time: '09:00:00', end_time: '10:00:00', what: '', who: '', classes: [], ...p })

describe('times', () => {
  it('reads the ways a time is typed', () => {
    expect(parseTime('8:45–9:35')).toEqual({ start: 525, end: 575 })
    expect(parseTime('2:20-3:10')).toEqual({ start: 860, end: 910 })
    expect(parseTime('11:15–1:45')).toEqual({ start: 675, end: 825 })
    expect(parseTime('soon')).toBe(null)
  })
  it('writes a time one way, so the same lesson in two classes stays one row', () => {
    for (const x of ['8:45-9:35', '8:45 - 9:35', '8:45 – 9:35', ' 8:45—9:35 ']) expect(cleanTime(x)).toBe('8:45–9:35')
  })
  it('Monday is 0 and a weekend day is -1', () => {
    expect(todayIndex(new Date('2026-12-14T08:00:00'))).toBe(0)
    expect(todayIndex(new Date('2026-12-18T08:00:00'))).toBe(4)
    expect(todayIndex(new Date('2026-12-19T08:00:00'))).toBe(-1)
  })
})

describe('names', () => {
  it('finds the same person with and without the title, its space and the accents', () => {
    expect(sameTeacher('Ms. Hồng V', 'Hong V')).toBe(true)
    expect(sameTeacher('Mr.An', 'An')).toBe(true)
    expect(sameTeacher('Ms. Hồng V', 'Ms. Hong N')).toBe(false)
    expect(sameTeacher('', '')).toBe(false)
    expect(sameTeacher('Drew', 'ew')).toBe(false)
  })
})

describe('a cell typed over', () => {
  const row = { time: '14:05–14:25', days: [{ s: 'Snack / Break', t: [], kind: 'break' }, { s: 'Cooking', t: ['Mr. An'] }] }
  it('a break that becomes a lesson is a lesson, and the other way round', () => {
    expect(kindOfName(row, 'Cooking')).toBe('')
    expect(kindOfName(row, ' snack / break ')).toBe('break')
    expect(kindOfName({ time: '10:00–10:30', all: 'Snack', kind: 'break' }, 'Snack')).toBe('break')
    expect(kindOfName(null, 'Snack')).toBe('')
  })
  it('so the teacher and the kitchen see it', () => {
    const s = make([cls('a', 'Room 1', [{ ...row, days: [{ s: 'Cooking', t: ['Mr. An'], ...(kindOfName(row, 'Cooking') && { kind: 'break' }) }] }])], { roomRules: [{ subject: 'Cooking', room: 'Kitchen' }] })
    expect(teacherDay(s, 'An', 0)).toMatchObject([{ s: 'Cooking', room: 'Kitchen' }])
  })
})

describe('clashes', () => {
  const two = (t1, t2, s2 = 'Math', who = ['Mr. Binh']) => make([cls('a', 'Lab', [{ time: t1, days: all('Art', 'Ms. An') }]), cls('b', 'Lab', [{ time: t2, days: all(s2, ...who) }])])
  it('none when one ends as the other starts', () => { expect(roomClashes(two('9:00–10:00', '10:00–11:00'))).toEqual([]) })
  it('one when they share five minutes', () => { expect(roomClashes(two('9:00–10:00', '9:55–11:00'))).toHaveLength(10) })
  it('a lesson two classes share is not a clash, whatever order its teachers are typed in', () => {
    const s = make([cls('a', 'Lab', [{ time: '9:00–10:00', days: all('Art', 'Ms. An', 'Mr. Binh') }]), cls('b', 'Lab', [{ time: '9:00–10:00', days: all('Art', 'Mr. Binh', 'Ms. An') }])])
    expect(roomClashes(s)).toEqual([])
    expect(roomWeek(s, 'Lab')[0].days[0]).toMatchObject([{ classes: ['Class A', 'Class B'] }])
  })
  it('the built-in timetable has none', () => { expect(roomClashes(DEFAULT_SCHEDULE)).toEqual([]) })
})

describe('a class moved to another room on a date', () => {
  // Class A: English 8:45-9:35, Science 9:35-10:25, in Room 1. Class B is in the Lab 9:35-10:25.
  const s = make([
    cls('a', 'Room 1', [{ time: '8:45–9:35', days: all('English', 'Ms. An') }, { time: '9:35–10:25', days: all('Science', 'Ms. An') }]),
    cls('b', 'Lab', [{ time: '9:35–10:25', days: all('Math', 'Mr. Binh') }]),
  ])
  const at = (room, start, end, bookings) => roomsAt(s, { date: THU, start, end, bookings, dates }).find((r) => r.name === room).busy
  it('its usual room is free for that lesson and the new room has it', () => {
    const b = book({ start_time: '08:45:00', end_time: '09:35:00', classes: ['a'] })
    expect(at('Room 1', '8:45', '9:35', [b])).toEqual([])
    expect(at('Lab', '8:45', '9:35', [b])).toHaveLength(1)
    expect(at('Lab', '9:35', '10:25', [b])).toMatchObject([{ s: 'Math' }])
    expect(roomClashes(s, { dates, bookings: [b] })).toEqual([])
    expect(roomWeek(s, 'Lab', { dates, bookings: [b] }).flatMap((r) => r.days[3]).find((x) => x.dated).lessons).toEqual(['English'])
  })
  it('moved into a room in use, both show as a clash on that day only', () => {
    const b = book({ start_time: '09:35:00', end_time: '10:25:00', classes: ['a'] })
    const list = roomClashes(s, { dates, bookings: [b] })
    expect(list.map((c) => [c.room, c.day])).toEqual([['Lab', 3]])
    expect(list[0].items).toHaveLength(2)
  })
  it('a booking across two lessons leaves the usual room in use until it starts', () => {
    const b = book({ room: 'Library', start_time: '09:15:00', end_time: '10:25:00', classes: ['a'] })
    expect(at('Room 1', '8:45', '9:15', [b])).toMatchObject([{ s: 'English' }]) // the class is still there
    expect(at('Room 1', '9:15', '10:25', [b])).toEqual([])
    const parents = book({ id: 'b2', room: 'Room 1', start_time: '08:45:00', end_time: '09:15:00', what: 'Parents' })
    expect(roomClashes(s, { dates, bookings: [b, parents] }).map((c) => [c.room, c.time])).toEqual([['Room 1', '8:45–9:15'], ['Room 1', '8:45–9:35']])
    const later = book({ id: 'b3', room: 'Room 1', start_time: '09:15:00', end_time: '10:25:00', what: 'Parents' })
    expect(roomClashes(s, { dates, bookings: [b, later] })).toEqual([])
    const rows = roomWeek(s, 'Room 1', { dates, bookings: [b] })
    expect(inRoomAt(rows, 3, 9 * 60)).toMatchObject([{ s: 'English' }])
    expect(inRoomAt(rows, 3, 9 * 60 + 15)).toEqual([])
    expect(inRoomAt(rows, 3, 9 * 60 + 35)).toEqual([])
    expect(inRoomAt(rows, -1, 9 * 60)).toEqual([])
  })
  it('the booking being changed does not count against itself, and a weekend has only bookings', () => {
    const b = book({ room: 'Library' })
    const lib = (o) => roomsAt(make([], { rooms: [{ name: 'Library' }] }), { start: '9:00', end: '10:00', bookings: [b], dates, ...o })[0].busy
    expect(lib({ date: THU })).toHaveLength(1)
    expect(lib({ date: THU, ignoreId: 'b1' })).toEqual([])
    expect(lib({ date: '2026-12-19' })).toEqual([])
  })
  it('shows on the teacher\'s own day', () => {
    const b = book({ start_time: '08:45:00', end_time: '09:35:00', classes: ['a'] })
    expect(teacherDayOn(s, 'An', 3, { date: THU, bookings: [b] }).map((x) => [x.s, x.room, !!x.moved])).toEqual([['English', 'Lab', true], ['Science', 'Room 1', false]])
    expect(teacherDayOn(s, 'An', 2, { date: '2026-12-16', bookings: [b] }).some((x) => x.moved)).toBe(false)
  })
})

describe('booking a room', () => {
  it('weeks start on Monday, and at the weekend the coming week shows first', () => {
    expect(mondayOf('2026-12-20')).toBe('2026-12-14')
    expect(startingMonday('2026-12-18')).toBe('2026-12-14')
    expect(startingMonday('2026-12-19')).toBe('2026-12-21')
    expect(weekDates('2026-12-28')).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01'])
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(isoDate(new Date('2026-12-16T23:30:00Z'))).toBe('2026-12-17') // 6:30 in the morning in Hội An
  })
  it('says what is missing', () => {
    expect(bookingProblem(book({}))).toBe('')
    expect(bookingProblem(book({ end_time: '09:00' }))).toBe('bookingEndsEarly')
    expect(bookingProblem(book({ room: ' ' }))).toBe('bookingNeedsRoom')
  })
  it('is changed by whoever made it, the office and the head, as in the database rules', () => {
    const b = { created_by: 'an@example.com' }
    expect(canChangeBooking(b, { me: { email: 'An@example.com' } })).toBe(true)
    expect(canChangeBooking(b, { me: { email: 'binh@example.com' } })).toBe(false)
    expect(canChangeBooking(b, { me: { email: 'binh@example.com' }, isOffice: true })).toBe(true)
  })
})

describe('changing the schedule', () => {
  it('a renamed room is renamed everywhere', () => {
    const s = make([cls('a', 'Lab', [{ time: '9:00–10:00', days: [{ s: 'Art', t: [], r: 'lab' }] }])], { rooms: [{ name: 'Lab' }], roomRules: [{ subject: 'Art', room: 'Lab' }], bookings: [{ room: 'Lab', time: '9:00–10:00', days: [0] }] })
    expect(JSON.stringify(renameRoom(s, 'Lab', 'Studio'))).not.toMatch(/"lab"/i)
  })
  it('a new homeroom teacher takes over the Homeroom rows', () => {
    const c = cls('a', 'Lab', [{ time: '8:30–8:45', all: 'Homeroom', kind: 'homeroom', t: ['Ms. An'] }, { time: '9:00–10:00', days: all('Art', 'Ms. An') }], { homeroom: 'Mr. Binh' })
    const next = withHomeroom(c, 'Ms. An')
    expect(next.rows[0].t).toEqual(['Mr. Binh'])
    expect(next.rows[1].days[0].t).toEqual(['Ms. An'])
    expect(roomOf(make([next]), next, next.rows[1].days[0])).toBe('Lab')
    expect(withHomeroom({ ...c, homeroom: '' }, 'Ms. An').rows[0].t).toEqual(['Ms. An'])
  })
  it('a saved copy from before rooms takes the built-in rooms, and one with rooms keeps its own', () => {
    const old = normalizeSchedule({ classes: [{ key: 'year7', name: 'Year 7', rows: [] }] })
    expect(old.classes[0].room).toBe('Room 2.4')
    expect(normalizeSchedule({ classes: [{ key: 'year7', name: 'Year 7', rows: [] }], rooms: [] }).classes[0].room).toBeUndefined()
    expect(normalizeSchedule(null)).toEqual(DEFAULT_SCHEDULE)
  })
})

describe('two people editing the schedule', () => {
  const base = make([cls('a', 'Room 1', []), cls('b', 'Room 2', [])], { version: 1 })
  const copy = () => JSON.parse(JSON.stringify(base))
  it('both changes are kept when they are in different parts', () => {
    const mine = copy(); mine.classes[0].room = 'Room 9'
    const theirs = copy(); theirs.duties = [{ time: '8:00–8:30', area: 'Gate', who: [] }]; theirs.classes[1].note = 'Theirs'
    const { schedule, both } = mergeSchedule(base, mine, theirs)
    expect(both).toEqual([])
    expect(schedule.classes.map((c) => [c.room, c.note])).toEqual([['Room 9', undefined], ['Room 2', 'Theirs']])
    expect(schedule.duties).toHaveLength(1)
  })
  it('the same class changed by both is named, and yours is taken', () => {
    const mine = copy(); mine.classes[0].room = 'Room 9'
    const theirs = copy(); theirs.classes[0].room = 'Room 8'
    const { schedule, both } = mergeSchedule(base, mine, theirs)
    expect(both).toEqual(['Class A'])
    expect(schedule.classes[0].room).toBe('Room 9')
  })
  it('classes added and removed on either side', () => {
    const mine = copy(); mine.classes.splice(0, 1)
    const theirs = copy(); theirs.classes.push(cls('c', 'Room 3', []))
    expect(mergeSchedule(base, mine, theirs).schedule.classes.map((c) => c.key)).toEqual(['b', 'c'])
    const changed = copy(); changed.classes[0].note = 'Theirs'
    expect(mergeSchedule(base, mine, changed).both).toEqual(['Class A'])
    expect(mergeSchedule(base, base, mine).schedule.classes.map((c) => c.key)).toEqual(['b'])
  })
  it('the order the database keeps its keys in is not a change', () => {
    expect(sameContent({ a: 1, b: [{ x: 1, y: 2 }] }, { b: [{ y: 2, x: 1 }], a: 1 })).toBe(true)
    expect(sameContent([1, 2], [2, 1])).toBe(false)
  })
})
