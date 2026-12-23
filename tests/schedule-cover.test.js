// Cover for an absent teacher: what they have, who is free, and what happens to a cover when things change.
import { describe, it, expect } from 'vitest'
import {
  awayOn, badPart, choicesAt, cleanCover, coverConflict, coverCount, coverIssues, coverMarks, coverPeople, coversBy, coverText, handOnSlots, knockSlot, mergeSlots, outOfDate, personAt, pruneKnocks, slotsFor,
} from '../src/lib/cover.js'
import { db } from '../src/lib/db.js'

const all = (s, ...t) => [0, 1, 2, 3, 4].map(() => ({ s, t }))
const cls = (key, rows) => ({ key, name: `Class ${key.toUpperCase()}`, yearGroups: [], room: `Room ${key.toUpperCase()}`, homeroom: '', rows })
const S = {
  classes: [
    cls('a', [{ time: '8:30–8:45', all: 'Homeroom', kind: 'homeroom', t: ['Ms. An'] }, { time: '9:00–10:00', days: all('English', 'Ms. An') }, { time: '13:00–14:00', days: all('Art', 'Ms. An') }]),
    cls('b', [{ time: '9:00–10:00', days: all('Math', 'Mr. Binh') }]),
    cls('c', [{ time: '9:00–10:00', days: all('Science', 'Ms. Chi') }]),
  ],
  duties: [{ time: '10:00–10:20', area: 'Yard', who: [[], [], [], ['An', 'Ms. Dung'], []] }], rooms: [], roomRules: [], bookings: [],
}
const THU = '2026-12-17'
const L = (en) => en
const slot = (id, usual, cover, p = {}) => ({ id, time: '9:00–10:00', what: id, kind: 'lesson', classes: [], room: '', usual, cover, none: false, note: '', ...p })
const free = (cover, name, others = [], away = []) => personAt(S, name, { date: cover.on_date, slot: cover.slots[0], cover, others, away }).free

describe('what the person away has', () => {
  it('lessons, homeroom and duties in time order; nothing at the weekend', () => {
    expect(slotsFor(S, 'An', THU).map((s) => [s.time, s.kind, s.what])).toEqual([['8:30–8:45', 'homeroom', 'Homeroom'], ['9:00–10:00', 'lesson', 'English'], ['10:00–10:20', 'duty', 'Yard'], ['13:00–14:00', 'lesson', 'Art']])
    expect(slotsFor(S, 'An', '2026-12-18').some((s) => s.kind === 'duty')).toBe(false)
    expect(slotsFor(S, 'An', '2026-12-19')).toEqual([])
  })
  it('part of the day: what ends as they leave, or starts as they come back, is still theirs', () => {
    expect(slotsFor(S, 'An', THU, { from_time: '10:00', to_time: '13:00' }).map((s) => s.what)).toEqual(['Yard'])
    expect(slotsFor(S, 'An', THU, { from_time: '12:00' }).map((s) => s.what)).toEqual(['Art'])
    expect(slotsFor(S, 'An', THU, { from_time: '09:30', to_time: '09:40' }).map((s) => s.what)).toEqual(['English'])
    expect([badPart({ from_time: '08:00', to_time: '01:25' }), badPart({ from_time: '08:00', to_time: '' }), badPart({})]).toEqual([true, false, false])
  })
  it('in the room that day\'s booking moves the class to', () => {
    const bookings = [{ id: 'b', room: 'Library', on_date: THU, start_time: '09:00:00', end_time: '10:00:00', classes: ['a', 'b'] }]
    expect(slotsFor(S, 'An', THU, { bookings }).find((s) => s.what === 'English').room).toBe('Library')
    const parent = slot('p', 'Ms. An', 'Mr. Binh')
    expect(handOnSlots(S, parent, [{ time: '9:00–10:00', s: 'Math', classes: ['Class B'], room: 'Room B' }], { date: THU, bookings })).toMatchObject([{ what: 'Math', room: 'Library', knock: 'p', usual: 'Mr. Binh' }])
  })
})

