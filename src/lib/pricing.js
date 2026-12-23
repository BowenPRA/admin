// The pricing engine. Takes the choices made in the invoice builder and
// produces an invoice *document*: a list of editable sections (tables), each
// with columns and rows, plus deductions and notes. The editor and the print
// view only ever look at the document, so anything the engine gets wrong can be
// fixed by hand without fighting the code.
//
// Document shape:
// {
//   lang, schoolYear, periodId, periodLabel, subtitle,
//   sections: [{ id, kind, heading, subheading, columns:[{key,label,type}], rows:[{id,cells:{}}],
//                billedKeys:[...money column keys that count toward the summary], summaryLabel, note }],
//   deductions: [{ id, label, amount }],
//   notes: [string], flags: { bank, qr, forceMajeure }
// }

import { bandFor, hasProgram, mealRateFor, periodInfo, PROGRAMS } from './fees.js'
import { pct, fmtDate, todayISO, isoDate } from './money.js'
import { normalizeCode } from './studentIds.js'
import { ROSTER_CODES as ROSTER_CODE_LIST, ROSTER_NAME_HASHES } from '../data/rosterIndex.js'

let seq = 0
const uid = (p = 'r') => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`

const L = (lang, en, vi) => (lang === 'vi' ? vi : en)

/** The first note on a cash-only invoice (the builder's "Cash only" switch). */
export const CASH_NOTE = { en: 'Please pay this amount in cash.', vi: 'Phụ huynh vui lòng thanh toán bằng tiền mặt.' }

export function programLabel(programId, lang) {
  const p = PROGRAMS.find((x) => x.id === programId)
  if (!p) return programId || ''
  return lang === 'vi' ? p.vi : p.en
}

export function studentDisplayName(s) {
  const full = (s.full_name || '').trim()
  const nick = (s.nickname || '').trim()
  if (!nick || full.toLowerCase().includes(nick.toLowerCase())) return full
  return `${full} (${nick})`
}

function curriculumLabel(s, lang) {
  if (!hasProgram(s)) return s.level || ''
  if (bandFor(s.level) === 'upper') return 'Upper Secondary'
  return `${s.level}\n(${programLabel(s.program || 'regular', lang)})`
}

// Annual tuition for one tuition item, before discounts.
export function annualTuition(student, plan, fees, item = 'main') {
  const band = bandFor(student.level)
  if (!hasProgram(student)) return 0
  if (item === 'acellus') return fees.upper.acellus
  if (band === 'upper' || student.program === 'hybrid' || student.program === 'independent') {
    return student.program === 'independent' ? fees.upper.independent : fees.upper.hybrid
  }
  const t = fees.tuition[band]
  if (student.legacy && plan === 'earlyBird') return fees.legacyEarlyBird
  if (plan === 'standard') return t.standard
  if (plan === 'earlyBird') return t.earlyBird
  // quarterly and everything else priced off the full-year quarterly total
  return t.quarter * 3 + quarter4For(student, t)
}

// Only students already enrolled when the 2026-2027 schedule was published
// (the roster) pay a reduced Quarter 4. New and reactivated students pay a full
// quarter. The invoice builder can override this per student (opts.q4Full).
function quarter4For(student, band) {
  return student.q4_full ? band.quarter : band.quarter4
}

const normName = (s) => String(s || '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase()
// The site is public, so the roster index carries no names, only a one-way
// fingerprint of each (FNV-1a over the UTF-8 of normName, in base 36). Keep this
// in step with name_hash() in scripts/build_roster.py, which writes the index.
function nameHash(name) {
  let h = 0x811c9dc5
  for (const b of new TextEncoder().encode(normName(name))) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0 }
  return h.toString(36)
}
const ROSTER_CODES = new Set(ROSTER_CODE_LIST.map(normalizeCode).filter(Boolean))
const ROSTER_NAMES = new Set(ROSTER_NAME_HASHES)

/** Is this student on the 2026-2027 enrolled roster? */
export function onRoster(student) {
  const code = normalizeCode(student?.student_code || '')
  return (!!code && ROSTER_CODES.has(code)) || ROSTER_NAMES.has(nameHash(student?.full_name))
}

/** Default for the per-invoice "full Quarter 4" choice. */
export function defaultQ4Full(student) {
  return !!student.q4_full || !onRoster(student)
}

// The student as priced on this invoice: the per-invoice Q4 choice wins over the record.
const pricedStudent = (student, opts) => ({ ...student, q4_full: opts?.q4Full ?? defaultQ4Full(student) })

const isUpper = (s) => hasProgram(s) && (bandFor(s.level) === 'upper' || ['hybrid', 'independent'].includes(s.program))
const mealRateOf = (s, fees) => mealRateFor(s.level, s.program, fees)
function weeklyRateOf(s, fees) {
  if (isUpper(s)) return fees.weekly.summerUpper
  const band = bandFor(s.level)
  return band === 'y7_9' ? fees.weekly.vocationalY7_9 : band === 'nursery' ? fees.weekly.globalNursery : fees.weekly.vocationalY1_6
}

/**
 * Is the admission fee ticked to begin with? For a new student; the Global Program has none (Bowen,
 * 8 October 2026), and a trial day comes before the family has decided (Bowen, 23 December 2026).
 */
export const defaultNewStudentFee = (student, plan) => !!student.is_new && student.program !== 'global' && plan !== 'trial'
/** The admission fee box when the invoice's plan changes: unticked going to Trial day only, ticked again for a new student on the way back. */
export const newStudentFeeForPlan = (entry, from, to) => (to === from ? entry.opts.newStudentFee
  : to === 'trial' ? false : from === 'trial' ? entry.opts.newStudentFee || defaultNewStudentFee(entry.student, to) : entry.opts.newStudentFee)

/**
 * Change a student's level and/or program on an invoice entry, refreshing the
 * options that depend on them (Upper Secondary fees, meal rate, weekly rate).
 * A rate the fee schedule does not change stays as it is on the invoice, so one
 * agreed with the family and typed by hand is kept.
 */
export function withStudentChoice(entry, patch, fees) {
  const s = { ...entry.student, ...patch }
  const upper = isUpper(s)
  const rate = (rateOf, now) => (now != null && rateOf(entry.student, fees) === rateOf(s, fees) ? now : rateOf(s, fees))
  return {
    ...entry,
    student: s,
    opts: {
      ...entry.opts,
      upper,
      // becoming Upper Secondary switches the online fee on; otherwise keep the current choice
      includeAcellus: upper && !entry.opts.upper ? true : upper && entry.opts.includeAcellus,
      includePathway: entry.opts.includePathway ?? true,
      mealRate: rate(mealRateOf, entry.opts.mealRate),
      weeklyRate: rate(weeklyRateOf, entry.opts.weeklyRate),
    },
  }
}

function quarterAmounts(student, fees) {
  const band = bandFor(student.level)
  if (!hasProgram(student)) return [0, 0, 0, 0]
  if (band === 'upper' || student.program === 'hybrid' || student.program === 'independent') {
    const a = annualTuition(student, 'quarterly', fees)
    return [a / 4, a / 4, a / 4, a / 4]
  }
  const t = fees.tuition[band]
  return [t.quarter, t.quarter, t.quarter, quarter4For(student, t)]
}

export const PERIOD_OPTIONS = [
  { id: 'year', en: 'Full year', vi: 'Cả năm học' },
  { id: 'sem1', en: 'Semester 1', vi: 'Học kỳ 1' },
  { id: 'sem2', en: 'Semester 2', vi: 'Học kỳ 2' },
  { id: 'q2+q3+q4', en: 'Quarters 2, 3 and 4', vi: 'Quý 2, 3 và 4' },
  { id: 'q1', en: 'Quarter 1', vi: 'Quý 1' },
  { id: 'q2', en: 'Quarter 2', vi: 'Quý 2' },
  { id: 'q3', en: 'Quarter 3', vi: 'Quý 3' },
  { id: 'q4', en: 'Quarter 4', vi: 'Quý 4' },
  { id: 'custom', en: 'Custom period', vi: 'Kỳ tuỳ chọn' },
]

export const PLAN_OPTIONS = [
  { id: 'earlyBird', en: 'Full year - Early Bird', vi: 'Cả năm - Early Bird' },
  { id: 'standard', en: 'Full year - Standard', vi: 'Cả năm - Tiêu chuẩn' },
  { id: 'quarterly', en: 'Pay by quarter', vi: 'Đóng theo quý' },
  { id: 'split', en: 'Installments (custom %)', vi: 'Trả góp (tỷ lệ tuỳ chọn)' },
  { id: 'weekly', en: 'Weekly (Global / Vocational / Summer)', vi: 'Theo tuần (Global / Hướng nghiệp / Hè)' },
  { id: 'trial', en: 'Trial day only', vi: 'Ngày học thử' },
  { id: 'staff', en: 'Staff child (materials + meals)', vi: 'Con nhân viên (học liệu + tiền ăn)' },
  { id: 'none', en: 'No tuition (meals / transport / fees only)', vi: 'Không có học phí (chỉ tiền ăn / xe / phí khác)' },
]

/** Default per-student options when a student is added to the builder. `ctx` = { periodId, plan }. */
export function defaultStudentOptions(student, fees, calendar, ctx) {
  const period = periodInfo(ctx.periodId, calendar)
  const upper = isUpper(student)
  return {
    tuitionOverride: '', // blank = use schedule
    q4Full: defaultQ4Full(student),
    includePathway: true, // upper secondary: hybrid / independent fee
    includeAcellus: upper, // upper secondary: online (Acellus) fee, on by default (PRA pays on behalf, cash reimbursement)
    extraDiscountPct: 0,
    meals: ctx.plan !== 'trial' && student.meals !== false, // off on a trial day, which includes its meal, and for a student marked as not having meals at PRA
    mealDays: period.days,
    mealRate: mealRateOf(student, fees),
    transport: false,
    transportMonths: period.months,
    transportRate: fees.transport.hoiAn,
    newStudentFee: defaultNewStudentFee(student, ctx.plan),
    trialDays: 0,
    weeks: 4,
    weeklyRate: weeklyRateOf(student, fees),
    staffMonths: 3,
    upper,
  }
}

const QUARTERS = ['q1', 'q2', 'q3', 'q4']

/** School days in a quarter from the calendar (45 in 2026-2027). */
export function quarterDays(calendar, qid) {
  return Number(calendar?.quarters?.find((q) => q.id === qid)?.days) || 45
}

/**
 * Prorated quarters for a student: opts.prorate = { q1: 30 } means Quarter 1 is
 * charged for 30 of its school days. Returns [{ qid, days, full }].
 */
export function proratedQuarters(opts, calendar) {
  return QUARTERS.filter((k) => opts?.prorate?.[k] !== undefined && opts.prorate[k] !== '' && opts.prorate[k] !== null)
    .map((k) => ({ qid: k, days: Math.max(0, Number(opts.prorate[k]) || 0), full: quarterDays(calendar, k) }))
}

/**
 * Quarters that ended before the student's start date, leaving out any in `billQuarters`.
 * The invoice builder warns when one of them is ticked to bill (most likely Quarter 1
 * still ticked from the default). The invoice itself still prints every quarter's price.
 */
export function quartersBeforeStart(student, billQuarters, calendar) {
  const start = String(student?.start_date || '').slice(0, 10)
  if (!start) return []
  return (calendar?.quarters || []).filter((q) => q.end && q.end < start && !(billQuarters || []).includes(q.id)).map((q) => q.id)
}

/**
 * Meal days for the billed quarters, using prorated days where set. When the days come
 * from a first or last day picked in the builder (lib/invoiceDates.js), tuition counts whole
 * weeks but meals count the days actually attended, kept in opts.attend.
 */
export function billedDays(billQuarters, opts, calendar) {
  return (billQuarters || []).reduce((s, k) => {
    const a = opts?.attend?.[k]
    if (a !== undefined && a !== '' && a !== null) return s + Math.max(0, Number(a) || 0)
    const p = proratedQuarters(opts, calendar).find((x) => x.qid === k)
    return s + (p ? p.days : quarterDays(calendar, k))
  }, 0)
}

// A full-year price typed in by hand for one student, or null when the fee schedule applies.
const overrideOf = (opts) => (opts?.tuitionOverride !== '' && opts?.tuitionOverride != null ? Number(opts.tuitionOverride) || 0 : null)

/** The sibling discount in percent: 5 unless Settings says otherwise (0 switches it off). */
export function siblingPct(fees) {
  const v = fees?.siblingDiscountPct
  return v === '' || v == null || !Number.isFinite(Number(v)) ? 5 : Math.max(0, Number(v))
}

// Prorated amounts are rounded to the nearest 1,000 VND.
const round1000 = (v) => Math.round(v / 1000) * 1000

function dueLabel(lang, iso) {
  return L(lang, `Due ${fmtDate(iso, 'en')}`, `Hạn ${fmtDate(iso, 'vi')}`)
}

// ---------- Order of the students on an invoice ----------

/** Is the main tuition on this invoice? An Upper Secondary student can be billed for the Acellus fee alone. */
const hasMainTuition = ({ opts }, plan) => plan === 'weekly' || !opts.upper || !!opts.includePathway

/** Is the main tuition free already: a 100% extra discount, or a price of 0 typed by hand (the weekly rate, or the full-year price)? */
const isFreePlace = ({ opts }, plan) => Number(opts.extraDiscountPct) >= 100 || (plan === 'weekly' ? Number(opts.weeklyRate) === 0 : overrideOf(opts) === 0)

/** The main tuition the discounts are taken from: the weeks billed on a weekly invoice, else the full-year price. */
function mainTuition({ student, opts }, inputs, fees) {
  if (inputs.plan === 'weekly') return (Number(opts.weeks) || 0) * (Number(opts.weeklyRate) || 0)
  return overrideOf(opts) ?? annualTuition(student, inputs.plan === 'split' ? (inputs.splitBase || 'earlyBird') : inputs.plan, fees)
}

/** Tuition for one student over the whole year, before the sibling discount. */
function tuitionValue(entry, inputs, fees) {
  const opts = entry.opts || {}
  const student = pricedStudent(entry.student, opts)
  const plan = inputs.plan
  if (['staff', 'trial', 'none'].includes(plan) || !hasProgram(student)) return 0
  let v = hasMainTuition({ opts }, plan) ? mainTuition({ student, opts }, inputs, fees) : 0
  if (plan !== 'weekly' && opts.upper && opts.includeAcellus) v += annualTuition(student, plan, fees, 'acellus')
  return v
}

/** Roughly what one student costs on this invoice: tuition plus the extras. */
export function studentCost(entry, inputs, fees) {
  const opts = entry.opts || {}
  let v = tuitionValue(entry, inputs, fees)
  if (inputs.plan === 'staff') v += (Number(opts.staffMonths) || 0) * fees.staff.materialsPerMonth + fees.staff.developmentFee
  if (opts.meals) v += (Number(opts.mealDays) || 0) * (Number(opts.mealRate) || 0)
  if (opts.transport) v += (Number(opts.transportMonths) || 0) * (Number(opts.transportRate) || 0)
  if (opts.newStudentFee && inputs.plan !== 'staff') v += fees.newStudentFee
  v += (Number(opts.trialDays) || (inputs.plan === 'trial' ? 1 : 0)) * fees.trialDay
  return v
}

/**
 * The students of an invoice, priciest first. Every table on the invoice follows
 * this order, and the sibling discount then lands on the child at the bottom.
 */
export function orderedStudents(inputs, fees) {
  return (inputs.students || [])
    .map((e, i) => ({ e, i, cost: studentCost(e, inputs, fees) }))
    .sort((a, b) => b.cost - a.cost || a.i - b.i)
    .map((x) => x.e)
}

const QUARTER_IDS = ['q1', 'q2', 'q3', 'q4']

/**
 * The due date these choices suggest: the deadline of the plan (or of the first
 * quarter / installment being billed). A deadline that has already gone by is no
 * use on a new invoice, so those fall back to a week after the issue date.
 */
export function smartDueDate(inputs, fees, issueDate) {
  const d = fees?.deadlines || {}
  const issue = issueDate || todayISO()
  let due = null
  switch (inputs.plan) {
    case 'earlyBird': due = d.earlyBird; break
    case 'standard': due = d.standard; break
    case 'quarterly': due = d[QUARTER_IDS.find((q) => (inputs.billQuarters || []).includes(q)) || 'q1']; break
    case 'split': due = inputs.splits?.[inputs.billSplit ?? 0]?.due; break
    default: break // weekly, trial, staff, no tuition: no deadline of their own
  }
  if (due && due >= issue) return due
  const t = new Date(`${issue}T00:00:00`)
  t.setDate(t.getDate() + 7)
  return isoDate(t)
}

/**
 * Build the document.
 * inputs = {
 *   lang, periodId, customRangeEn, customRangeVi, plan,
 *   billQuarters: ['q1'],          // quarterly plan: which quarter columns are billed now
 *   splits: [{pct:60, due:'2026-05-20'},{pct:40, due:'2026-10-08'}], billSplit: 0,
 *   siblingDiscount: true, siblingStudentId: null (auto = cheapest who pays main tuition),
 *   students: [{ student, opts }],
 *   deductions: [{label, amount}],
 *   extraNotes: [string], cashOnly: false, flags
 * }
 */
export function buildDocument(inputs, fees, calendar) {
  const lang = inputs.lang || 'en'
  const sy = fees.schoolYear
  const period = inputs.periodId === 'custom'
    ? { days: 0, months: 0, rangeEn: inputs.customRangeEn || '', rangeVi: inputs.customRangeVi || '', en: inputs.customLabelEn || 'the period', vi: inputs.customLabelVi || 'kỳ' }
    : periodInfo(inputs.periodId, calendar)
  const plan = inputs.plan
  const sections = []
  // Priciest child first, on every table of the invoice.
  const entries = orderedStudents(inputs, fees).map((e) => ({ ...e, student: pricedStudent(e.student, e.opts) }))
  // Students with no program are billed for extras only: they get no tuition row.
  const tuitionEntries = entries.filter((e) => hasProgram(e.student))

  const periodLabelEn = period.en
  const periodLabelVi = period.vi
  const periodPhraseEn = /^the /.test(periodLabelEn) ? periodLabelEn : `the ${periodLabelEn}`
  // A custom period may have no description yet: then there is nothing to put in brackets.
  const range = L(lang, period.rangeEn, period.rangeVi)
  const rangeInBrackets = range ? `(${range})` : ''

  // ---------- Sibling discount: pick the cheapest tuition among 2+ students ----------
  const sibPct = siblingPct(fees)
  let discountId = null
  // A child billed for the Acellus fee alone counts as one of the two, but has no main tuition to take
  // the discount from: it goes to the cheapest of the others.
  const discountable = tuitionEntries.filter((e) => hasMainTuition(e, plan))
  if (inputs.siblingDiscount && sibPct > 0 && tuitionEntries.length >= 2 && discountable.length > 0 && !['staff', 'trial', 'none'].includes(plan)) {
    if (inputs.siblingStudentId && discountable.some((e) => e.student.id === inputs.siblingStudentId)) {
      discountId = inputs.siblingStudentId
    } else {
      // A free place would make the discount worth nothing: it goes to the next cheapest (Bowen, 23 December 2026).
      let best = null
      discountable.filter((e) => !isFreePlace(e, plan)).forEach((e) => {
        const base = mainTuition(e, inputs, fees)
        // `<=` so that on a tie the discount goes to the child listed last (the younger sibling).
        if (best === null || base <= best.amount) best = { id: e.student.id, amount: base }
      })
      discountId = best?.id ?? null
    }
  }
  // ---------- Tuition section ----------
  const isUpperAny = tuitionEntries.some((e) => e.opts.upper)
  const billQuarters = inputs.billQuarters?.length ? inputs.billQuarters : ['q1']
  const showDiscountCol = discountId !== null

  if (!['staff', 'trial', 'none'].includes(plan) && tuitionEntries.length) {
    const cols = [{ key: 'name', label: L(lang, "Student's Name", 'Tên học viên'), type: 'text' }]
    if (isUpperAny) cols.push({ key: 'item', label: L(lang, 'Tuition Fee', 'Khoản phí'), type: 'text' })
    cols.push({ key: 'curriculum', label: L(lang, 'Curriculum', 'Chương trình'), type: 'text' })

    let billedKeys = []
    let heading = L(lang, `TUITION FEE FOR THE YEAR ${sy}`, `HỌC PHÍ CHƯƠNG TRÌNH CHÍNH KHÓA, NĂM HỌC ${sy}`)

    if (plan === 'earlyBird' || plan === 'standard') {
      const lbl = plan === 'earlyBird'
        ? L(lang, `Total Fee (VND)\nEarly Bird by ${fmtDate(fees.deadlines.earlyBird, 'en')}`, `Tổng học phí\nMức Early Bird (trước ngày ${fmtDate(fees.deadlines.earlyBird, 'vi')})`)
        : L(lang, `Total Fee (VND)\nStandard by ${fmtDate(fees.deadlines.standard, 'en')}`, `Tổng học phí\nMức tiêu chuẩn (trước ngày ${fmtDate(fees.deadlines.standard, 'vi')})`)
      cols.push({ key: 'total', label: lbl, type: 'money' })
      billedKeys = ['total']
    } else if (plan === 'quarterly') {
      // Every quarter shows its price, also for a student who joined later (Bowen, 20 October 2026):
      // the shaded columns and the box under them say what this invoice asks for.
      QUARTERS.forEach((k) => {
        const n = k.slice(1)
        const d = fees.deadlines[k]
        const lbl = isUpperAny
          ? L(lang, `Payment ${n}\n(${dueLabel('en', d)})\n25%`, `Đợt ${n}\n(${dueLabel('vi', d)})\n25%`)
          : L(lang, `QUARTER ${n}\n${dueLabel('en', d)}`, `QUÝ ${n}\n${dueLabel('vi', d)}`)
        cols.push({ key: k, label: lbl, type: 'money' })
      })
      cols.push({ key: 'total', label: L(lang, 'Full Year Tuition', 'Học phí cả năm'), type: 'money' })
      billedKeys = billQuarters
    } else if (plan === 'split') {
      const splits = inputs.splits?.length ? inputs.splits : [{ pct: 50, due: fees.deadlines.q1 }, { pct: 50, due: fees.deadlines.q3 }]
      splits.forEach((s, i) => {
        cols.push({ key: `p${i + 1}`, label: L(lang, `Payment ${i + 1}\n(${dueLabel('en', s.due)})\n${s.pct}%`, `Đợt ${i + 1}\n(${dueLabel('vi', s.due)})\n${s.pct}%`), type: 'money' })
      })
      cols.push({ key: 'total', label: L(lang, 'Full Year Tuition', 'Học phí cả năm'), type: 'money' })
      billedKeys = [`p${(inputs.billSplit ?? 0) + 1}`]
    } else if (plan === 'weekly') {
      heading = L(lang, `TUITION FEE FOR ${(tuitionEntries[0]?.student.program === 'global' ? 'GLOBAL' : tuitionEntries[0]?.student.program === 'vocational' ? 'VOCATIONAL' : 'SHORT-TERM')} PROGRAM, YEAR ${sy}`,
        `HỌC PHÍ CHƯƠNG TRÌNH NGẮN HẠN, NĂM HỌC ${sy}`)
      cols.push({ key: 'weeks', label: [L(lang, 'Number of weeks', 'Số tuần'), rangeInBrackets].filter(Boolean).join('\n'), type: 'number' })
      cols.push({ key: 'rate', label: L(lang, 'Price per week', 'Mức phí/tuần'), type: 'money' })
      cols.push({ key: 'total', label: L(lang, 'Total', 'Tổng cộng'), type: 'money' })
      billedKeys = ['total']
    }
    if (showDiscountCol) {
      // Paying part of the year now (by quarter or in installments), the last columns are the year's tuition.
      const part = plan === 'quarterly' || plan === 'split'
      cols.push({ key: 'disc', label: part
        ? L(lang, `Full Year Tuition\n(after ${sibPct}% discount for the 2nd child)`, `Học phí cả năm\n(sau khi giảm ${sibPct}% cho con thứ 2)`)
        : L(lang, `Total\n(after ${sibPct}% discount for the 2nd child)`, `Tổng cộng\n(sau khi giảm ${sibPct}% cho con thứ 2)`), type: 'money' })
    }

    const rows = []
    tuitionEntries.forEach(({ student, opts }) => {
      const items = []
      // Weekly short programmes (Global / Vocational / Summer) are one flat row: no pathway or online fee split.
      if (opts.upper && plan !== 'weekly') {
        if (opts.includePathway) items.push({ id: 'main', label: programLabel(student.program === 'independent' ? 'independent' : 'hybrid', lang) })
        if (opts.includeAcellus) items.push({ id: 'acellus', label: L(lang, 'Acellus Fee', 'Phí Acellus') })
      } else items.push({ id: 'main', label: opts.upper ? programLabel(student.program || 'regular', lang) : '' })

      items.forEach((item, idx) => {
        const isDisc = student.id === discountId && item.id === 'main'
        // Discounts never touch the Acellus fee: PRA pays it in full on the family's behalf.
        // The two discounts add up, to no more than the whole price.
        const dPct = item.id === 'main' ? Math.min(100, (isDisc ? sibPct : 0) + Number(opts.extraDiscountPct || 0)) : 0
        const cells = { name: idx === 0 ? studentDisplayName(student) + (isDisc && !showDiscountCol ? '' : '') : '', curriculum: curriculumLabel(student, lang), item: item.label }
        const override = item.id === 'main' ? overrideOf(opts) : null
        const annual = override ?? annualTuition(student, plan, fees, item.id)

        const applyDisc = (v) => (dPct ? pct(v, 100 - dPct) : v)

        if (plan === 'earlyBird' || plan === 'standard') {
          cells.total = annual
          if (showDiscountCol) cells.disc = applyDisc(annual)
          else if (dPct) cells.total = applyDisc(annual)
        } else if (plan === 'quarterly') {
          let qa = quarterAmounts(student, fees)
          if (item.id === 'acellus') qa = [annual / 4, annual / 4, annual / 4, annual / 4]
          if (override !== null) {
            // Shared out in the schedule's proportions; the last quarter takes the rounding so the four add up exactly.
            const s = qa.reduce((a, b) => a + b, 0)
            const first = qa.slice(0, 3).map((x) => (s ? Math.round(override * x / s) : 0))
            qa = [...first, override - first.reduce((a, b) => a + b, 0)]
          }
          // Joined or left mid-quarter: charge only the school days attended.
          const pro = item.id === 'main' ? proratedQuarters(opts, calendar) : []
          if (pro.length) {
            qa = qa.map((x, i) => { const p = pro.find((r) => r.qid === QUARTERS[i]); return p ? round1000(x * Math.min(p.days, p.full) / p.full) : x })
            cells.curriculum += '\n' + pro.map((p) => L(lang, `(Quarter ${p.qid.slice(1)}: ${p.days} of ${p.full} days)`, `(Quý ${p.qid.slice(1)}: ${p.days}/${p.full} ngày)`)).join('\n')
          }
          const disc = qa.map(applyDisc)
          const vals = showDiscountCol && !dPct ? qa : disc
          QUARTERS.forEach((k, i) => { cells[k] = vals[i] })
          cells.total = (showDiscountCol ? qa : disc).reduce((a, b) => a + b, 0)
          if (showDiscountCol) cells.disc = disc.reduce((a, b) => a + b, 0)
        } else if (plan === 'split') {
          const splits = inputs.splits?.length ? inputs.splits : [{ pct: 50 }, { pct: 50 }]
          // Installments split the full-year price chosen in `splitBase`
          // (early bird by default, e.g. the 60/40 early-bird plans).
          const splitAnnual = override ?? annualTuition(student, inputs.splitBase || 'earlyBird', fees, item.id)
          const base = applyDisc(splitAnnual)
          let acc = 0
          splits.forEach((s, i) => {
            const v = i === splits.length - 1 ? base - acc : pct(base, s.pct)
            acc += v
            cells[`p${i + 1}`] = v
          })
          cells.total = showDiscountCol ? splitAnnual : base
          if (showDiscountCol) cells.disc = base
        } else if (plan === 'weekly') {
          cells.weeks = Number(opts.weeks || 0)
          cells.rate = Number(opts.weeklyRate || 0)
          cells.total = cells.weeks * cells.rate
          if (showDiscountCol) cells.disc = applyDisc(cells.total)
          else if (dPct) cells.total = applyDisc(cells.total)
        }
        if (dPct && !showDiscountCol) cells.curriculum += L(lang, `\n(${dPct}% discount)`, `\n(giảm ${dPct}%)`)
        rows.push({ id: uid(), cells, meta: { studentId: student.id, item: item.id, discountPct: dPct } })
      })
    })

    const notes = []
    if (plan !== 'weekly' && tuitionEntries.some((e) => e.opts.upper && e.opts.includeAcellus)) {
      notes.push(L(lang,
        'Note: PRA will make the Acellus payment on your behalf. Please reimburse PRA by paying that amount in cash.',
        'Ghi chú: PRA sẽ nộp hộ khoản phí Acellus. Phụ huynh vui lòng thanh toán lại bằng tiền mặt cho PRA.'))
    }

    sections.push({
      id: uid('s'), kind: 'tuition', heading, subheading: '',
      columns: cols, rows,
      billedKeys: showDiscountCol && billedKeys.includes('total') ? ['disc'] : billedKeys,
      summaryLabel: L(lang, 'Tuition fee', 'Học phí'),
      note: notes.join('\n'),
    })
  }

  // ---------- Trial day ----------
  if (plan === 'trial') {
    const rows = entries.map(({ student, opts }) => ({
      id: uid(), cells: { name: studentDisplayName(student), curriculum: curriculumLabel(student, lang), days: Number(opts.trialDays || 1), rate: fees.trialDay, total: Number(opts.trialDays || 1) * fees.trialDay },
      meta: { studentId: student.id },
    }))
    sections.push({
      id: uid('s'), kind: 'fees',
      heading: L(lang, `TUITION FEE FOR TRIAL DAY, YEAR ${sy}`, `PHÍ NGÀY HỌC THỬ, NĂM HỌC ${sy}`),
      subheading: inputs.periodId === 'custom' ? rangeInBrackets : '',
      columns: [
        { key: 'name', label: L(lang, "Student's Name", 'Tên học viên'), type: 'text' },
        { key: 'curriculum', label: L(lang, 'Curriculum', 'Chương trình'), type: 'text' },
        { key: 'days', label: L(lang, 'Number of days', 'Số ngày'), type: 'number' },
        { key: 'rate', label: L(lang, 'Price per day', 'Đơn giá'), type: 'money' },
        { key: 'total', label: L(lang, 'Total', 'Tổng cộng'), type: 'money' },
      ],
      rows, billedKeys: ['total'], summaryLabel: L(lang, 'Trial day fee', 'Phí học thử'), note: '',
    })
  }

  // ---------- Staff children: learning materials ----------
  if (plan === 'staff') {
    const rows = entries.map(({ student, opts }) => ({
      id: uid(), cells: { name: studentDisplayName(student), curriculum: student.level, months: Number(opts.staffMonths || 0), rate: fees.staff.materialsPerMonth, total: Number(opts.staffMonths || 0) * fees.staff.materialsPerMonth },
      meta: { studentId: student.id },
    }))
    sections.push({
      id: uid('s'), kind: 'fees',
      heading: L(lang, `LEARNING MATERIALS FEE, ${periodPhraseEn.toUpperCase()} ${sy}`, `PHÍ HỌC LIỆU, ${periodLabelVi.toUpperCase()} ${sy}`),
      subheading: rangeInBrackets,
      columns: [
        { key: 'name', label: L(lang, "Student's Name", 'Họ và tên'), type: 'text' },
        { key: 'curriculum', label: L(lang, 'Curriculum', 'Chương trình học'), type: 'text' },
        { key: 'months', label: L(lang, 'Number of months', 'Số tháng'), type: 'number' },
        { key: 'rate', label: L(lang, 'Price per month', 'Đơn giá'), type: 'money' },
        { key: 'total', label: L(lang, 'Total', 'Thành tiền'), type: 'money' },
      ],
      rows, billedKeys: ['total'], summaryLabel: L(lang, 'Learning materials', 'Phí học liệu'), note: '',
    })
  }

  // ---------- Meals ----------
  const mealEntries = entries.filter((e) => e.opts.meals)
  if (mealEntries.length) {
    sections.push({
      id: uid('s'), kind: 'meals',
      heading: L(lang, `MEAL FEE FOR ${periodPhraseEn.toUpperCase()}, YEAR ${sy}`, `PHÍ TIỀN ĂN CHO ${periodLabelVi.toUpperCase()}, NĂM HỌC ${sy}`),
      subheading: rangeInBrackets,
      columns: [
        { key: 'name', label: L(lang, "Student's Name", 'Tên học viên'), type: 'text' },
        { key: 'days', label: L(lang, 'Number of days', 'Số bữa ăn'), type: 'number' },
        { key: 'rate', label: L(lang, 'Price per day', 'Đơn giá'), type: 'money' },
        { key: 'total', label: L(lang, 'Total', 'Tổng cộng'), type: 'money' },
      ],
      rows: mealEntries.map(({ student, opts }) => ({
        id: uid(), cells: { name: studentDisplayName(student), days: Number(opts.mealDays || 0), rate: Number(opts.mealRate || 0), total: Number(opts.mealDays || 0) * Number(opts.mealRate || 0) },
        meta: { studentId: student.id },
      })),
      billedKeys: ['total'], summaryLabel: L(lang, 'Meal fees', 'Phí tiền ăn'), note: '',
    })
  }

  // ---------- Transport ----------
  const trEntries = entries.filter((e) => e.opts.transport)
  if (trEntries.length) {
    sections.push({
      id: uid('s'), kind: 'transport',
      heading: L(lang, `TRANSPORTATION FEE FOR ${periodPhraseEn.toUpperCase()}, YEAR ${sy}`, `PHÍ XE ĐƯA ĐÓN CHO ${periodLabelVi.toUpperCase()}, NĂM HỌC ${sy}`),
      subheading: rangeInBrackets,
      columns: [
        { key: 'name', label: L(lang, "Student's Name", 'Tên học viên'), type: 'text' },
        { key: 'months', label: L(lang, 'Number of months', 'Số tháng'), type: 'number' },
        { key: 'rate', label: L(lang, 'Price per month', 'Đơn giá/tháng'), type: 'money' },
        { key: 'total', label: L(lang, 'Total', 'Tổng cộng'), type: 'money' },
      ],
      rows: trEntries.map(({ student, opts }) => ({
        id: uid(), cells: { name: studentDisplayName(student), months: Number(opts.transportMonths || 0), rate: Number(opts.transportRate || 0), total: Number(opts.transportMonths || 0) * Number(opts.transportRate || 0) },
        meta: { studentId: student.id },
      })),
      billedKeys: ['total'], summaryLabel: L(lang, 'Transportation fee', 'Phí xe đưa đón'), note: '',
    })
  }

  // ---------- Other fees: new student admission, development fee, extra trial days ----------
  const feeRows = []
  entries.forEach(({ student, opts }) => {
    // Not for a staff child: their plan has the development fee instead, and the builder shows no box for it.
    if (opts.newStudentFee && plan !== 'staff') {
      feeRows.push({ id: uid(), cells: { name: studentDisplayName(student), desc: L(lang, 'New student admission fee (one-time)', 'Phí nhập học (một lần)'), total: fees.newStudentFee }, meta: { studentId: student.id } })
    }
    if (plan === 'staff') {
      feeRows.push({ id: uid(), cells: { name: studentDisplayName(student), desc: L(lang, `Development fee, year ${sy}`, `Phí phát triển năm học ${sy}`), total: fees.staff.developmentFee }, meta: { studentId: student.id } })
    }
    if (plan !== 'trial' && Number(opts.trialDays) > 0) {
      feeRows.push({ id: uid(), cells: { name: studentDisplayName(student), desc: L(lang, `Trial day fee (${opts.trialDays} day${opts.trialDays > 1 ? 's' : ''})`, `Phí ngày học thử (${opts.trialDays} ngày)`), total: Number(opts.trialDays) * fees.trialDay }, meta: { studentId: student.id } })
    }
  })
  if (feeRows.length) {
    sections.push({
      id: uid('s'), kind: 'fees',
      heading: L(lang, `ADMISSION AND OTHER FEES, YEAR ${sy}`, `PHÍ NHẬP HỌC VÀ CÁC KHOẢN PHÍ KHÁC, NĂM HỌC ${sy}`),
      subheading: '',
      columns: [
        { key: 'name', label: L(lang, "Student's Name", 'Tên học viên'), type: 'text' },
        { key: 'desc', label: L(lang, 'Description', 'Nội dung'), type: 'text' },
        { key: 'total', label: L(lang, 'Amount', 'Số tiền'), type: 'money' },
      ],
      rows: feeRows, billedKeys: ['total'], summaryLabel: L(lang, 'Other fees', 'Phí khác'), note: '',
    })
  }

  const notes = [...(inputs.extraNotes || []).filter(Boolean)]
  if (inputs.cashOnly) notes.unshift(L(lang, CASH_NOTE.en, CASH_NOTE.vi))

  return {
    lang, schoolYear: sy, periodId: inputs.periodId,
    periodLabelEn, periodLabelVi,
    summaryHeading: L(lang, `TOTAL PAYMENT FOR ${periodPhraseEn.toUpperCase()}, YEAR ${sy}`, `TỔNG THANH TOÁN CHO ${periodLabelVi.toUpperCase()}, NĂM HỌC ${sy}`),
    sections,
    deductions: (inputs.deductions || []).filter((d) => d.label || d.amount).map((d) => ({ id: uid('d'), label: d.label, amount: Number(d.amount) || 0 })),
    notes,
    flags: { bank: !inputs.cashOnly, qr: !inputs.cashOnly, forceMajeure: inputs.flags?.forceMajeure ?? true },
  }
}

// ---------- Totals ----------
export function rowTotal(section, row) {
  return section.billedKeys.reduce((s, k) => s + (Number(row.cells[k]) || 0), 0)
}

export function sectionBilled(section) {
  return section.rows.reduce((s, r) => s + rowTotal(section, r), 0)
}

export function columnTotal(section, key) {
  return section.rows.reduce((s, r) => s + (Number(r.cells[key]) || 0), 0)
}

export function docTotals(doc) {
  const lines = doc.sections.map((s) => ({ label: s.summaryLabel, amount: sectionBilled(s) }))
  const subtotal = lines.reduce((s, l) => s + l.amount, 0)
  const deducted = (doc.deductions || []).reduce((s, d) => s + (Number(d.amount) || 0), 0)
  return { lines, subtotal, deducted, total: subtotal - deducted }
}

/**
 * The columns to bill in a table that is made again (`fresh`) from its options: the ones billed
 * before, none when it was set to bill nothing, and its own when it has gained or lost the column
 * after the sibling discount.
 */
export function keepBilled(old, fresh) {
  if (!old.billedKeys.length) return []
  const has = (s, k) => s.columns.some((c) => c.key === k)
  const sameTotals = has(old, 'disc') === has(fresh, 'disc')
  const kept = old.billedKeys.filter((k) => has(fresh, k) && (sameTotals || /^(q\d|p\d)$/.test(k)))
  return kept.length ? kept : fresh.billedKeys
}

/**
 * Bring a row's worked-out cells in step after its cell `key` was changed by hand: the total, and in
 * a tuition table the column after the discount too, which is the billed one when it is there. The
 * row's own discount (meta.discountPct) is kept. A total typed by hand stays as typed.
 */
export function recomputeRow(section, row, key) {
  const c = row.cells
  if (section.kind === 'tuition') {
    const d = Math.min(100, Number(row.meta?.discountPct) || 0)
    const hasDisc = section.columns.some((x) => x.key === 'disc')
    const partKeys = section.columns.map((x) => x.key).filter((k) => /^(q\d|p\d)$/.test(k))
    if (key === 'total') {
      if (hasDisc && !partKeys.length) c.disc = pct(c.total, 100 - d)
    } else if ('weeks' in c && 'rate' in c) {
      const full = (Number(c.weeks) || 0) * (Number(c.rate) || 0)
      c.total = hasDisc ? full : pct(full, 100 - d)
      if (hasDisc) c.disc = pct(full, 100 - d)
    } else if (partKeys.length) {
      // The quarters or payments carry the discount already; the year before it is worked back from them.
      const sum = partKeys.reduce((s, k) => s + (Number(c[k]) || 0), 0)
      if (!hasDisc) c.total = sum
      else {
        c.disc = sum
        if (d < 100) c.total = Math.round(sum * 100 / (100 - d))
      }
    }
    return row
  }
  if (key === 'total') return row
  if (section.kind === 'meals') c.total = (Number(c.days) || 0) * (Number(c.rate) || 0)
  else if (section.kind === 'transport') c.total = (Number(c.months) || 0) * (Number(c.rate) || 0)
  else if (section.kind === 'fees' && 'rate' in c && ('days' in c || 'months' in c)) c.total = (Number(c.days ?? c.months) || 0) * (Number(c.rate) || 0)
  return row
}
