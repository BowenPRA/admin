// The arithmetic of every payment plan, worked out by hand from the fee schedule in
// handbook chapter 04. Made-up students only.
import { describe, it, expect } from 'vitest'
import { DEFAULT_FEES as FEES, DEFAULT_CALENDAR as CAL, periodInfo } from '../src/lib/fees.js'
import {
  annualTuition, billedDays, buildDocument, defaultStudentOptions, docTotals, keepBilled, orderedStudents, recomputeRow,
  newStudentFeeForPlan, sectionBilled, smartDueDate, studentCost, withStudentChoice,
} from '../src/lib/pricing.js'
import { fmtDate } from '../src/lib/money.js'

const M = 1_000_000
let n = 0
/** A student on the invoice. `roster` = pays the reduced Quarter 4. */
const kid = (level, { roster = true, opts = {}, periodId = 'q1', ...student } = {}) => {
  const s = { id: `s${++n}`, full_name: `Test Student ${n}`, level, program: 'regular', q4_full: false, ...student }
  return { student: s, opts: { ...defaultStudentOptions(s, FEES, CAL, { periodId }), q4Full: !roster, meals: false, ...opts } }
}
const doc = (inputs) => buildDocument({ lang: 'en', periodId: 'q1', plan: 'quarterly', billQuarters: ['q1'], siblingDiscount: true, siblingStudentId: '', deductions: [], extraNotes: [], ...inputs }, FEES, CAL)
const tuition = (d) => d.sections.find((s) => s.kind === 'tuition')
const rowOf = (d, e, item = 'main') => tuition(d).rows.find((r) => r.meta.studentId === e.student.id && r.meta.item === item)
const total = (d) => docTotals(d).total

describe('full year', () => {
  it('Early Bird and Standard take the table price', () => {
    for (const [level, early, standard] of [['Nursery', 100.5, 109], ['Kindergarten', 132, 142], ['Year 3', 168, 182], ['Year 8', 183, 197]]) {
      expect(total(doc({ plan: 'earlyBird', periodId: 'year', students: [kid(level)] }))).toBe(early * M)
      expect(total(doc({ plan: 'standard', periodId: 'year', students: [kid(level)] }))).toBe(standard * M)
    }
  })
  it('a legacy student keeps 150 million on the Early Bird plan only', () => {
    expect(total(doc({ plan: 'earlyBird', periodId: 'year', students: [kid('Year 3', { legacy: true })] }))).toBe(150 * M)
    expect(total(doc({ plan: 'standard', periodId: 'year', students: [kid('Year 3', { legacy: true })] }))).toBe(182 * M)
  })
  it('two children: 5% off the cheaper one, 168 + 132 × 0.95 = 293.4 million', () => {
    const a = kid('Year 3'), b = kid('Kindergarten')
    const d = doc({ plan: 'earlyBird', periodId: 'year', students: [b, a] })
    expect(tuition(d).billedKeys).toEqual(['disc'])
    expect(rowOf(d, b).cells).toMatchObject({ total: 132 * M, disc: 125.4 * M })
    expect(rowOf(d, a).cells).toMatchObject({ total: 168 * M, disc: 168 * M })
    expect(total(d)).toBe(293.4 * M)
  })
})

