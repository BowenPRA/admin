// The staff log: the month sheet's codes and totals worked by hand, late arrivals, and two people on one day.
import { afterEach, describe, it, expect, vi } from 'vitest'
import {
  addMonths, cleanPerson, daysText, isoWeekday, jobLabel, lateBy, markExtras, markPatch, monthDates, monthTotals, comesBack, joinRows, peopleToAdd, sortStaff, STATUS_OF, today, wdShort, worksOn,
} from '../src/lib/staffLog.js'
import { db } from '../src/lib/db.js'

const person = { id: 'p1', title: 'Ms.', name: 'Test', usual_in: '07:45:00', usual_out: '16:30:00' }
const DAY = '2026-12-17'

afterEach(() => { vi.useRealTimers() })

describe('dates', () => {
  it('today is the day in Hội An before 7:00 in the morning too', () => {
    vi.useFakeTimers({ now: new Date('2026-12-31T23:30:00Z') })
    expect(today()).toBe('2027-01-01')
  })
  it('months and weekdays', () => {
    expect([addMonths('2026-12', 1), addMonths('2026-01', -1)]).toEqual(['2027-01', '2025-12'])
    expect(monthDates('2027-02')).toHaveLength(28)
    expect(monthDates('2026-12').at(-1)).toBe('2026-12-31')
    expect([isoWeekday('2026-12-20'), wdShort('2026-12-20', 'vi'), isoWeekday(DAY), wdShort(DAY, 'vi')]).toEqual([7, 'CN', 4, 'T5'])
    expect([worksOn({ work_days: [1, 2, 6] }, '2026-12-19'), worksOn({ work_days: [] }, '2026-12-19'), worksOn({}, DAY)]).toEqual([true, false, true])
  })
})

describe('a month by hand', () => {
  it('the codes of the paper sheet', () => {
    expect(['in', 'half', 'leave', 'sick', 'unpaid', 'absent', 'off'].map((k) => STATUS_OF[k].code)).toEqual(['X', 'X/2', 'P', 'Ô', 'KL', 'V', '–'])
  })
  it('December: 17 in, 3 half days, 1 leave, 2 sick, 1 unpaid, 1 absent, 2 days off', () => {
    const marks = (n, status, p = {}) => Array.from({ length: n }, () => ({ status, ...p }))
    const t = monthTotals(person, [
      ...marks(14, 'in', { time_in: '07:40' }), ...marks(2, 'in', { time_in: '08:00' }), ...marks(1, 'in'),
      { status: 'half', time_in: '07:45' }, { status: 'half', time_in: '08:10' }, { status: 'half', time_in: '13:00' },
      ...marks(1, 'leave'), ...marks(2, 'sick'), ...marks(1, 'unpaid'), ...marks(1, 'absent'), ...marks(2, 'off'), { status: 'nonsense' },
    ])
    // 17 + 3 x 0.5 = 18.5 days; late: the two at 8:00 and the half day that started at 8:10.
    expect(t).toMatchObject({ worked: 18.5, late: 3, leave: 1, sick: 2, unpaid: 1, absent: 1, off: 2, half: 3, marked: 27 })
    expect([daysText(t.worked, 'en'), daysText(t.worked, 'vi'), daysText(18, 'vi')]).toEqual(['18.5', '18,5', '18'])
  })
})

describe('late', () => {
  const late = (status, time_in, p = person) => lateBy(p, { status, time_in })
  it('from the usual start, not on the minute', () => {
    expect([late('in', '07:45'), late('in', '07:46'), late('in', '08:00:00'), late('sick', '10:00'), late('in', null), late('in', '10:00', {})]).toEqual([0, 1, 15, 0, 0, 0])
  })
  it('the second half of the day is not late, the first half can be', () => {
    expect([late('half', '13:00'), late('half', '12:00'), late('half', '08:00'), late('in', '13:00')]).toEqual([0, 0, 15, 315])
    expect(late('half', '09:00', { usual_in: '06:00', usual_out: '11:00' })).toBe(0)
    expect(late('half', '18:30', { usual_in: '18:00', usual_out: '06:00' })).toBe(0)
  })
})

describe('two people on one day', () => {
  it('each keeps what the other put in', async () => {
    await db.staff.days.mark([{ status: 'half', ...markPatch('p1', DAY, { time_in: '7:40' }) }])
    await db.staff.days.mark([markPatch('p1', DAY, { note: ' Back at 13:00 ' })])
    await db.staff.days.mark([markPatch('p1', DAY, { time_out: '16:35:00' })])
    expect(await db.staff.days.between(DAY, DAY)).toMatchObject([{ staff_id: 'p1', on_date: DAY, status: 'half', time_in: '07:40', time_out: '16:35', note: 'Back at 13:00' }])
  })
  it('only what was changed is sent; an emptied box is sent empty', () => {
    expect(markPatch('p1', DAY, { time_in: '' })).toEqual({ staff_id: 'p1', on_date: DAY, time_in: null })
    expect(markPatch('p1', DAY, { status: 'sick' })).toEqual({ staff_id: 'p1', on_date: DAY, status: 'sick' })
  })
})

