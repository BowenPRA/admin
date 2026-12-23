import { describe, it, expect } from 'vitest'
import { DEFAULT_CALENDAR } from '../src/lib/fees.js'
import { quartersOf, currentQuarter, finishingThisQuarter, noClassDays, classDaysBetween, isClassDay, reportShare, enoughDays, endOnInvoice } from '../src/lib/studentDates.js'
import { addDays } from '../src/lib/trialCalendar.js'
import { yearGroupForBirthday, suggestClass } from '../src/lib/placement.js'
import { supplyRecipients, supplyTodo, callName, HIEN } from '../src/lib/supplyCheck.js'
import { ageOf, startsLater, afterEnd, notExpected } from '../src/lib/studentRecords.js'

// Start and end dates against the calendar, and the class a birthday points to. Made-up people only.
const cal = DEFAULT_CALENDAR
const [q1, q2] = quartersOf(cal)

describe('quarters', () => {
  it('the quarter is the one the day falls in, first and last day counted; between two, the one that ended', () => {
    expect(currentQuarter(cal, q2.start).id).toBe(q2.id)
    expect(currentQuarter(cal, q2.end).id).toBe(q2.id)
    if (addDays(q1.end, 1) < q2.start) expect(currentQuarter(cal, addDays(q1.end, 1)).id).toBe(q1.id)
    expect(currentQuarter(cal, '2020-01-01').id).toBe(q1.id)
    expect(currentQuarter({ quarters: [] }, q1.start)).toBeNull()
  })
  it('class days leave out weekends and closed days; nothing for a start after the end', () => {
    const off = noClassDays(cal)
    expect([...off].every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))).toBe(true)
    expect(classDaysBetween(cal, '2026-11-20', '2026-11-23', new Set())).toBe(2)
    expect(classDaysBetween(cal, '2026-11-23', '2026-11-20')).toBe(0)
    expect(classDaysBetween(cal, '', '2026-11-20')).toBe(0)
  })
  it('a day with classes is a weekday the calendar does not close', () => {
    expect(isClassDay(cal, '2026-12-16')).toBe(true) // a Wednesday
    // Saturday, Sunday, the winter break, a closed day, a make-up day
    expect(['2026-12-12', '2026-12-13', '2026-12-23', '2026-11-24', '2027-01-29'].map((d) => isClassDay(cal, d))).toEqual([false, false, false, false, false])
    expect(isClassDay({ schoolYear: '2030-2031' }, '2030-10-02')).toBe(true) // no closed days in it
  })
  it('60% of the class days gives a report, one day less does not', () => {
    expect([enoughDays(27, 45), enoughDays(26, 45), enoughDays(27, 44), enoughDays(26, 44)]).toEqual([true, false, true, false])
    expect(reportShare({}, q2, cal)).toMatchObject({ enough: true, joined: '', left: '' })
    expect(reportShare({ start_date: addDays(q2.end, 5) }, q2, cal)).toMatchObject({ days: 0, enough: false })
    expect(reportShare({ end_date: addDays(q2.start, 3) }, q2, cal)).toMatchObject({ enough: false, left: addDays(q2.start, 3) })
  })
  it('only Enrolled students with an end date by the quarter’s end are finishing', () => {
    const s = (id, status, end_date) => ({ id, full_name: id, status, end_date })
    const list = [s('late', 'active', q2.end), s('gone', 'active', q1.end), s('pending', 'pending', q2.end), s('none', 'active', ''), s('after', 'active', addDays(q2.end, 1))]
    expect(finishingThisQuarter(list, cal, q2.start).students.map((x) => x.id)).toEqual(['gone', 'late'])
  })
  it('an invoice leaves out only a student whose every quarter begins after the end date', () => {
    expect(endOnInvoice({ end_date: q1.end }, [q1, q2])).toMatchObject({ out: false, first: { id: q2.id } })
    expect(endOnInvoice({ end_date: q1.end }, [q2]).out).toBe(true)
    expect(endOnInvoice({ end_date: q2.start }, [q2])).toBeNull()
  })
  it('the register expects a student from the start date to the end date, both counted', () => {
    const s = { status: 'active', start_date: '2027-01-05', end_date: '2027-02-26' }
    expect(['2027-01-04', '2027-01-05', '2027-02-26', '2027-02-27'].map((d) => notExpected(s, d))).toEqual([true, false, false, true])
    expect(notExpected({ status: 'active' }, '2027-01-04')).toBe(false)
    expect(notExpected({ status: 'pending', start_date: '2027-01-05' }, '2027-01-04')).toBe(false) // on the register for a trial day
  })
  it('the last day itself is still expected', () => {
    expect([afterEnd({ end_date: '2026-11-20' }, '2026-11-20'), afterEnd({ end_date: '2026-11-20' }, '2026-11-21')]).toEqual([false, true])
    expect(startsLater({ status: 'active', start_date: '2026-11-21' }, '2026-11-20')).toBe(true)
    expect(startsLater({ status: 'pending', start_date: '2026-11-21' }, '2026-11-20')).toBe(false)
    expect([ageOf(''), ageOf(null), ageOf('nonsense')]).toEqual([null, null, null])
  })
})

describe('the class for a birthday', () => {
  it('turns on 1 September', () => {
    expect(yearGroupForBirthday('2020-09-01', '2026-2027')).toBe('Year 1')
    expect(yearGroupForBirthday('2021-08-31', '2026-2027')).toBe('Year 1')
    expect(yearGroupForBirthday('2020-08-31', '2026-2027')).toBe('Year 2')
    expect(yearGroupForBirthday('2023-01-10', '2026-2027')).toBe('Nursery')
    expect(yearGroupForBirthday('2010-01-10', '2026-2027')).toBe('Upper Secondary')
    expect(yearGroupForBirthday('', '2026-2027')).toBeNull()
  })
  it('moves to the nearest class with enrolled students, up on a tie', () => {
    const running = [{ id: 'x', level: 'Year 5', status: 'active' }, { id: 'y', level: 'Year 7', status: 'active' }, { id: 'z', level: 'Year 6', status: 'pending' }]
    expect(suggestClass({ id: 'n', dob: '2015-10-01' }, running, '2026-2027')).toEqual({ level: 'Year 7', yearGroup: 'Year 6', combined: true })
  })
})

describe('the supply check', () => {
  const teachers = [{ name: 'Ann', title: 'Ms.', email: 'ann@example.com', subjects: ['english:Year 3'], homeroom_groups: [] }, { name: 'Ben', email: 'ben@example.com', subjects: ['math:Year 5'], homeroom_groups: ['*'] }, { name: 'Cal', email: 'no-login:cal', subjects: ['movement:Year 3'] }, { name: 'Dan', email: 'dan@example.com', homeroom_groups: ['Year 3'], active: false }]
  it('goes to the year group’s teachers with a login, and Hien', () => {
    expect(supplyRecipients({ level: 'Year 3' }, teachers).to).toEqual(['ann@example.com', HIEN])
  })
  it('is due on the first day, or today when that has passed', () => {
    expect(supplyTodo({ full_name: 'Test Eve', level: 'Year 3', start_date: '2999-01-05' }).due_date).toBe('2999-01-05')
    expect(supplyTodo({ full_name: 'Test Eve', level: 'Year 3', start_date: '2020-01-05' }).due_date > '2026-01-01').toBe(true)
    expect(callName({ nickname: ' ', full_name: 'Nguyễn Minh Anh' })).toBe('Minh Anh')
  })
})
