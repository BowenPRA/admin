import { describe, it, expect } from 'vitest'
import { layout, bodyHeight, RUN, listBlock } from '../src/components/print/Sheets.jsx'
import { dateList, dayKey, monthRange, shortDate, fullDate, many, weekday } from '../src/lib/printFormat.js'
import { tripOn, statusOn, tripsOf, travelingOn, tripProblem, tripLine } from '../src/lib/travel.js'

// Rows of mixed heights in lists of every length, with fixed blocks between them.
const list = (n, more = {}) => ({ type: 'list', rows: Array.from({ length: n }, (_, i) => ({ id: `${more.id || 'a'}${i}` })), min: 3, row: 6, head: () => 10, tail: () => 6, ...more })

describe('sheets of paper', () => {
  for (const orientation of ['landscape', 'portrait']) {
    it(`${orientation}: every row prints once, in order, and no sheet is overfull`, () => {
      for (let n = 1; n < 90; n++) {
        const blocks = [{ type: 'masthead', h: 31 }, list(n), { type: 'fixed', h: 40 }, list(7, { id: 'b', keep: true, row: (r) => (r.id.endsWith('3') ? 30 : 14) })]
        const sheets = layout(blocks, orientation)
        const seen = sheets.flat().filter((b) => b.rows).flatMap((b) => b.rows.map((r) => r.id))
        expect(seen).toEqual(blocks.filter((b) => b.rows).flatMap((b) => b.rows.map((r) => r.id)))
        sheets.forEach((s, i) => expect(s.reduce((h, b) => h + b.h, 0)).toBeLessThanOrEqual(bodyHeight(orientation) - (i ? RUN : 0) + 1e-6))
      }
    })
  }
  it('a class starts on its own sheet when asked, and only its last part carries the foot', () => {
    const sheets = layout([list(3), list(60, { id: 'b', newSheet: 'always' })], 'portrait')
    expect(sheets[0].length).toBe(1)
    expect(sheets.flat().filter((b) => b.rows[0].id.startsWith('b')).map((b) => [b.first, b.last])).toEqual([[true, false], [false, true]])
  })
  it('an empty list is a title with a line under it', () => {
    expect(listBlock({ type: 'x', rows: [], title: 'T', cols: [] }).rows).toBe(null)
  })
})

describe('dates on paper', () => {
  it('reads a timestamp in local time and a date as it is', () => {
    expect(dayKey('2026-10-31T23:30:00Z')).toBe('2026-11-01') // 06:30 on 1 November in Hội An
    expect(dayKey('2026-10-31')).toBe('2026-10-31')
    expect(monthRange('2027-02')).toEqual({ from: '2027-02-01', to: '2027-02-28' })
  })
  it('lists days by month in each language', () => {
    expect(dateList(['2026-09-03', '2026-09-04', '2026-10-02'], 'en')).toBe('Sep 3, 4 · Oct 2')
    expect(dateList(['2026-09-03', '2026-09-04', '2026-10-02'], 'vi')).toBe('3, 4/9 · 2/10')
    expect([shortDate('2026-09-03', 'en'), fullDate('2026-09-03', 'vi'), shortDate('', 'en'), weekday('2026-09-03', 'vi')]).toEqual(['3 Sep', '3/9/2026', '', 'T5'])
  })
  it('uses the singular for one', () => {
    const T = (k, v) => `${k}:${v.n}`
    expect([many(T, 'nStudents', 1, 'en'), many(T, 'nStudents', 1200, 'en')]).toEqual(['nStudentsOne:1', 'nStudents:1,200'])
  })
})

describe('trips', () => {
  const trips = [{ student_id: 'an', from_date: '2026-10-15', to_date: '2026-10-30', place: 'Huế' }, { student_id: 'an', from_date: '2026-10-01', to_date: '2026-10-01' }]
  it('covers its first and last day, and no other', () => {
    expect(['2026-10-14', '2026-10-15', '2026-10-30', '2026-10-31'].map((d) => !!tripOn(trips, 'an', d))).toEqual([false, true, true, false])
    expect(tripOn(trips, 'bo', '2026-10-15')).toBe(null)
    expect(tripsOf(trips, 'an').map((x) => x.from_date)).toEqual(['2026-10-01', '2026-10-15'])
  })
  it('makes no mark and an absent mark A(T); present and late stand', () => {
    expect([null, { status: 'absent' }, { status: 'present' }, { status: 'late' }].map((m) => statusOn(m, trips[0]))).toEqual(['travel', 'travel', 'present', 'late'])
    expect([statusOn(null, null), statusOn({ status: 'absent' }, null)]).toEqual([null, 'absent'])
  })
  it('says who is away, by name, and until when', () => {
    const students = [{ id: 'bo', full_name: 'Bo' }, { id: 'an', full_name: 'An' }]
    expect(travelingOn(trips, students, '2026-10-20').map((x) => x.s.id)).toEqual(['an'])
    expect(tripLine(trips[0])).toBe('Huế · until Fri 30 Oct')
  })
  it('needs both days in order', () => {
    expect([tripProblem({ from_date: '2026-10-02', to_date: '' }), tripProblem({ from_date: '2026-10-02', to_date: '2026-10-01' }), tripProblem({ from_date: '2026-10-02', to_date: '2026-10-02' })]).toEqual(['tripNeedsDates', 'tripEndsEarly', ''])
  })
})
