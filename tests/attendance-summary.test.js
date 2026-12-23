import { describe, it, expect } from 'vitest'
import { summarizeAttendance, summaryGroups, attendancePeriods, rateOf } from '../src/lib/attendanceSummary.js'

// A small calendar: Quarter 1 is Thu 1 Oct to Wed 14 Oct 2026, then a break, then Quarter 2.
const calendar = {
  schoolYear: '2026-2027', firstDay: '2026-10-01', lastDay: '2026-11-30',
  months: [{ key: '2026-10', en: 'October', vi: 'Tháng 10', days: 18 }, { key: '2026-11', en: 'November', vi: 'Tháng 11', days: 21 }],
  quarters: [{ id: 'q1', en: 'Quarter 1', vi: 'Quý 1', start: '2026-10-01', end: '2026-10-14', days: 10 }, { id: 'q2', en: 'Quarter 2', vi: 'Quý 2', start: '2026-10-21', end: '2026-11-30', days: 29 }],
}
const october = attendancePeriods(calendar, 'en').find((p) => p.key === '2026-10')
const an = { id: 'an', full_name: 'An Nguyen', level: 'Year 3', status: 'active' }
const bo = { id: 'bo', full_name: 'Bo Tran', level: 'Year 3', status: 'active' }
const cy = { id: 'cy', full_name: 'Cy Test', level: 'Year 7', status: 'active' }
const mark = (student_id, date, status = 'present', note) => ({ student_id, date, status, note })
const sum = (rows, students, more = {}) => summarizeAttendance({ rows, students, groups: ['Year 3', 'Year 7'], period: october, calendar, today: '2026-11-15', ...more })
const rowOf = (s, id) => s.students && s.groups.flatMap((g) => g.students).find((x) => x.s.id === id)

describe('the summary, worked by hand', () => {
  it('counts present and late as attended, absent and traveling as absences', () => {
    // An: 1 Oct present, 2 Oct late, 5 Oct absent, 6 Oct traveling = 4 days, 2 attended, 50%.
    const s = sum(
      [mark('an', '2026-10-01'), mark('an', '2026-10-02', 'late'), mark('an', '2026-10-05', 'absent'), mark('bo', '2026-10-06')],
      [an, bo], { trips: [{ student_id: 'an', from_date: '2026-10-06', to_date: '2026-10-06' }] },
    )
    const x = rowOf(s, 'an')
    expect([x.present, x.late, x.absent, x.travel, x.absences, x.marked, x.rate]).toEqual([1, 1, 1, 1, 2, 4, 50])
    // Bo was marked once; the other three class days are missing marks, not absences.
    expect([rowOf(s, 'bo').marked, rowOf(s, 'bo').rate, rowOf(s, 'bo').unmarked]).toEqual([1, 100, 3])
    // The group: 3 attended out of 5 marks.
    expect([s.groups[0].rate, s.rate, s.unmarked]).toEqual([60, 60, 3])
  })

  it('reads an old excused mark as absent', () => {
    expect(rowOf(sum([mark('an', '2026-10-01', 'excused')], [an]), 'an').absent).toBe(1)
  })

  it('leaves out weekdays nobody was marked on, and the break between quarters', () => {
    const s = sum([mark('an', '2026-10-01')], [an])
    expect(s.classDays).toEqual(['2026-10-01'])
    expect(s.days.some((d) => d.date === '2026-10-15')).toBe(false) // in the break
    expect(s.days.find((d) => d.date === '2026-10-02').state).toBe('none')
  })

  it('today with no mark yet is still to come, not a missed register', () => {
    const s = sum([mark('an', '2026-10-01')], [an], { today: '2026-10-02' })
    expect(s.days.find((d) => d.date === '2026-10-02').state).toBe('future')
  })

  it('a trip day marked Present stands; one marked Absent reads as traveling', () => {
    const trips = [{ student_id: 'an', from_date: '2026-10-01', to_date: '2026-10-02' }]
    const x = rowOf(sum([mark('an', '2026-10-01'), mark('an', '2026-10-02', 'absent')], [an], { trips }), 'an')
    expect([x.present, x.absent, x.travel]).toEqual([1, 0, 1])
  })

  it('rates round to whole percent and are blank with no marks', () => {
    expect([rateOf(2, 3), rateOf(0, 4), rateOf(0, 0)]).toEqual([67, 0, null])
  })
})