describe('pay by quarter', () => {
  it('each quarter, the reduced Quarter 4 for the roster, the full one for newcomers', () => {
    const old = kid('Year 3'), fresh = kid('Year 3', { roster: false })
    expect(rowOf(doc({ students: [old] }), old).cells).toMatchObject({ q1: 56 * M, q2: 56 * M, q3: 56 * M, q4: 28 * M, total: 196 * M })
    expect(rowOf(doc({ students: [fresh] }), fresh).cells).toMatchObject({ q4: 56 * M, total: 224 * M })
    expect(total(doc({ billQuarters: ['q3', 'q4'], periodId: 'sem2', students: [old] }))).toBe(84 * M)
    expect(total(doc({ billQuarters: ['q2', 'q3', 'q4'], periodId: 'q2+q3+q4', students: [fresh] }))).toBe(168 * M)
  })
  it('Year 9 and Upper Secondary: pathway and Acellus in quarters', () => {
    const h = kid('Upper Secondary', { program: 'hybrid' }), i = kid('Year 9', { program: 'independent' })
    expect(total(doc({ students: [h] }))).toBe(37.5 * M + 27.5 * M)
    expect(total(doc({ students: [i] }))).toBe(20 * M + 27.5 * M)
  })
  it('the discount never touches the Acellus fee', () => {
    const h = kid('Upper Secondary', { program: 'hybrid' }), y = kid('Year 8')
    const d = doc({ students: [h, y] })
    expect(rowOf(d, h).cells.q1).toBe(37.5 * M * 0.95)
    expect(rowOf(d, h, 'acellus').cells.q1).toBe(27.5 * M)
    expect(total(d)).toBe(61 * M + 35.625 * M + 27.5 * M)
  })
  it('the handbook example: 23 of 45 days of Kindergarten is 22,489,000, meals 21 × 75,000', () => {
    const k = kid('Kindergarten', { periodId: 'q2', opts: { meals: true, prorate: { q2: 23 }, attend: { q2: 21 } } })
    k.opts.mealDays = billedDays(['q2'], k.opts, CAL)
    const d = doc({ billQuarters: ['q2'], periodId: 'q2', students: [k] })
    expect(rowOf(d, k).cells.q2).toBe(22_489_000)
    expect(rowOf(d, k).cells.curriculum).toContain('(Quarter 2: 23 of 45 days)')
    expect(total(d)).toBe(22_489_000 + 1_575_000)
  })
  it('a typed full-year price is shared over the quarters and adds up exactly', () => {
    const k = kid('Year 3', { opts: { tuitionOverride: 100_000_001 } })
    const c = rowOf(doc({ students: [k] }), k).cells
    expect(c.q1 + c.q2 + c.q3 + c.q4).toBe(100_000_001)
    expect(c.total).toBe(100_000_001)
  })
  it('on a tie the child listed last gets the discount, and the priciest child is listed first', () => {
    const a = kid('Year 3'), b = kid('Year 5'), c = kid('Kindergarten')
    expect(rowOf(doc({ students: [a, b] }), b).meta.discountPct).toBe(5)
    expect(orderedStudents({ plan: 'quarterly', students: [c, a] }, FEES).map((e) => e.student.level)).toEqual(['Year 3', 'Kindergarten'])
  })
  it('the discount can be pointed at a child, and no longer than two children with tuition share an invoice', () => {
    const a = kid('Year 3'), b = kid('Kindergarten')
    expect(rowOf(doc({ students: [a, b], siblingStudentId: a.student.id }), a).meta.discountPct).toBe(5)
    const bus = kid('Year 1', { program: 'none' })
    expect(tuition(doc({ students: [a, bus] })).columns.some((c) => c.key === 'disc')).toBe(false)
  })
})

describe('installments', () => {
  const splits = [{ pct: 60, due: '2026-05-20' }, { pct: 40, due: '2026-10-08' }]
  it('60/40 of the Early Bird price', () => {
    const k = kid('Year 3')
    const d = doc({ plan: 'split', periodId: 'sem1', splits, billSplit: 0, students: [k] })
    expect(rowOf(d, k).cells).toMatchObject({ p1: 100.8 * M, p2: 67.2 * M, total: 168 * M })
    expect(total(d)).toBe(100.8 * M)
    expect(total(doc({ plan: 'split', periodId: 'sem1', splits, billSplit: 1, students: [k] }))).toBe(67.2 * M)
  })
  it('three parts that do not divide evenly still add up to the price', () => {
    const k = kid('Year 3', { opts: { tuitionOverride: 100_000_001 } })
    const c = rowOf(doc({ plan: 'split', splits: [{ pct: 33 }, { pct: 33 }, { pct: 34 }], billSplit: 0, students: [k] }), k).cells
    expect(c.p1 + c.p2 + c.p3).toBe(100_000_001)
  })
  it('with a sibling discount, Full Year Tuition is the price before it and the last column the price after', () => {
    const a = kid('Year 3'), b = kid('Kindergarten')
    const d = doc({ plan: 'split', splits, billSplit: 0, students: [a, b] })
    expect(rowOf(d, b).cells).toMatchObject({ total: 132 * M, disc: 125.4 * M, p1: 75.24 * M, p2: 50.16 * M })
    expect(total(d)).toBe(100.8 * M + 75.24 * M)
  })
})

