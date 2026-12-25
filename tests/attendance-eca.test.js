import { describe, it, expect } from 'vitest'
import { sessionDates, currentTerm, defaultSession, nextSession, weekNumber, termProgress, termCalendar, joinedLater, registerState, heldSessions, dueOn, awayFromPra, memberFlags, candidates, sessionsToday, yearGroupsText, timeText } from '../src/lib/eca.js'

// Quarter 2: Mon 26 Oct to Wed 2 Dec 2026, closed on Tue 24 and Wed 25 Nov.
const q2 = { id: 'q2', name: 'Quarter 2', from_date: '2026-10-26', to_date: '2026-12-02', start_time: '15:30', end_time: '16:15' }
const q3 = { id: 'q3', name: 'Quarter 3', from_date: '2027-01-11', to_date: '2027-03-10', start_time: '15:30', end_time: '16:15' }
const off = [{ iso: '2026-11-24', end: '2026-11-25' }]
const monday = { id: 'games', term_id: 'q2', name: 'Table Games', weekday: 1, year_groups: ['Kindergarten', 'Year 1'] }
const wednesday = { id: 'readers', term_id: 'q2', name: 'Readers', weekday: 3, year_groups: ['Year 1'] }

describe('the edges of a term', () => {
  it('meets on its first and its last day, and not when PRA is closed', () => {
    expect(sessionDates(monday, q2, off)).toEqual(['2026-10-26', '2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30'])
    expect(sessionDates(wednesday, q2, off)).toEqual(['2026-10-28', '2026-11-04', '2026-11-11', '2026-11-18', '2026-12-02'])
  })
  it('the current term is this one on its last day, the next one the day after, and the last one when none follows', () => {
    expect(currentTerm([q2, q3], '2026-12-02').id).toBe('q2')
    expect(currentTerm([q2, q3], '2026-12-03').id).toBe('q3')
    expect(currentTerm([q2, q3], '2027-03-11').id).toBe('q3')
    expect(currentTerm([], '2026-12-03')).toBe(null)
  })
  it('numbers its weeks from the week of the first day', () => {
    expect([weekNumber(q2, '2026-10-26'), weekNumber(q2, '2026-11-01'), weekNumber(q2, '2026-11-02'), weekNumber(q2, '2026-12-02')]).toEqual([1, 1, 2, 6])
    expect(termProgress(q2, '2026-10-25')).toEqual({ state: 'before', days: 1, weeks: 6 })
    expect(termProgress(q2, '2026-12-02')).toEqual({ state: 'during', week: 6, weeks: 6 })
    expect(termProgress(q2, '2026-12-03')).toEqual({ state: 'after', weeks: 6 })
    expect(termCalendar(q2, [monday, wednesday], off).weeks.length).toBe(6)
  })
  it('opens on today, else the last one held, else the first', () => {
    const s = sessionDates(monday, q2, off)
    expect([defaultSession(s, '2026-11-02'), defaultSession(s, '2026-11-05'), defaultSession(s, '2026-10-01'), defaultSession(s, '2027-01-01')]).toEqual(['2026-11-02', '2026-11-02', '2026-10-26', '2026-11-30'])
    expect(nextSession(s, '2026-12-01')).toBe(null)
  })
  it('today on Home follows the day, the term and the closed days', () => {
    const eca = { terms: [q2], activities: [monday, wednesday], members: [] }
    expect(sessionsToday(eca, off, '2026-11-02').list.map((a) => a.id)).toEqual(['games'])
    expect(sessionsToday(eca, off, '2026-11-25').list).toEqual([])
    expect(sessionsToday(eca, off, '2026-12-07').list).toEqual([])
  })
})