describe('who can cover', () => {
  const cover = { on_date: THU, absent: 'Ms. An', slots: [slot('English', 'Ms. An', '')] }
  it('not someone teaching then, unless their own lesson has been handed on', () => {
    expect(free(cover, 'Mr. Binh')).toBe(false)
    expect(free(cover, 'Ms. Dung')).toBe(true)
    const handed = { ...cover, slots: [slot('English', 'Ms. An', 'Mr. Binh'), slot('Math', 'Mr. Binh', 'Ms. Dung', { knock: 'English' })] }
    expect(coverIssues(S, handed)).toEqual({ English: { busy: [], covering: [], away: null }, Math: { busy: [], covering: [], away: null } })
  })
  it('not someone away then: all day, or in that part of it', () => {
    const away = (from_time, to_time) => awayOn(THU, { covers: [{ on_date: THU, absent: 'Dung', from_time, to_time }] })
    expect(free(cover, 'Ms. Dung', [], away(null, null))).toBe(false)
    expect(free(cover, 'Ms. Dung', [], away('10:00:00', '12:00:00'))).toBe(true)
    expect(free(cover, 'Ms. Dung', [], away('09:50:00', '12:00:00'))).toBe(false)
  })
  it('the staff log says who is away, and a half day does not', () => {
    const staff = [{ id: 1, title: 'Ms.', name: 'Dung' }, { id: 2, title: 'Mr.', name: 'Em' }]
    expect(awayOn(THU, { staff, marks: [{ staff_id: 1, on_date: THU, status: 'sick' }, { staff_id: 2, on_date: THU, status: 'half' }] }).map((a) => a.name)).toEqual(['Ms. Dung'])
  })
  it('not someone covering then on another cover, saved or not', () => {
    const other = { on_date: THU, absent: 'Ms. Chi', slots: [slot('Science', 'Ms. Chi', 'Ms. Dung')] }
    expect(free(cover, 'Ms. Dung', [other])).toBe(false) // neither has an id yet
    expect(free({ ...cover, id: '1' }, 'Ms. Dung', [{ ...other, id: '2' }])).toBe(false)
    expect(free({ ...cover, id: '1' }, 'Ms. Dung', [{ ...other, id: '1' }])).toBe(true) // the same cover as it was before the changes
  })
  it('the free come first, those with fewest covers that day before the others, then the busy, then the away', () => {
    const c = { ...cover, slots: [cover.slots[0], slot('Art', 'Ms. An', 'Ms. Dung', { time: '13:00–14:00' })] }
    const list = choicesAt(S, ['Ms. An', 'Mr. Binh', 'Ms. Chi', 'Ms. Dung', 'Mr. Em'], { date: THU, slot: c.slots[0], cover: c, away: awayOn(THU, { covers: [{ on_date: THU, absent: 'Ms. Chi' }] }) })
    expect(list.map((x) => x.name)).toEqual(['Mr. Em', 'Ms. Dung', 'Mr. Binh', 'Ms. Chi'])
  })
  it('not the kitchen or the driver, in either language', () => {
    const p = (name, job) => ({ title: 'Ms.', name, job })
    expect(coverPeople({ classes: [] }, [p('A', 'Kitchen'), p('B', 'Nhà bếp'), p('C', ' tài xế'), p('D', 'Trợ giảng'), { ...p('E', 'Teacher'), active: false }])).toEqual(['Ms. D'])
  })
})

describe('a cover made again', () => {
  const p = slot('English', 'Ms. An', 'Mr. Binh')
  const k1 = slot('Math', 'Mr. Binh', 'Ms. Chi', { knock: 'English' })
  const k2 = slot('Science', 'Ms. Chi', 'Ms. Dung', { knock: 'Math' })
  it('keeps a lesson handed on twice', () => {
    expect(mergeSlots([{ ...p, cover: '' }], [p, k1, k2])).toMatchObject({ slots: [{ id: 'English', cover: 'Mr. Binh' }, { id: 'Math' }, { id: 'Science' }], dropped: [] })
  })
  it('and drops both when the first cover changes', () => {
    expect(pruneKnocks([{ ...p, cover: 'Mr. Em' }, k1, k2]).map((s) => s.id)).toEqual(['English'])
    expect(pruneKnocks([p, k2]).map((s) => s.id)).toEqual(['English'])
  })
  it('keeps who covers what when the timetable changes, and says what came off', () => {
    const [home, english, yard, art] = slotsFor(S, 'Ms. An', THU)
    const old = [home, { ...english, cover: 'Mr. Binh', note: 'Page 4' }, yard, { ...art, none: true }]
    const next = { ...S, classes: S.classes.map((c) => (c.key === 'a' ? { ...c, rows: c.rows.slice(0, 2) } : c)) }
    const { slots, dropped } = mergeSlots(slotsFor(next, 'Ms. An', THU), old, { schedule: next, date: THU })
    expect(slots.map((s) => [s.what, s.cover, s.note])).toEqual([['Homeroom', '', ''], ['English', 'Mr. Binh', 'Page 4'], ['Yard', '', '']])
    expect(dropped.map((s) => s.what)).toEqual(['Art'])
  })
  it('drops a handed-on lesson that is not on the Schedule that day', () => {
    const fresh = slotsFor(S, 'Ms. An', THU)
    const english = { ...fresh[1], cover: 'Mr. Binh' }
    const math = { ...knockSlot({ time: '9:00–10:00', s: 'Math', classes: ['Class B'] }, 'Mr. Binh', english.id), cover: 'Ms. Dung' }
    const without = { ...S, classes: S.classes.filter((c) => c.key !== 'b') }
    expect(mergeSlots(fresh, [english, math], { schedule: S, date: THU }).slots.some((s) => s.knock)).toBe(true)
    expect(mergeSlots(fresh, [english, math], { schedule: without, date: THU })).toMatchObject({ dropped: [{ what: 'Math' }] })
  })
})