describe('weekly', () => {
  it('weeks × rate, no Acellus row for an Upper Secondary student', () => {
    const u = kid('Upper Secondary', { opts: { weeks: 6 } })
    const d = doc({ plan: 'weekly', periodId: 'custom', students: [u] })
    expect(tuition(d).rows).toHaveLength(1)
    expect(total(d)).toBe(24 * M)
  })
  it('the sibling discount goes to the child whose weeks cost least, not to the one with the lower yearly price', () => {
    const nursery = kid('Nursery', { program: 'global', opts: { weeks: 4 } }) // 20 million
    const y3 = kid('Year 3', { program: 'global', opts: { weeks: 2 } }) // 9 million
    const d = doc({ plan: 'weekly', periodId: 'custom', students: [nursery, y3] })
    expect(rowOf(d, y3).meta.discountPct).toBe(5)
    expect(rowOf(d, nursery).meta.discountPct).toBe(0)
    expect(total(d)).toBe(20 * M + 8.55 * M)
  })
})

describe('staff child, trial day, no tuition', () => {
  it('staff: 3 months of materials and the development fee, never the admission fee the screen hides', () => {
    const k = kid('Year 2', { is_new: true })
    k.opts.newStudentFee = true // left from another plan: the box is not on the screen for this one
    const d = doc({ plan: 'staff', students: [k] })
    expect(total(d)).toBe(1.5 * M + 10 * M)
    expect(studentCost(k, { plan: 'staff' }, FEES)).toBe(11.5 * M)
  })
  it('a trial day is 1.6 million a day', () => {
    expect(total(doc({ plan: 'trial', periodId: 'custom', students: [kid('Year 2', { opts: { trialDays: 2 } })] }))).toBe(3.2 * M)
  })
  it('no tuition: meals and transport only', () => {
    const k = kid('Year 2', { opts: { meals: true, transport: true } })
    expect(total(doc({ plan: 'none', students: [k] }))).toBe(45 * 80_000 + 3 * 2 * M)
  })
})

describe('admission fee', () => {
  it('starts ticked for a new student, and not for one in the Global Program', () => {
    const opts = (s) => defaultStudentOptions({ level: 'Year 3', ...s }, FEES, CAL, { periodId: 'q1' })
    expect(opts({ is_new: true, program: 'regular' }).newStudentFee).toBe(true)
    expect(opts({ is_new: true, program: 'global' }).newStudentFee).toBe(false)
    expect(opts({ is_new: false, program: 'regular' }).newStudentFee).toBe(false)
  })
  it('starts unticked on a trial day: two days are 2 × 1.6 = 3.2 million, not 13.2; it can still be ticked', () => {
    const s = { id: 'new', full_name: 'Test New', level: 'Year 3', program: 'regular', is_new: true }
    const e = { student: s, opts: { ...defaultStudentOptions(s, FEES, CAL, { periodId: 'custom', plan: 'trial' }), meals: false, trialDays: 2 } }
    const bill = (x) => total(doc({ plan: 'trial', periodId: 'custom', students: [x] }))
    expect(bill(e)).toBe(3.2 * M)
    expect(bill({ ...e, opts: { ...e.opts, newStudentFee: true } })).toBe(13.2 * M)
  })
  it('bills no meals for a child added after Trial day only was chosen: a trial day includes its meal', () => {
    const s = { id: 'new', full_name: 'Test New', level: 'Year 3', program: 'regular', is_new: true, meals: true }
    const opts = (plan) => defaultStudentOptions(s, FEES, CAL, { periodId: 'custom', plan })
    expect([opts('trial').meals, opts('quarterly').meals]).toEqual([false, true])
    // Two days, with their dates picked: 2 × 1.6 = 3.2 million, no 2 × 80,000 for meals.
    expect(total(doc({ plan: 'trial', periodId: 'custom', students: [{ student: s, opts: { ...opts('trial'), trialDays: 2, mealDays: 2 } }] }))).toBe(3.2 * M)
  })
  it('follows the plan in and out of Trial day only', () => {
    const e = (is_new, newStudentFee, program = 'regular') => ({ student: { is_new, program }, opts: { newStudentFee } })
    expect(newStudentFeeForPlan(e(true, true), 'quarterly', 'trial')).toBe(false)
    expect(newStudentFeeForPlan(e(true, false), 'trial', 'quarterly')).toBe(true)
    expect(newStudentFeeForPlan(e(false, false), 'trial', 'quarterly')).toBe(false)
    expect(newStudentFeeForPlan(e(true, false, 'global'), 'trial', 'weekly')).toBe(false)
    expect(newStudentFeeForPlan(e(false, true), 'trial', 'quarterly')).toBe(true) // ticked by hand on the trial
    // Between two other plans, and on the same plan again, the box stays as it is.
    expect(newStudentFeeForPlan(e(true, false), 'quarterly', 'earlyBird')).toBe(false)
    expect(newStudentFeeForPlan(e(true, true), 'trial', 'trial')).toBe(true)
  })
})