describe('taking a mark off', () => {
  it('names the times and the note that go with it, and nothing for a bare mark', () => {
    expect(markExtras({ status: 'in', time_in: '07:40:00', time_out: '11:30:00', note: ' Dentist ' })).toBe('in 07:40, out 11:30, "Dentist"')
    expect(markExtras({ status: 'sick', time_in: null, note: 'Fever' }, (en, vi) => vi)).toBe('"Fever"')
    expect([markExtras({ status: 'in', time_in: null, time_out: null, note: ' ' }), markExtras(undefined)]).toEqual(['', ''])
  })
})

describe('people', () => {
  it('a job is the same job in both languages', () => {
    expect([jobLabel('Nhà bếp', 'en'), jobLabel('kitchen', 'vi'), jobLabel('Gardener', 'vi'), jobLabel(null, 'vi')]).toEqual(['Kitchen', 'Nhà bếp', 'Gardener', ''])
    expect(sortStaff([{ name: 'D', job: 'Bảo vệ' }, { name: 'C', job: 'Office' }, { name: 'B', job: 'Giáo viên' }, { name: 'A', job: 'Teacher', active: false }]).map((p) => p.name)).toEqual(['B', 'C', 'D', 'A'])
  })
  it('nobody is offered twice', () => {
    const schedule = { classes: [{ homeroom: 'Ms. An', rows: [] }, { homeroom: 'Ms. Chi', rows: [] }], duties: [] }
    const list = peopleToAdd({ teachers: [{ title: 'Ms.', name: 'An', email: 'an@example.com' }, { name: 'Left', active: false }], schedule, staff: [{ title: '', name: 'Chi' }] })
    expect(list.filter((p) => ['An', 'Chi', 'Left'].includes(p.name))).toEqual([{ id: expect.any(String), title: 'Ms.', name: 'An', email: 'an@example.com', job: 'Teacher', from: 'teachers', work_days: [1, 2, 3, 4, 5] }])
  })
  describe('everyone joins by themselves', () => {
    const lesson = (...t) => ({ s: 'Science', t })
    const schedule = { classes: [{ name: 'A', homeroom: 'Ms. An', rows: [{ time: '8:45–9:35', days: [lesson('Mr. Part'), lesson('Ms. Only'), lesson('Mr. Part'), lesson('Ms. An'), lesson('Ms. An')] }] }], duties: [] }
    const teachers = [{ title: 'Ms.', name: 'An', email: 'an@example.com' }, { title: 'Mr.', name: 'Part', email: 'no-login:part' }]
    const all = peopleToAdd({ teachers, schedule })
    const who = (name) => all.find((p) => p.name === name)
    it('teachers, the head, the office and a name only on the Schedule', () => {
      expect(all.map((p) => p.name)).toEqual(expect.arrayContaining(['An', 'Part', 'Only', 'Seth', 'Hien', 'Yvonne']))
      expect([who('Seth').job, who('Hien').job, who('Hien').title, who('An').job]).toEqual(['Head of Academy', 'Office', 'Ms.', 'Teacher'])
      expect(new Set(all.map((p) => p.id)).size).toBe(all.length)
      expect(all.every((p) => /^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/.test(p.id))).toBe(true)
    })
    it('a part-time teacher with no login works the days they have lessons', () => {
      expect([who('Part').work_days, who('An').work_days]).toEqual([[1, 3], [1, 2, 3, 4, 5]])
      expect(joinRows([who('Part')])[0]).toMatchObject({ id: who('Part').id, name: 'Part', email: null, usual_in: '07:45', work_days: [1, 3], active: true })
    })
    it('the same person has the same id, and a new name on the staff log does not bring them twice', () => {
      expect(peopleToAdd({ teachers, schedule }).map((p) => p.id)).toEqual(all.map((p) => p.id))
      const staff = joinRows(all).map((p) => (p.name === 'Only' ? { ...p, name: 'Only Renamed' } : p))
      expect(peopleToAdd({ teachers, schedule, staff })).toEqual([])
    })
    it('someone The Current would put back is marked as left, not deleted; a cook can be deleted', () => {
      const cook = { id: 'c', name: 'Cook', title: 'Ms.' }
      const staff = [...joinRows(all), cook]
      expect([comesBack(staff.find((p) => p.name === 'An'), { teachers, schedule, staff }), comesBack(cook, { teachers, schedule, staff })]).toEqual([true, false])
      expect(peopleToAdd({ teachers, schedule, staff: staff.map((p) => (p.name === 'An' ? { ...p, active: false } : p)) })).toEqual([])
    })
  })
  it('is saved clean', () => {
    expect(cleanPerson({ title: '', name: ' An ', email: ' An@Example.com', usual_in: '7:45', usual_out: '', work_days: ['5', 1], job: '' })).toEqual({ title: null, name: 'An', email: 'an@example.com', usual_in: '07:45', usual_out: null, work_days: [1, 5], job: null, note: null, active: true })
  })
})
