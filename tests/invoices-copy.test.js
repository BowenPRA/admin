// Duplicate on an invoice: what a copy leaves behind, what it keeps, and Put back. Made-up students only.
import { describe, it, expect } from 'vitest'
import { DEFAULT_FEES as FEES, DEFAULT_CALENDAR as CAL } from '../src/lib/fees.js'
import { CASH_NOTE, billedDays, buildDocument, defaultStudentOptions, docTotals } from '../src/lib/pricing.js'
import { withDates } from '../src/lib/invoiceDates.js'
import { agreedTerms, copyInputs, periodKey, putBack } from '../src/lib/invoiceCopy.js'

const kid = (id, over = {}, opts = {}) => {
  const student = { id, full_name: `Test ${id}`, nickname: id, level: 'Year 3', program: 'regular', q4_full: true, is_new: false, ...over }
  return { student, opts: { ...defaultStudentOptions(student, FEES, CAL, { periodId: 'q2', plan: 'quarterly' }), ...opts } }
}
const choices = (over = {}) => ({
  lang: 'en', periodId: 'q2', plan: 'quarterly', billQuarters: ['q2'], splits: [], billSplit: 0, siblingDiscount: true, siblingStudentId: '',
  dueDate: '2026-11-30', students: [kid('Ann')], deductions: [], extraNotes: [''], cashOnly: false, flags: { forceMajeure: true }, ...over,
})
const invoice = (inputs) => ({ number: 'PRA-2627-0031', lang: 'en', inputs, doc: buildDocument(inputs, FEES, CAL) })
const copy = (inputs, inv = invoice(inputs)) => copyInputs(inv, inputs, FEES, CAL)
const kinds = (c) => c.cleared.map((x) => x.kind)
const total = (inputs) => docTotals(buildDocument(inputs, FEES, CAL)).total
const optsOf = (inputs, i = 0) => inputs.students[i].opts

describe('a copy of an invoice', () => {
  it('leaves an ordinary invoice as it was, with the due date worked out again', () => {
    const from = choices({ students: [kid('Ann', {}, { transport: true }), kid('Ben')] })
    const { inputs, cleared } = copy(from)
    expect(cleared).toEqual([])
    expect(inputs.dueDate).toBe('')
    expect(total(inputs)).toBe(total(from))
  })
  it('leaves the deductions and notes behind as they are on the invoice now, not as it was built', () => {
    const inv = invoice(choices({ cashOnly: true, deductions: [{ label: 'Old deposit', amount: 1_000_000 }], extraNotes: ['First note'] }))
    // Changed on the invoice page since.
    inv.doc.deductions = [{ id: 'd1', label: 'Paid on October 15', amount: 4_800_000 }]
    inv.doc.notes = [CASH_NOTE.en, 'First note', 'Second note']
    const { inputs, cleared } = copy(inv.inputs, inv)
    expect(cleared.map((x) => x.label || x.text)).toEqual(['Paid on October 15', 'First note', 'Second note'])
    expect(inputs).toMatchObject({ deductions: [], extraNotes: [''], cashOnly: true })
    expect(buildDocument(inputs, FEES, CAL).notes).toEqual([CASH_NOTE.en])
  })
  it('does not ask for the admission fee or a trial day again', () => {
    const from = choices({ students: [kid('Ann', { is_new: true }, { newStudentFee: true, trialDays: 2 })] })
    const { inputs, cleared } = copy(from)
    expect(cleared).toMatchObject([{ kind: 'admission', name: 'Ann', amount: 10_000_000 }, { kind: 'trial', days: 2, amount: 3_200_000 }])
    expect(total(from) - total(inputs)).toBe(13_200_000)
  })
  it('keeps the days of a trial day invoice, which is made of them', () => {
    const { inputs, cleared } = copy(choices({ plan: 'trial', periodId: 'custom', students: [kid('Ann', {}, { trialDays: 2, meals: false })] }))
    expect(cleared).toEqual([])
    expect(optsOf(inputs).trialDays).toBe(2)
  })
  it('charges full quarters again after a first day in the middle of one, meals too', () => {
    const ann = kid('Ann')
    ann.opts = withDates(ann.opts, { startOn: '2026-11-18' }, CAL)
    ann.opts.mealDays = billedDays(['q2'], ann.opts, CAL)
    const { inputs, cleared } = copy(choices({ students: [ann] }))
    expect(cleared).toMatchObject([{ kind: 'dates', startOn: '2026-11-18', endOn: '', quarters: [{ qid: 'q2', days: 23, full: 45 }] }])
    expect(optsOf(inputs)).toMatchObject({ startOn: '', endOn: '', prorate: {}, attend: {}, mealDays: 45 })
    expect(total(inputs)).toBe(total(choices()))
  })
  it('goes back to the period’s own meal days and transport months, and says so only when they are billed', () => {
    const typed = { mealDays: 30, transportMonths: 1 }
    const { inputs, cleared } = copy(choices({ students: [kid('Ann', {}, { ...typed, transport: true }), kid('Ben', {}, { ...typed, meals: false, transport: false })] }))
    expect(cleared).toMatchObject([{ kind: 'mealDays', name: 'Ann', from: 30, to: 45 }, { kind: 'months', name: 'Ann', from: 1, to: 3 }])
    expect(inputs.students.map((e) => [e.opts.mealDays, e.opts.transportMonths])).toEqual([[45, 3], [45, 3]])
  })
  it('keeps what was agreed with the family, and names it', () => {
    const from = choices({ cashOnly: true, siblingStudentId: 'Ben', students: [kid('Ann', {}, { tuitionOverride: 150_000_000, mealRate: 50_000 }), kid('Ben', {}, { extraDiscountPct: 10 })] })
    const { inputs, cleared } = copy(from)
    expect(cleared).toEqual([])
    expect(total(inputs)).toBe(total(from))
    expect(agreedTerms(inputs)).toEqual([{ kind: 'price', name: 'Ann', amount: 150_000_000 }, { kind: 'discount', name: 'Ben', pct: 10 }, { kind: 'cash' }])
    expect(agreedTerms(choices())).toEqual([])
  })
  it('leaves a custom period’s days alone when it has no dates', () => {
    const { inputs, cleared } = copy(choices({ plan: 'weekly', periodId: 'custom', students: [kid('Ann', {}, { mealDays: 12, weeks: 3, transportMonths: 1, transport: true })] }))
    expect(cleared).toEqual([])
    expect(optsOf(inputs)).toMatchObject({ mealDays: 12, weeks: 3, transportMonths: 1 })
  })
  it('does not change the invoice it was copied from', () => {
    const from = choices({ deductions: [{ label: 'Deposit', amount: 1 }], students: [{ ...kid('Ann', {}, { newStudentFee: true, prorate: { q2: 20 } }), byHand: true }] })
    const before = structuredClone(from)
    const { inputs } = copy(from)
    expect(from).toEqual(before)
    expect(inputs.students[0]).not.toHaveProperty('byHand')
  })
})