describe('discounts', () => {
  it('a free place that also gets the sibling discount by hand is free, not below zero', () => {
    const a = kid('Year 3'), b = kid('Kindergarten', { opts: { extraDiscountPct: 100 } })
    const d = doc({ students: [a, b], siblingStudentId: b.student.id })
    expect(rowOf(d, a).meta.discountPct).toBe(0)
    expect(rowOf(d, b).cells.q1).toBe(0)
    expect(total(d)).toBe(56 * M)
  })
  it('a free place does not take the sibling discount: it goes to the next cheapest', () => {
    // Quarter 1: Year 8 61M, Year 3 56M × 0.95 = 53.2M, Kindergarten free. Before: 61 + 56 = 117M.
    const y8 = kid('Year 8'), y3 = kid('Year 3'), free = kid('Kindergarten', { opts: { extraDiscountPct: 100 } })
    const d = doc({ students: [free, y3, y8] })
    expect([y8, y3, free].map((e) => rowOf(d, e).meta.discountPct)).toEqual([0, 5, 100])
    expect([y8, y3, free].map((e) => rowOf(d, e).cells.q1)).toEqual([61 * M, 53.2 * M, 0])
    expect(total(d)).toBe(114.2 * M)
    // The same with a full-year price of 0 typed for Nursery, and with two children only: 56 × 0.95.
    expect(total(doc({ students: [y3, kid('Nursery', { opts: { tuitionOverride: 0 } })] }))).toBe(53.2 * M)
    // Full year, Early Bird: 168 × 0.95 = 159.6M. Installments of it, 60% now: 95.76M.
    expect(total(doc({ plan: 'earlyBird', periodId: 'year', students: [y3, free] }))).toBe(159.6 * M)
    expect(total(doc({ plan: 'split', splits: [{ pct: 60 }, { pct: 40 }], billSplit: 0, students: [y3, free] }))).toBe(95.76 * M)
    // Weekly, 4 weeks at 4.5M = 18M, the other child at a rate of 0: 18 × 0.95 = 17.1M.
    expect(total(doc({ plan: 'weekly', periodId: 'custom', students: [kid('Year 3', { opts: { weeks: 4 } }), kid('Year 1', { opts: { weeks: 4, weeklyRate: 0 } })] }))).toBe(17.1 * M)
    // Upper Secondary with the pathway free and Acellus billed: 27.5 + 56 × 0.95 = 80.7M.
    expect(total(doc({ students: [y3, kid('Upper Secondary', { program: 'hybrid', opts: { extraDiscountPct: 100 } })] }))).toBe(80.7 * M)
  })
  it('a large discount short of free still takes it, and with every place free nobody does', () => {
    // Kindergarten at 90% off: 44M less 95% is 2.2M. Year 3 pays its 56M in full.
    expect(total(doc({ students: [kid('Year 3'), kid('Kindergarten', { opts: { extraDiscountPct: 90 } })] }))).toBe(58.2 * M)
    const d = doc({ students: [kid('Year 3', { opts: { extraDiscountPct: 100 } }), kid('Kindergarten', { opts: { tuitionOverride: '0' } })] })
    expect(total(d)).toBe(0)
    expect(tuition(d).columns.some((c) => c.key === 'disc')).toBe(false)
  })
  it('passes over a child billed for the Acellus fee alone', () => {
    const u = kid('Upper Secondary', { program: 'independent', opts: { includePathway: false } })
    const a = kid('Year 3'), b = kid('Year 8')
    const d = doc({ students: [u, a, b] })
    expect(rowOf(d, a).meta.discountPct).toBe(5)
    expect(total(d)).toBe(27.5 * M + 56 * M * 0.95 + 61 * M)
    // It still counts as one of the two children, whichever of them is the cheaper by the year.
    expect(total(doc({ students: [u, a] }))).toBe(27.5 * M + 56 * M * 0.95)
    const nursery = kid('Nursery')
    expect(total(doc({ students: [kid('Upper Secondary', { program: 'hybrid', opts: { includePathway: false } }), nursery] }))).toBe(27.5 * M + 33.5 * M * 0.95)
  })
})

