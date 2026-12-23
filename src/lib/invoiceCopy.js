// Duplicate on an invoice (the builder's ?copy=<id>): what was true of that one invoice is left
// behind, what was agreed with the family comes along (23 December 2026). Until then only the due
// date was cleared, so a deduction, a note or the admission fee of Quarter 2 was asked for again
// in Quarter 3.
//
// Left behind: deductions, extra notes, the admission fee tick, trial days (not on a trial day
// invoice, which is made of them), the first and last day with the days they prorate, and meal
// days or transport months typed by hand. Everything else stays: the students, plan, period,
// languages, meals and transport with their rates, agreed prices and discounts, cash only.
//
// Each thing left behind is an item the builder lists with a "Put back" link:
//   { id, kind, label?, text?, studentId?, name?, amount?, from?, to?, days?, startOn?, endOn?, quarters?, opts? }

import { CASH_NOTE, billedDays, proratedQuarters } from './pricing'
import { mealDaysFor } from './invoiceDates'
import { periodInfo } from './fees'

const shortName = (s) => (s?.nickname || s?.full_name || '').trim()
const str = (v) => String(v ?? '').trim()

/** The deductions on an invoice as it is now: some are typed on the invoice page, after it was built. */
export const deductionsOf = (inv) => ((inv.doc || inv.inputs)?.deductions || []).map((d) => ({ label: d.label || '', amount: Number(d.amount) || 0 }))
/** Its notes as they are now, less the one the "Cash only" switch writes by itself. */
export const notesOf = (inv) => (inv.doc ? (inv.doc.notes || []).filter((n, i) => !(i === 0 && inv.inputs?.cashOnly && (n === CASH_NOTE.en || n === CASH_NOTE.vi))) : inv.inputs?.extraNotes || [])

/** One student's options on the copy, and what was left behind: { opts, items }. */
function copyStudent({ student, opts: old = {} }, inputs, fees, calendar) {
  const items = []
  const opts = { ...old }
  const add = (kind, more) => items.push({ id: `${kind}:${student.id}`, kind, studentId: student.id, name: shortName(student), ...more })

  if (old.newStudentFee) {
    opts.newStudentFee = false
    // A staff child's invoice has no admission fee, whatever the box says.
    if (inputs.plan !== 'staff') add('admission', { amount: fees.newStudentFee, opts: { newStudentFee: true } })
  }
  if (inputs.plan !== 'trial' && Number(old.trialDays) > 0) {
    opts.trialDays = 0
    add('trial', { days: Number(old.trialDays), amount: Number(old.trialDays) * fees.trialDay, opts: { trialDays: old.trialDays } })
  }
  const quarters = proratedQuarters(old, calendar)
  const dates = { startOn: old.startOn || '', endOn: old.endOn || '', prorate: old.prorate || {}, attend: old.attend || {} }
  Object.assign(opts, { startOn: '', endOn: '', prorate: {}, attend: {} })
  if (dates.startOn || dates.endOn || quarters.length) add('dates', { startOn: dates.startOn, endOn: dates.endOn, quarters, opts: dates })

  // The period's own number of meal days and months, so a number typed for one quarter is not the next one's.
  const byHand = Number(old.mealDays) !== Number(mealDaysFor(inputs, old, calendar))
  opts.mealDays = mealDaysFor(inputs, opts, calendar)
  if (old.meals && byHand && Number(opts.mealDays) !== Number(old.mealDays)) add('mealDays', { from: Number(old.mealDays) || 0, to: Number(opts.mealDays) || 0, opts: { mealDays: old.mealDays } })
  if (inputs.periodId !== 'custom') {
    opts.transportMonths = periodInfo(inputs.periodId, calendar).months
    if (old.transport && Number(old.transportMonths) !== Number(opts.transportMonths)) add('months', { from: Number(old.transportMonths) || 0, to: opts.transportMonths, opts: { transportMonths: old.transportMonths } })
  }
  return { opts, items }
}

/**
 * The builder's choices for a copy of `inv`, and what was left behind. `inputs` = the invoice's own
 * choices over a blank set. Returns { inputs, cleared }.
 */
export function copyInputs(inv, inputs, fees, calendar) {
  const deductions = deductionsOf(inv).filter((d) => d.label.trim() || d.amount)
  const notes = notesOf(inv).filter((n) => str(n))
  const cleared = [
    ...deductions.map((d, i) => ({ id: `deduction:${i}`, kind: 'deduction', label: d.label, amount: d.amount })),
    ...notes.map((text, i) => ({ id: `note:${i}`, kind: 'note', text })),
  ]
  const students = (inputs.students || []).map((e) => {
    const { opts, items } = copyStudent(e, inputs, fees, calendar)
    cleared.push(...items)
    // Added by hand past their expected end date: a copy is a new invoice, so a change of quarters leaves them off again.
    const c = { ...e, opts }
    delete c.byHand
    return c
  })
  // The force majeure switch may have been changed on the invoice page since.
  const flags = { ...inputs.flags, forceMajeure: inv.doc?.flags?.forceMajeure ?? inputs.flags?.forceMajeure ?? true }
  // The due date is worked out from the plan again.
  return { inputs: { ...inputs, dueDate: '', deductions: [], extraNotes: [''], flags, students }, cleared }
}

/** The copy with one thing left behind put back on it. */
export function putBack(inputs, item, calendar) {
  if (item.kind === 'deduction') return { ...inputs, deductions: [...(inputs.deductions || []), { label: item.label, amount: item.amount }] }
  if (item.kind === 'note') return { ...inputs, extraNotes: [...(inputs.extraNotes || []).filter((n) => str(n)), item.text] }
  return {
    ...inputs,
    students: inputs.students.map((e) => {
      if (e.student.id !== item.studentId) return e
      const opts = { ...e.opts, ...item.opts }
      // The meals follow the dates, for the quarters ticked by now.
      if (item.kind === 'dates' && inputs.plan === 'quarterly') opts.mealDays = billedDays(inputs.billQuarters, opts, calendar)
      return { ...e, opts }
    }),
  }
}

/** The prices and discounts agreed with the family that are on the invoice: [{ kind, name?, amount?, pct? }]. */
export function agreedTerms(inputs) {
  const tuition = !['staff', 'trial', 'none'].includes(inputs.plan)
  const out = []
  for (const { student, opts = {} } of tuition ? inputs.students || [] : []) {
    if (inputs.plan !== 'weekly' && opts.tuitionOverride !== '' && opts.tuitionOverride != null) out.push({ kind: 'price', name: shortName(student), amount: Number(opts.tuitionOverride) || 0 })
    if (Number(opts.extraDiscountPct) > 0) out.push({ kind: 'discount', name: shortName(student), pct: Number(opts.extraDiscountPct) })
  }
  if (inputs.cashOnly) out.push({ kind: 'cash' })
  return out
}

/** What an invoice is for, as one text: the copy says so until this changes. */
export const periodKey = (inputs) => JSON.stringify([inputs.plan, inputs.periodId, inputs.plan === 'quarterly' ? inputs.billQuarters : null, inputs.plan === 'split' ? inputs.billSplit : null,
  inputs.periodId === 'custom' ? [inputs.customFrom, inputs.customTo, inputs.customRangeEn, inputs.customRangeVi] : null])