describe('students who start or leave in the month', () => {
  const rows = ['2026-10-01', '2026-10-02', '2026-10-05', '2026-10-06'].map((d) => mark('cy', d))

  it('days before the start date and after the end date are not missing marks', () => {
    const s = sum([...rows, mark('an', '2026-10-05')], [{ ...an, start_date: '2026-10-05', end_date: '2026-10-05' }, cy])
    const x = rowOf(s, 'an')
    expect([x.marked, x.unmarked, x.rate]).toEqual([1, 0, 100])
    expect(x.expected('2026-10-02')).toBe(false)
  })

  it('a mark made outside the dates still counts', () => {
    const x = rowOf(sum([...rows, mark('an', '2026-10-01', 'absent')], [{ ...an, start_date: '2026-10-05' }, cy]), 'an')
    expect([x.absent, x.marked, x.unmarked]).toEqual([1, 1, 2])
  })

  it('a trip does not make absences after the end date, nor before the start date', () => {
    const trips = [{ student_id: 'an', from_date: '2026-10-01', to_date: '2026-10-06' }]
    const leaver = rowOf(sum(rows, [{ ...an, end_date: '2026-10-02' }, cy], { trips }), 'an')
    expect([leaver.travel, leaver.unmarked]).toEqual([2, 0])
    // Starts on Mon 5 Oct and arrives on Wed 7 Oct: away on 5 and 6 Oct, not enrolled on 1 and 2 Oct.
    const joiner = rowOf(sum(rows, [{ ...an, start_date: '2026-10-05' }, cy], { trips }), 'an')
    expect([joiner.travel, joiner.unmarked]).toEqual([2, 0])
  })

  it('a student who has left still shows, up to their last mark', () => {
    const x = rowOf(sum([...rows, mark('an', '2026-10-02')], [{ ...an, status: 'inactive' }, cy]), 'an')
    expect([x.marked, x.unmarked]).toEqual([1, 1]) // 1 Oct is missing; 5 and 6 Oct are after the last mark
  })
})

describe('which registers were not taken', () => {
  const rows = [mark('an', '2026-10-01'), mark('bo', '2026-10-01'), mark('cy', '2026-10-01'), mark('cy', '2026-10-02')]

  it('names the class days a year group has no mark on', () => {
    expect(sum(rows, [an, bo, cy]).groups[0].notTaken).toEqual(['2026-10-02'])
  })

  it('still names the day when one of the class is away on a trip', () => {
    const trips = [{ student_id: 'an', from_date: '2026-10-02', to_date: '2026-10-02' }]
    expect(sum(rows, [an, bo, cy], { trips }).groups[0].notTaken).toEqual(['2026-10-02'])
  })

  it('does not when the whole class is away on a trip', () => {
    const trips = ['an', 'bo'].map((student_id) => ({ student_id, from_date: '2026-10-02', to_date: '2026-10-02' }))
    expect(sum(rows, [an, bo, cy], { trips }).groups[0].notTaken).toEqual([])
  })
})

describe('the year groups a summary covers', () => {
  it('keeps a year group whose students have all left since', () => {
    const students = [an, { ...cy, status: 'inactive' }, { id: 'old', full_name: 'Test Student', level: 'Year 1', status: 'inactive' }]
    const rows = [mark('an', '2026-10-01'), mark('cy', '2026-10-01', 'absent')]
    expect(summaryGroups(students, rows)).toEqual(['Year 3', 'Year 7'])
    expect(summarizeAttendance({ rows, students, groups: summaryGroups(students, rows), period: october, calendar, today: '2026-11-15' }).absences).toBe(1)
  })
  it('is the enrolled year groups while the marks load, in order', () => {
    expect(summaryGroups([cy, an, { ...bo, level: '' }], null)).toEqual(['Year 3', 'Year 7'])
  })
})

describe('the periods', () => {
  it('a month runs to its last day, February included', () => {
    const p = attendancePeriods({ ...calendar, months: [{ key: '2027-02', en: 'February', vi: 'Tháng 2', days: 9 }] }, 'vi')
    expect([p[0].from, p[0].to, p[0].label]).toEqual(['2027-02-01', '2027-02-28', 'Tháng 2/2027'])
  })
  it('a quarter that ends mid month only counts its own days', () => {
    const q1 = attendancePeriods(calendar, 'en').find((p) => p.key === 'q1')
    const s = summarizeAttendance({ rows: [mark('an', '2026-10-14'), mark('an', '2026-10-21')], students: [an], groups: ['Year 3'], period: q1, calendar, today: '2026-11-15' })
    expect([rowOf(s, 'an').marked, rowOf(s, 'an').months['2026-10'].marked]).toEqual([1, 1])
  })
})