describe('changing a cell on the invoice page', () => {
  const weekly = (list) => tuition(doc({ plan: 'weekly', periodId: 'custom', students: list }))
  it('weeks: the billed column after the discount follows', () => {
    const a = kid('Year 3', { opts: { weeks: 4 } }), b = kid('Year 1', { opts: { weeks: 2 } })
    const s = weekly([a, b])
    expect(sectionBilled(s)).toBe(18 * M + 8.55 * M)
    s.rows.forEach((r) => { r.cells.weeks = 6; recomputeRow(s, r, 'weeks') })
    expect(s.rows.map((r) => r.cells.total)).toEqual([27 * M, 27 * M])
    expect(sectionBilled(s)).toBe(27 * M + 25.65 * M)
  })
  it('weeks: an extra discount without a sibling is kept', () => {
    const s = weekly([kid('Year 3', { opts: { weeks: 4, extraDiscountPct: 10 } })])
    expect(sectionBilled(s)).toBe(16.2 * M)
    s.rows[0].cells.weeks = 2
    recomputeRow(s, s.rows[0], 'weeks')
    expect(sectionBilled(s)).toBe(8.1 * M)
  })
  it('a quarter: both year columns follow', () => {
    const a = kid('Year 3'), b = kid('Kindergarten')
    const s = tuition(doc({ students: [a, b] }))
    const r = s.rows.find((x) => x.meta.studentId === b.student.id)
    expect(r.cells).toMatchObject({ q1: 41.8 * M, total: 154 * M, disc: 146.3 * M })
    recomputeRow(s, r, 'q1')
    expect(r.cells).toMatchObject({ total: 154 * M, disc: 146.3 * M }) // nothing changed, nothing moves
    r.cells.q1 = 0
    recomputeRow(s, r, 'q1')
    expect(r.cells).toMatchObject({ total: 110 * M, disc: 104.5 * M })
  })
  it('the total of a full-year table: the billed column after the discount follows', () => {
    const a = kid('Year 3'), b = kid('Kindergarten')
    const s = tuition(doc({ plan: 'earlyBird', students: [a, b] }))
    s.rows.forEach((r) => { r.cells.total = 100 * M; recomputeRow(s, r, 'total') })
    expect(sectionBilled(s)).toBe(195 * M)
  })
  it('a total typed by hand stays as typed elsewhere', () => {
    const k = kid('Year 3', { opts: { meals: true } })
    const s = doc({ students: [k] }).sections.find((x) => x.kind === 'meals')
    s.rows[0].cells.total = 1
    recomputeRow(s, s.rows[0], 'total')
    expect(s.rows[0].cells.total).toBe(1)
  })
})

