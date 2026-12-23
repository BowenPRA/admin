// What is paid, the status it gives, the fees summary, and saving an invoice someone else has changed.
import { describe, it, expect } from 'vitest'
import { db } from '../src/lib/db.js'
import { contentKey, paidTotal, statusFields, statusWithPayments } from '../src/lib/invoiceStatus.js'
import { logDraft } from '../src/lib/invoiceDraft.js'
import { feeMonths, feesSummary } from '../src/lib/feesSummary.js'
import { DEFAULT_CALENDAR as CAL } from '../src/lib/fees.js'

const M = 1_000_000

describe('status from the payments', () => {
  it('partly paid, paid, overpaid', () => {
    expect(statusWithPayments('sent', 1, 60 * M)).toBe('partial')
    expect(statusWithPayments('partial', 60 * M, 60 * M)).toBe('paid')
    expect(statusWithPayments('sent', 61 * M, 60 * M)).toBe('paid')
  })
  it('a paid invoice rebuilt to a higher total is partly paid again', () => {
    expect(statusWithPayments('paid', 60 * M, 66 * M)).toBe('partial')
  })
  it('with nothing paid the status picked by hand stays, and void always does', () => {
    for (const s of ['draft', 'sent', 'paid']) expect(statusWithPayments(s, 0, 60 * M)).toBe(s)
    expect(statusWithPayments('void', 60 * M, 60 * M)).toBe('void')
  })
  it('adds amounts that come back from the database as text', () => {
    expect(paidTotal([{ amount: '1000' }, { amount: 500 }, {}])).toBe(1500)
    expect(paidTotal(undefined)).toBe(0)
  })
  it('back to draft clears when it was sent', () => {
    expect(statusFields({ sent_at: 'x' }, 'draft')).toEqual({ status: 'draft', sent_at: null, sent_to: null })
    expect(statusFields({ sent_at: 'x' }, 'sent')).toEqual({ status: 'sent' })
  })
})

describe('an invoice changed somewhere else', () => {
  const make = () => db.invoices.save({ number: 'PRA-2627-0001', status: 'draft', total: 60 * M, paid: 0, lang: 'en', doc: { notes: [] }, inputs: { plan: 'quarterly' } })
  it('is noticed when its tables or dates changed, not for a status, a payment or a draft', async () => {
    const mine = await make()
    const key = contentKey(mine)
    await db.invoices.patch(mine.id, { status: 'sent', sent_at: 'x', paid: 1, send_log: [{}] })
    expect(contentKey(await db.invoices.get(mine.id))).toBe(key)
    await db.invoices.patch(mine.id, { doc: { notes: ['Bus from January'] } })
    expect(contentKey(await db.invoices.get(mine.id))).not.toBe(key)
  })
  it('keeps a Gmail draft noted from another page', async () => {
    const stale = await make()
    await logDraft(stale, { to: 'a@example.com', id: 'd1' })
    const saved = await logDraft(stale, { to: 'b@example.com', id: 'd2' })
    expect(saved.send_log.map((e) => e.draft_id)).toEqual(['d1', 'd2'])
  })
})

describe('invoice and receipt numbers', () => {
  it('one more than the highest of the year, whatever the order', async () => {
    expect(await db.nextNumber('invoice', '2026-2027')).toBe('PRA-2627-0001')
    await db.invoices.save({ number: 'PRA-2627-0012' })
    await db.invoices.save({ number: 'PRA-2627-0003' })
    await db.invoices.save({ number: 'PRA-2526-0099' })
    expect(await db.nextNumber('invoice', '2026-2027')).toBe('PRA-2627-0013')
    expect(await db.nextNumber('receipt', '2026-2027')).toBe('PT-2627-0001')
  })
})

describe('fees summary', () => {
  const inv = (id, over = {}) => ({ id, number: id, status: 'sent', school_year: '2026-2027', issue_date: '2026-10-31', due_date: '2026-11-07', total: 10 * M, paid: 0, family_name: 'Test family', ...over })
  const sum = (invoices, payments, over = {}) => feesSummary({ invoices, payments, period: '2026-10', schoolYear: '2026-2027', months: ['2026-10', '2026-11'], today: '2026-12-22', ...over })

  it('the last day of a month belongs to it, for an invoice and for a payment', () => {
    const invoices = [inv('A'), inv('B', { issue_date: '2026-11-01' })]
    const payments = [{ invoice_id: 'A', amount: 4 * M, paid_on: '2026-10-31' }, { invoice_id: 'A', amount: 1 * M, paid_on: '2026-11-01' }]
    const oct = sum(invoices, payments)
    expect(oct).toMatchObject({ asOf: '2026-10-31', receivedTotal: 4 * M, issuedTotal: 10 * M, owedTotal: 6 * M, overdueTotal: 0 })
    const nov = sum(invoices, payments, { period: '2026-11' })
    expect(nov).toMatchObject({ asOf: '2026-11-30', receivedTotal: 1 * M, issuedTotal: 10 * M, owedTotal: 15 * M, overdueTotal: 15 * M })
    expect(nov.owed[0].late).toBe(23)
    expect(nov.monthly.map((m) => [m.invoiced, m.received])).toEqual([[10 * M, 4 * M], [10 * M, 1 * M]])
  })
  it('drafts and void invoices are owed by nobody', () => {
    expect(sum([inv('A', { status: 'draft' }), inv('B', { status: 'void' })], [{ invoice_id: 'B', amount: M, paid_on: '2026-10-31' }])).toMatchObject({ owedTotal: 0, issuedTotal: 0, receivedTotal: 0 })
  })
  it('a payment saved without a date counts from the day it was recorded', () => {
    const payments = [{ invoice_id: 'A', amount: 10 * M, paid_on: null, created_at: '2026-10-31T18:00:00Z' }] // 1 November in Vietnam
    const invoices = [inv('A', { paid: 10 * M, status: 'paid' })]
    expect(sum(invoices, payments).owedTotal).toBe(10 * M)
    expect(sum(invoices, payments, { period: '2026-11' })).toMatchObject({ receivedTotal: 10 * M, owedTotal: 0 })
    expect(sum(invoices, payments, { period: 'year' })).toMatchObject({ owedTotal: 0, collectedPct: 100 })
    expect(feeMonths({ invoices, payments, calendar: { months: [] }, schoolYear: CAL.schoolYear })).toEqual(['2026-10', '2026-11'])
  })
})
