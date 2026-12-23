// First day / last day proration (lib/invoiceDates.js) against the 2026-2027 calendar, and the
// meal days when the plan or the period of an invoice changes. Counted by hand from the calendar.
import { describe, it, expect } from 'vitest'
import { DEFAULT_CALENDAR as CAL } from '../src/lib/fees.js'
import { billedDays } from '../src/lib/pricing.js'
import { billingQuarter, customPeriod, dateShares, mealDaysFor, quartersAfterDates, weekEndOf, weekStartOf, withDates } from '../src/lib/invoiceDates.js'

const share = (opts, id) => dateShares(opts, CAL).find((c) => c.id === id)

describe('tuition in whole weeks, meals in days', () => {
  it('the handbook example: a first day on Wed 18 Nov 2026', () => {
    expect(share({ startOn: '2026-11-18' }, 'q2')).toMatchObject({ days: 23, attended: 21, full: 45, weeks: 5, from: '2026-11-16', to: '2026-12-17', cut: true })
  })
  it('a last day on a Wednesday is charged to that Friday', () => {
    // Quarter 2 from Thu 15 Oct: 2 days, then 3 weeks to Fri 6 Nov.
    expect(share({ endOn: '2026-11-04' }, 'q2')).toMatchObject({ days: 17, attended: 15, to: '2026-11-06' })
  })
  it('a weekend belongs to the week after for a first day and the week before for a last day', () => {
    expect(weekStartOf('2026-11-14')).toBe('2026-11-16')
    expect(weekEndOf('2026-11-15')).toBe('2026-11-13')
  })
  it('a first and a last day in one week charge that week', () => {
    expect(share({ startOn: '2026-11-04', endOn: '2026-11-05' }, 'q2')).toMatchObject({ days: 5, attended: 2, weeks: 1 })
  })
  it('the first and last day of a quarter do not cut it, nor does a date in the break before it', () => {
    for (const startOn of ['2026-10-09', '2026-10-12', '2026-10-15']) expect(share({ startOn }, 'q2')).toMatchObject({ cut: false, days: 45, attended: 45 })
    expect(share({ endOn: '2026-12-17' }, 'q2').cut).toBe(false)
    // The second day: the week is charged in full, one meal less.
    expect(share({ startOn: '2026-10-16' }, 'q2')).toMatchObject({ cut: false, days: 45, attended: 44 })
  })
  it('a quarter the student is not here in at all is away, not prorated to nothing', () => {
    expect(share({ startOn: '2026-11-18' }, 'q1')).toMatchObject({ away: true, cut: false })
    expect(share({ endOn: '2026-11-18' }, 'q3')).toMatchObject({ away: true, cut: false })
  })
  it('dates the wrong way round count nothing', () => {
    expect(dateShares({ startOn: '2026-11-18', endOn: '2026-11-01' }, CAL)).toEqual([])
  })
  it('clearing the dates puts the quarter back to a full one, and leaves one prorated by hand', () => {
    const dated = withDates({ prorate: { q3: 10 } }, { startOn: '2026-11-18' }, CAL)
    expect(dated).toMatchObject({ prorate: { q2: 23, q3: 10 }, attend: { q2: 21 } })
    expect(withDates(dated, { startOn: '' }, CAL)).toMatchObject({ prorate: { q3: 10 }, attend: {} })
  })
})

describe('the quarters billed', () => {
  it('a quarter nobody is here in is unticked; a brother or sister keeps it', () => {
    const late = { opts: { startOn: '2026-11-18' } }, here = { opts: {} }
    expect(quartersAfterDates(['q1'], [late], CAL, late)).toEqual({ quarters: ['q2'], dropped: ['q1'], added: ['q2'] })
    expect(quartersAfterDates(['q1', 'q2'], [late, here], CAL, late).quarters).toEqual(['q1', 'q2'])
  })
  it('in the winter break the next quarter is the one to bill', () => {
    expect(billingQuarter(CAL, '2026-12-17')).toBe('q2')
    expect(billingQuarter(CAL, '2026-12-22')).toBe('q3')
    expect(billingQuarter(CAL, '2027-07-01')).toBe('q4')
  })
})

describe('meal days when the plan or the period changes', () => {
  const opts = { ...withDates({}, { startOn: '2026-11-18' }, CAL), mealDays: 21 }
  it('back to Pay by quarter: a student who joined on 18 November keeps 21 meals, not 45', () => {
    expect(billedDays(['q2'], opts, CAL)).toBe(21)
    expect(mealDaysFor({ plan: 'quarterly', periodId: 'q2', billQuarters: ['q2'] }, { ...opts, mealDays: 180 }, CAL)).toBe(21)
    expect(mealDaysFor({ plan: 'quarterly', periodId: 'sem2', billQuarters: ['q3', 'q4'] }, opts, CAL)).toBe(90)
  })
  it('back to a custom period: its two dates count again, and without them the days stay', () => {
    const weekly = { plan: 'weekly', periodId: 'custom', customFrom: '2027-01-05', customTo: '2027-01-22' }
    expect(customPeriod(weekly, CAL)).toEqual({ days: 14, weeks: 3 })
    expect(mealDaysFor(weekly, { mealDays: 45 }, CAL)).toBe(14)
    expect(mealDaysFor({ ...weekly, customTo: '' }, { mealDays: 45 }, CAL)).toBe(45)
    expect(mealDaysFor({ ...weekly, customTo: '2026-12-01' }, { mealDays: 45 }, CAL)).toBe(45)
  })
  it('any other plan: the period itself', () => {
    expect(mealDaysFor({ plan: 'earlyBird', periodId: 'year' }, opts, CAL)).toBe(180)
    expect(mealDaysFor({ plan: 'split', periodId: 'sem1' }, opts, CAL)).toBe(90)
  })
})
