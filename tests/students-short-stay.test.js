import { describe, it, expect } from 'vitest'
import { DEFAULT_CALENDAR as cal } from '../src/lib/fees.js'
import { shortStayOf, shortStayGroups, missingFor, siblingsTogether, surnameMissing } from '../src/lib/shortStay.js'
import { searchIndex, matchesSearch } from '../src/lib/studentSearch.js'

// Made-up people only. The day is 23 December 2026, between Quarter 2 and Quarter 3.
const today = '2026-12-23'
const kid = (o) => ({ id: o.id || 'x', full_name: 'Test Child', status: 'pending', program: 'regular', ...o })
const groupOf = (o, on = today) => shortStayOf(kid(o), cal, on)?.group || null

describe('who is on a short stay', () => {
  it('a Global stay by its dates, enrolled or pending', () => {
    expect(groupOf({ status: 'active', start_date: '2027-01-05', end_date: '2027-01-22' })).toBe('coming')
    expect(groupOf({ status: 'active', start_date: '2027-01-05', end_date: '2027-01-22' }, '2027-01-12')).toBe('here')
    expect(shortStayOf(kid({ status: 'active', start_date: '2027-01-05', end_date: '2027-01-22' }), cal, '2027-01-12')).toMatchObject({ left: 10, weekdays: 14 })
  })
  it('a pending student with an end date stays on the tab once enrolled, though the dates make them Regular', () => {
    const dates = { start_date: '2027-01-05', end_date: '2027-03-31' }
    expect(groupOf(dates)).toBe('coming')
    expect(groupOf({ ...dates, status: 'active' }, '2027-01-06')).toBe('here')
  })
  it('a pending student with no last day, or no first day, is under dates missing', () => {
    expect(groupOf({ start_date: '2027-01-05' })).toBe('dates')
    expect(groupOf({ end_date: '2027-02-05' })).toBe('dates')
    expect(groupOf({ start_date: '2027-02-05', end_date: '2027-01-05' })).toBe('dates')
  })
  it('an enrolled student who is staying, or leaving after a long time, is not', () => {
    expect(groupOf({ status: 'active' })).toBe(null)
    expect(groupOf({ status: 'active', start_date: '2027-01-05' })).toBe(null)
    expect(groupOf({ status: 'active', start_date: '2026-08-04', end_date: '2027-01-22' }, '2027-01-06')).toBe(null)
    expect(groupOf({ status: 'active', program: 'global' })).toBe('dates')
  })
  it('finished: past students of this quarter, and anyone whose last day has gone by', () => {
    const stay = { start_date: '2026-11-25', end_date: '2026-12-17' }
    expect(groupOf({ ...stay, status: 'inactive' })).toBe('finished')
    expect(groupOf({ ...stay, status: 'active' })).toBe('finished')
    expect(groupOf({ status: 'inactive', start_date: '2026-08-10', end_date: '2026-09-04' })).toBe(null)
    expect(groupOf({ status: 'inactive', program: 'global' })).toBe(null)
  })
})

describe('the groups', () => {
  it('here now, each first day, dates missing, finished', () => {
    const list = [
      kid({ id: 'a', start_date: '2027-01-11', end_date: '2027-01-29' }),
      kid({ id: 'b', start_date: '2027-01-05', end_date: '2027-01-22' }),
      kid({ id: 'c', start_date: '2027-01-05' }),
      kid({ id: 'd', status: 'active', start_date: '2026-12-14', end_date: '2027-01-15' }),
      kid({ id: 'e', status: 'inactive', start_date: '2026-11-25', end_date: '2026-12-10' }),
      kid({ id: 'f', status: 'active' }),
    ]
    expect(shortStayGroups(list, cal, today).map((g) => [g.id, g.items.map((x) => x.s.id).join()])).toEqual([
      ['here', 'd'], ['from-2027-01-05', 'b'], ['from-2027-01-11', 'a'], ['dates', 'c'], ['finished', 'e'],
    ])
  })
  it('siblings sit together, the eldest first', () => {
    const items = [
      { s: { id: '1', nickname: 'Ann', family_id: 'f1', dob: '2019-01-01' } }, { s: { id: '2', nickname: 'Ben' } },
      { s: { id: '3', nickname: 'Zoe', family_id: 'f1', dob: '2016-01-01' } },
    ]
    expect(siblingsTogether(items).map((x) => x.s.id)).toEqual(['3', '1', '2'])
  })
})

describe('what is still missing', () => {
  const ctx = { students: [], families: [{ id: 'f', name: 'Test family', contacts: [{ name: 'Test Mother', email: 'mother@example.com' }] }], enrollments: [{ id: 'form1', student_id: 'x' }] }
  const keys = (o, on = today, c = ctx) => { const s = kid(o); return missingFor(s, shortStayOf(s, cal, on), c, on).map((m) => m.key) }
  it('names each gap', () => {
    expect(keys({ full_name: 'Mia (Test)', start_date: '2027-01-05' })).toEqual(['last', 'surname', 'photo', 'form', 'email'])
    expect(keys({ photo: 'p', family_id: 'f', start_date: '2027-01-05', end_date: '2027-01-22' }, today, { ...ctx, enrollments: [{ id: 'form1', student_id: 'x', checked_at: '2026-12-01' }] })).toEqual([])
  })
  it('says when the status is behind the dates', () => {
    expect(keys({ photo: 'p', family_id: 'f', start_date: '2027-01-05', end_date: '2027-01-22' }, '2027-01-06', { ...ctx, enrollments: null })).toEqual(['setEnrolled'])
    expect(keys({ status: 'active', photo: 'p', family_id: 'f', start_date: '2026-11-25', end_date: '2026-12-10' }, today, { ...ctx, enrollments: null })).toEqual(['setPast'])
  })
  it('one word is not a full name', () => { expect([surnameMissing({ full_name: 'Mia' }), surnameMissing({ full_name: 'Mia Test' })]).toEqual([true, false]) })
})

describe('the search box', () => {
  const s = { id: 's', full_name: 'Trần Lê Mia Đan', nickname: 'Mimi', first_name: 'Mia', student_code: 'S0123', level: 'Year 3', parent_phone: '' }
  const index = searchIndex(s, { name: 'Đan family', contacts: [{ name: 'Nguyễn Hoà', email: 'hoa@example.com', phone: '+84 905 111 222' }] }, [s])
  it.each(['tran', 'TRAN LE', 'mia tran', 'đan', 'dan family', 's0123', '0123', 'hoa nguyen', 'hoa@example', '0905 111 222', '+84905111222', '111 222', 'mimi'])('finds "%s"', (q) => { expect(matchesSearch(index, q)).toBe(true) })
  it.each(['tranh', 'mia nguyenx', '0905 111 223'])('does not find "%s"', (q) => { expect(matchesSearch(index, q)).toBe(false) })
  it('keeps "Year 7" to Year 7, whatever the ID says', () => {
    const a = searchIndex({ id: 'a', full_name: 'Lina Stone', level: 'Year 3', student_code: 'S0071' })
    const b = searchIndex({ id: 'b', full_name: 'Omar Field', level: 'Year 7', student_code: 'S0123' })
    expect([a, b].map((x) => matchesSearch(x, 'year 7'))).toEqual([false, true])
    expect([a, b].map((x) => matchesSearch(x, '71'))).toEqual([true, false]) // the ID by its number
    expect([a, b].map((x) => matchesSearch(x, 's007'))).toEqual([true, false])
  })
})