describe('where a register stands', () => {
  const kids = ['an', 'bo', 'cy'].map((id) => ({ id, full_name: id, level: 'Year 1', status: 'active' }))
  const at = (date, marks, away, list = kids, today = '2026-11-09') => {
    const r = registerState(date, list, { marked: (s) => marks.includes(s.id), away: (s) => away.includes(s.id) }, today)
    return `${r.state} ${r.covered}/${r.size}`
  }
  it('taken, part taken, not taken', () => {
    expect(at('2026-11-02', ['an', 'bo', 'cy'], [])).toBe('taken 3/3')
    expect(at('2026-11-02', ['an', 'bo'], ['cy'])).toBe('taken 3/3')
    expect(at('2026-11-02', ['an'], [])).toBe('partial 1/3')
    expect(at('2026-11-02', [], [])).toBe('missing 0/3')
  })
  it('a student absent from PRA does not hide a register nobody took', () => {
    expect(at('2026-11-02', [], ['cy'])).toBe('missing 1/3')
    expect(at('2026-11-09', [], ['cy'])).toBe('today 1/3')
    expect(at('2026-11-02', [], ['an', 'bo', 'cy'])).toBe('taken 3/3')
  })
  it('a student who joined during the term leaves the weeks before alone', () => {
    const on = (student_id, created_at, activity_id = 'games') => ({ activity_id, student_id, created_at })
    // The list was typed in on 3 November, after two sessions; Cy came on it on the 10th (Hội An time, the 9th in UTC).
    const eca = { members: [on('an', '2026-11-03T02:00:00Z'), on('bo', '2026-11-03T09:00:00Z'), on('cy', '2026-11-09T20:00:00Z'), on('cy', '2026-10-01T02:00:00Z', 'chess')] }
    const later = joinedLater(eca, 'games')
    expect(later).toEqual({ cy: '2026-11-10' })
    const stand = (date, marks) => { const r = registerState(date, kids, { marked: (s) => marks.includes(s.id), away: () => false, later }, '2026-11-30'); return `${r.state} ${r.covered}/${r.size}` }
    expect([stand('2026-11-02', ['an', 'bo']), stand('2026-11-09', ['an', 'bo']), stand('2026-11-16', ['an', 'bo'])]).toEqual(['taken 2/2', 'taken 2/2', 'partial 2/3'])
    expect(stand('2026-11-02', ['an', 'bo', 'cy'])).toBe('taken 3/3') // marked all the same: it counts
    expect(stand('2026-11-02', [])).toBe('missing 0/2') // a register nobody took still shows
    expect(joinedLater({ members: [on('an', null)] }, 'games')).toEqual({})
  })
  it('a trip ahead does not make a week to come look taken', () => {
    expect(at('2026-11-16', [], ['an', 'bo', 'cy'])).toBe('future 0/3')
  })
  it('a student who has left PRA is not waited for, but keeps the weeks they were marked in', () => {
    const list = [kids[0], { ...kids[1], end_date: '2026-11-05' }, { ...kids[2], status: 'inactive' }]
    expect(at('2026-11-09', ['an'], [], list)).toBe('taken 1/1')
    expect(at('2026-11-02', ['an', 'bo', 'cy'], [], list)).toBe('taken 3/3')
    expect([dueOn(list[1], '2026-11-05'), dueOn(list[1], '2026-11-06'), dueOn(list[2], '2026-11-02')]).toEqual([true, false, false])
  })
  it('a student whose start date is still to come is not waited for', () => {
    const list = [kids[0], { ...kids[1], start_date: '2026-11-09' }]
    expect(at('2026-11-02', ['an'], [], list)).toBe('taken 1/1')
    expect([dueOn(list[1], '2026-11-08'), dueOn(list[1], '2026-11-09')]).toEqual([false, true])
  })
  it('today counts as held once someone is marked', () => {
    const s = ['2026-11-02', '2026-11-09', '2026-11-16']
    expect(heldSessions(s, [], '2026-11-09')).toEqual(['2026-11-02'])
    expect(heldSessions(s, [{ date: '2026-11-09' }], '2026-11-09')).toEqual(['2026-11-02', '2026-11-09'])
  })
})

describe('the day register and the lists', () => {
  it('a student absent from PRA, or on a trip, is away; present or late is not', () => {
    const trips = [{ student_id: 'bo', from_date: '2026-11-02', to_date: '2026-11-06' }]
    const daily = { 'an|2026-11-02': 'absent', 'cy|2026-11-02': 'late', 'bo|2026-11-04': 'present' }
    expect(['an', 'bo', 'cy'].map((id) => awayFromPra(daily, trips, id, '2026-11-02'))).toEqual(['absent', 'travel', null])
    expect(awayFromPra(daily, trips, 'bo', '2026-11-04')).toBe(null)
    expect(awayFromPra(null, trips, 'an', '2026-11-02')).toBe(null)
  })
  it('flags Nursery, another year group, half days, two activities and leavers', () => {
    const eca = { activities: [monday, wednesday], members: [{ activity_id: 'readers', student_id: 'an' }] }
    const flags = (s) => memberFlags({ id: 'an', status: 'active', level: 'Year 1', ...s }, monday, { eca, day: '2026-11-09' })
    expect(flags({})).toEqual(['ecaFlagTwo'])
    expect(flags({ level: 'Nursery' })[0]).toBe('ecaFlagNursery')
    expect(flags({ level: 'Year 7', partial_from: '11:35', end_date: '2026-11-08' })).toEqual(['ecaFlagYears', 'ecaFlagHalfDay', 'ecaFlagLeft', 'ecaFlagTwo'])
  })
  it('offers enrolled students who are not on the list, its year groups first', () => {
    const students = [{ id: 'a', full_name: 'A', level: 'Year 7' }, { id: 'b', full_name: 'B', level: 'Year 1' }, { id: 'c', full_name: 'C', level: 'Year 1', status: 'pending' }, { id: 'd', full_name: 'D', level: 'Year 1' }]
    const { fit, other } = candidates(students, monday, { members: [{ activity_id: 'games', student_id: 'd' }] })
    expect([fit.map((s) => s.id), other.map((s) => s.id)]).toEqual([['b'], ['a']])
  })
  it('names year groups and times in both languages', () => {
    expect([yearGroupsText([], 'en'), yearGroupsText(['Year 1', 'Year 2', 'Year 3'], 'en'), yearGroupsText(['Year 1', 'Year 3'], 'vi')]).toEqual(['All year groups', 'Years 1 to 3', 'Year 1, Year 3'])
    expect([timeText(q2, 'en'), timeText(q2, 'vi')]).toEqual(['3:30–4:15 pm', '15:30–16:15'])
  })
})
