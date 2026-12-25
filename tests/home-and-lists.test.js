// What Home and the invoice lists say on days and invoices that are out of the ordinary. Made-up data.
import { describe, expect, it } from 'vitest'
import { DEFAULT_CALENDAR } from '../src/lib/fees.js'
import { isClassDay, nextClassDay } from '../src/lib/studentDates.js'
import { owed, periodText } from '../src/lib/invoiceStatus.js'

describe('the next class day', () => {
  it('skips weekends and the days PRA is closed', () => {
    expect(nextClassDay(DEFAULT_CALENDAR, '2026-12-25')).toBe('2027-01-05') // the winter break
    expect(nextClassDay(DEFAULT_CALENDAR, '2026-11-20')).toBe('2026-11-23') // a Friday
    expect(nextClassDay(DEFAULT_CALENDAR, '2026-11-23')).toBe('2026-11-25') // Tuesday 24 November is closed
    expect(nextClassDay(DEFAULT_CALENDAR, '2027-06-05')).toBe('') // after the last class day
    expect(isClassDay(DEFAULT_CALENDAR, nextClassDay(DEFAULT_CALENDAR, '2027-02-03'))).toBe(true)
  })
})

describe('an overdue invoice', () => {
  const inv = (more) => ({ status: 'sent', total: 100, paid: 0, due_date: '2026-12-20', ...more })
  it('is sent, not paid in full, and past its due date', () => {
    const late = (more) => owed(inv(more), '2026-12-21').late
    expect([late({}), late({ status: 'partial', paid: 40 }), late({ due_date: '2026-12-21' }), late({ status: 'draft' }), late({ status: 'void' }), late({ status: 'paid', paid: 100 }), late({ due_date: null })])
      .toEqual([true, true, false, false, false, false, false])
    expect(owed(inv({ status: 'partial', paid: 40 }), '2026-12-21').bal).toBe(60)
  })
})

describe('an invoice\'s period in a list', () => {
  it('is its name', () => {
    expect(periodText({ period_label: 'Quarter 3', inputs: { customFrom: '2027-01-05', customTo: '2027-01-22' } })).toBe('Quarter 3')
    expect(periodText({})).toBe('')
  })
  it('is its dates when nobody named it', () => {
    const inputs = { customFrom: '2027-01-05', customTo: '2027-01-22' }
    expect(periodText({ period_label: 'the period', inputs })).toMatch(/^5 Jan.* – 22 Jan/)
    expect(periodText({ period_label: 'kỳ', inputs }, 'vi')).toMatch(/^5\/1.* – 22\/1/)
    expect(periodText({ period_label: 'the period', inputs: { customRangeEn: '5 to 22 January' } })).toBe('5 to 22 January')
    expect(periodText({ period_label: 'the period', inputs: {} })).toBe('the period')
  })
})