describe('making a table again', () => {
  it('keeps the columns billed, keeps a table set to bill nothing, and takes the new ones when a column went', () => {
    const a = kid('Year 3'), b = kid('Kindergarten')
    const quarters = tuition(doc({ students: [a, b] }))
    expect(keepBilled({ ...quarters, billedKeys: ['q3'] }, quarters)).toEqual(['q3'])
    expect(keepBilled({ ...quarters, billedKeys: [] }, quarters)).toEqual([])
    const two = tuition(doc({ plan: 'earlyBird', students: [a, b] })), one = tuition(doc({ plan: 'earlyBird', students: [a] }))
    expect(keepBilled(two, one)).toEqual(['total'])
    expect(keepBilled(one, two)).toEqual(['disc'])
  })
  it('a change of year or program moves a rate only when the fee schedule has another one', () => {
    const e = kid('Year 3', { opts: { weeklyRate: 4 * M, mealRate: 70_000 } })
    expect(withStudentChoice(e, { program: 'global' }, FEES).opts).toMatchObject({ weeklyRate: 4 * M, mealRate: 70_000 })
    expect(withStudentChoice(e, { level: 'Nursery' }, FEES).opts).toMatchObject({ weeklyRate: 5 * M, mealRate: 75_000 })
    expect(withStudentChoice(e, { level: 'Year 9' }, FEES).opts).toMatchObject({ upper: true, includeAcellus: true, weeklyRate: 4 * M })
  })
})

describe('periods and due dates', () => {
  it('days and transport months of each period', () => {
    expect(['year', 'sem1', 'sem2', 'q1', 'q4', 'q2+q3+q4', 'q2+q3'].map((p) => { const i = periodInfo(p, CAL); return [i.days, i.months] }))
      .toEqual([[180, 10], [90, 5], [90, 5], [45, 3], [45, 3], [135, 8], [90, 6]])
  })
  it('a custom period with no dates prints no empty brackets', () => {
    const d = doc({ plan: 'weekly', periodId: 'custom', students: [kid('Year 3', { opts: { meals: true } })] })
    expect(JSON.stringify(d)).not.toContain('()')
  })
  it('the deadline of the first quarter billed, or a week after the issue date once it has passed', () => {
    const due = (inputs, issue) => smartDueDate({ plan: 'quarterly', ...inputs }, FEES, issue)
    expect(due({ billQuarters: ['q4', 'q3'] }, '2026-12-01')).toBe('2026-12-17')
    expect(due({ billQuarters: ['q3'] }, '2026-12-17')).toBe('2026-12-17')
    expect(due({ billQuarters: ['q3'] }, '2026-12-28')).toBe('2027-01-04')
    expect(due({ plan: 'split', splits: [{ due: '2026-05-20' }, { due: '2026-10-08' }], billSplit: 1 }, '2026-09-01')).toBe('2026-10-08')
    expect(due({ plan: 'weekly' }, '2026-12-22')).toBe('2026-12-29')
  })
  it('the schedule price of a student', () => {
    expect(annualTuition({ level: 'Year 3', q4_full: true }, 'quarterly', FEES)).toBe(224 * M)
    expect(annualTuition({ level: 'Year 3', program: 'none' }, 'quarterly', FEES)).toBe(0)
  })
})

describe('the deadlines in Settings', () => {
  it('have no Semester 2 date, and settings saved with one still work the same', () => {
    expect(Object.keys(FEES.deadlines)).toEqual(['earlyBird', 'standard', 'q1', 'q2', 'q3', 'q4'])
    const older = { ...FEES, deadlines: { ...FEES.deadlines, semester2: '2026-12-10' } }
    const inputs = { lang: 'en', periodId: 'sem2', plan: 'quarterly', billQuarters: ['q3', 'q4'], students: [kid('Year 3')] }
    expect(smartDueDate(inputs, older, '2026-12-01')).toBe('2026-12-17')
    expect(docTotals(buildDocument(inputs, older, CAL)).total).toBe(84 * M)
    // No payments listed: halves, the second due with Quarter 3.
    for (const fees of [FEES, older]) {
      const cols = tuition(buildDocument({ ...inputs, plan: 'split', splits: [], billSplit: 0 }, fees, CAL)).columns.map((c) => c.label)
      expect(cols.find((l) => l.startsWith('Payment 2'))).toContain(fmtDate('2026-12-17', 'en'))
    }
  })
})
