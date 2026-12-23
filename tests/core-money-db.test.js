import { describe, it, expect } from 'vitest'
import { amountWordsEn, amountWordsVi, fmtDate, isoDate, parseMoney, pct } from '../src/lib/money.js'
import { db } from '../src/lib/db.js'

describe('money', () => {
  it('reads dots and commas as thousands', () => {
    expect([parseMoney('80.000'), parseMoney('80,000'), parseMoney('-1,500,000'), parseMoney('')]).toEqual([80000, 80000, -1500000, 0])
  })
  it('rounds a percentage to the whole dong', () => { expect(pct(1234567, 5)).toBe(61728) })
  it('writes amounts in words', () => {
    expect(amountWordsEn(12345000)).toBe('Twelve million three hundred forty-five thousand Vietnamese dong.')
    expect(amountWordsVi(1005000)).toBe('Một triệu không trăm lẻ năm nghìn đồng chẵn./.')
    expect(amountWordsVi(21015000)).toBe('Hai mươi mốt triệu không trăm mười lăm nghìn đồng chẵn./.')
  })
  it('takes the day in Vietnam, not in London', () => {
    expect(isoDate(new Date('2026-12-21T23:30:00Z'))).toBe('2026-12-22') // 06:30 on the 22nd
    expect([fmtDate('2027-01-05'), fmtDate('2027-01-05', 'vi')]).toEqual(['January 5, 2027', '05/01/2027'])
  })
})

describe('document numbers', () => {
  it('follow the highest number of that year, not the count', async () => {
    expect(await db.nextNumber('invoice', '2026-2027')).toBe('PRA-2627-0001')
    await db.invoices.save({ number: 'PRA-2627-0009' })
    await db.invoices.save({ number: 'PRA-2627-0003' })
    await db.invoices.save({ number: 'PRA-2526-0400' })
    expect(await db.nextNumber('invoice', '2026-2027')).toBe('PRA-2627-0010')
    expect(await db.nextNumber('receipt', '2026-2027')).toBe('PT-2627-0001')
  })
})

describe('students', () => {
  it('keep the old active flag in step with the status', async () => {
    const s = await db.students.save({ full_name: 'Test Student', status: 'pending' })
    expect(s.active).toBe(false)
    expect(await db.students.patch(s.id, { status: 'active' })).toMatchObject({ status: 'active', active: true, full_name: 'Test Student' })
  })
})