describe('Put back', () => {
  it('everything put back gives the same total as the old invoice', () => {
    const ann = kid('Ann', { is_new: true }, { newStudentFee: true, trialDays: 1, transport: true, transportMonths: 2 })
    ann.opts = withDates(ann.opts, { startOn: '2026-11-18' }, CAL)
    ann.opts.mealDays = billedDays(['q2'], ann.opts, CAL)
    const from = choices({ students: [ann, kid('Ben', {}, { mealDays: 40 })], deductions: [{ label: 'Deposit', amount: 2_000_000 }], extraNotes: ['A note'] })
    const c = copy(from)
    expect(kinds(c)).toEqual(['deduction', 'note', 'admission', 'trial', 'dates', 'months', 'mealDays'])
    const all = c.cleared.reduce((s, x) => putBack(s, x, CAL), c.inputs)
    expect(total(all)).toBe(total(from))
    expect(all.extraNotes).toEqual(['A note'])
  })
  it('dates put back after the quarter was changed count the meals of the quarter billed now', () => {
    const ann = kid('Ann')
    ann.opts = withDates(ann.opts, { startOn: '2026-11-18' }, CAL)
    const c = copy(choices({ students: [ann] }))
    const next = { ...c.inputs, periodId: 'q3', billQuarters: ['q3'] }
    expect(optsOf(putBack(next, c.cleared.find((x) => x.kind === 'dates'), CAL))).toMatchObject({ startOn: '2026-11-18', mealDays: billedDays(['q3'], {}, CAL) })
  })
  it('a student taken off the copy since is left alone', () => {
    const c = copy(choices({ students: [kid('Ann', {}, { newStudentFee: true })] }))
    const without = { ...c.inputs, students: [kid('Ben')] }
    expect(putBack(without, c.cleared[0], CAL)).toEqual(without)
  })
})

it('knows when the copy is still for the old period', () => {
  const a = choices()
  expect(periodKey({ ...a, extraNotes: ['x'] })).toBe(periodKey(a))
  expect(periodKey({ ...a, periodId: 'q3', billQuarters: ['q3'] })).not.toBe(periodKey(a))
  const s = choices({ plan: 'split', periodId: 'sem1' })
  expect(periodKey({ ...s, billSplit: 1 })).not.toBe(periodKey(s))
})