describe('a saved cover the Schedule has moved on from', () => {
  const change = (row) => ({ ...S, classes: S.classes.map((c) => (c.key === 'a' ? { ...c, rows: c.rows.map((r, i) => (i === 1 ? { ...r, ...row } : r)) } : c)) })
  const english = slotsFor(S, 'Ms. An', THU)[1]
  const saved = (p = {}) => ({ id: '1', on_date: THU, absent: 'Ms. An', from_time: null, to_time: null, slots: slotsFor(S, 'Ms. An', THU).map((s) => ({ ...s, cover: 'Ms. Dung', note: 'Page 4' })), ...p })
  const says = (c, schedule = S, bookings = []) => outOfDate(c, schedule, { bookings, today: THU })
  const booking = { id: 'b', room: 'Library', on_date: THU, start_time: '09:00:00', end_time: '10:00:00', classes: ['a'] }
  it('says so when a lesson, its time, its room or a room booking has changed', () => {
    expect(says(saved())).toBe(false)
    expect(says(saved(), change({ days: all('Drama', 'Ms. An') }))).toBe(true)
    expect(says(saved(), change({ time: '9:10–10:10' }))).toBe(true)
    expect(says(saved(), change({ days: all('English', 'Ms. Chi') }))).toBe(true)
    expect(says(saved(), { ...S, classes: S.classes.map((c) => (c.key === 'a' ? { ...c, room: 'Room 9' } : c)) })).toBe(true)
    expect(says(saved(), S, [booking])).toBe(true)
    expect(says(saved(), S, [{ ...booking, on_date: '2026-12-18' }])).toBe(false)
  })
  it('not for a day that is over, a cover not saved yet, or a change outside the part of the day', () => {
    const other = change({ days: all('Drama', 'Ms. An') })
    expect(outOfDate(saved(), other, { today: '2026-12-18' })).toBe(false)
    expect(says(saved({ id: undefined }), other)).toBe(false)
    const afternoon = { from_time: '12:00:00', to_time: '16:00:00' }
    expect(says(saved({ ...afternoon, slots: slotsFor(S, 'Ms. An', THU, afternoon) }), other)).toBe(false)
  })
  it('a lesson handed on counts too, and making the cover again puts it right', () => {
    const math = handOnSlots(S, { ...english, cover: 'Mr. Binh' }, [{ time: '9:00–10:00', s: 'Math', classes: ['Class B'], room: 'Room B' }], { date: THU })[0]
    const c = saved({ slots: [...slotsFor(S, 'Ms. An', THU).map((s) => ({ ...s, cover: s.id === english.id ? 'Mr. Binh' : '' })), { ...math, cover: 'Ms. Dung' }] })
    expect(says(c)).toBe(false)
    const bookings = [{ ...booking, classes: ['b'] }]
    expect(says(c, S, bookings)).toBe(true)
    const { slots } = mergeSlots(slotsFor(S, 'Ms. An', THU, { bookings }), c.slots, { schedule: S, date: THU, bookings })
    expect(slots.find((s) => s.knock)).toMatchObject({ what: 'Math', room: 'Library', cover: 'Ms. Dung' })
    expect(says({ ...c, slots }, S, bookings)).toBe(false)
  })
})

describe('the staff log mark', () => {
  it('Half day is offered for part of the day only', () => {
    expect(coverMarks({ from_time: '', to_time: '' }).map((s) => s.key)).toEqual(['leave', 'sick', 'unpaid', 'absent'])
    expect(coverMarks({ from_time: '08:00', to_time: '12:25' }).map((s) => s.key)).toEqual(['half', 'leave', 'sick', 'unpaid', 'absent'])
  })
})

describe('saving', () => {
  it('sees what someone else did in the meantime', async () => {
    const row = await db.covers.save(cleanCover({ on_date: THU, absent: ' Ms. An ', from_time: '08:00:00', to_time: '', note: ' ', slots: [slot('x', 'Ms. An', ' Mr. Binh ')] }))
    expect(row).toMatchObject({ absent: 'Ms. An', from_time: '08:00', to_time: null, note: null, slots: [{ cover: 'Mr. Binh' }] })
    const now = () => db.covers.between(THU, THU)
    expect(coverConflict(row, await now())).toBe(null)
    expect(coverConflict({ on_date: THU, absent: 'An' }, await now())).toMatchObject({ why: 'exists', row: { id: row.id } })
    expect(coverConflict({ on_date: THU, absent: 'Ms. Chi' }, await now())).toBe(null)
    expect(coverConflict({ ...row, updated_at: '2026-12-16T00:00:00Z' }, await now())).toMatchObject({ why: 'changed' })
    await db.covers.remove(row.id)
    expect(coverConflict(row, await now())).toEqual({ why: 'deleted', row: null })
  })
  it('counts and lists', () => {
    const c = { id: '1', on_date: THU, absent: 'Ms. An', slots: [slot('English', 'Ms. An', 'Mr. Binh'), slot('Art', 'Ms. An', '', { none: true, note: 'joins Class B' }), slot('PE', 'Ms. An', '')] }
    expect(coverCount(c)).toEqual({ done: 2, total: 3 })
    expect(coversBy([c], 'Binh')).toMatchObject([{ slots: [{ id: 'English' }] }])
    expect(coverText([c], L, 'en')).toContain('Ms. An is away on Thursday 17 December (all day).')
    expect(coverText([c], L, 'en')).toContain('PE: NOT COVERED YET')
  })
})
