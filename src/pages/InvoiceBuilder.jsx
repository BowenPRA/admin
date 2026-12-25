import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Trash2, Plus, ChevronRight, ChevronLeft, RotateCcw, X } from 'lucide-react'
import { db, isDuplicate } from '../lib/db'
import { useToast } from '../lib/toast'
import { useT } from '../lib/i18n'
import { useLeaveGuard } from '../lib/useLeaveGuard'
import { useData } from '../lib/DataContext'
import { LEVELS, PROGRAMS, QUARTER_IDS, hasProgram, periodInfo, periodQuarters, periodForQuarters, mealRateFor, nextLevel, rangeText } from '../lib/fees'
import { annualTuition, buildDocument, defaultStudentOptions, docTotals, PERIOD_OPTIONS, PLAN_OPTIONS, studentDisplayName, quarterDays, billedDays, withStudentChoice, onRoster, defaultQ4Full, orderedStudents, smartDueDate, quartersBeforeStart, defaultNewStudentFee, newStudentFeeForPlan } from '../lib/pricing'
import { fmt, todayISO } from '../lib/money'
import { suggestClass } from '../lib/placement'
import { ageOf, isBillable, isPast, isPending, endDateOf } from '../lib/studentRecords'
import { startedBy } from '../lib/onboarding'
import { useAuth } from '../lib/AuthContext'
import { shortDate } from '../lib/printFormat'
import { invoiceQuarters, endOnInvoice, dayText, quartersOf } from '../lib/studentDates'
import { withDates, dateShares, quartersAfterDates, billingQuarter, customPeriod, mealDaysFor, dayEcho, dayEchoShort, addDays, datesOk } from '../lib/invoiceDates'
import { CHANGED_ELSEWHERE, contentKey, statusWithPayments } from '../lib/invoiceStatus'
import { copyInputs, deductionsOf, notesOf, periodKey, putBack } from '../lib/invoiceCopy'
import { trialDaysShown } from '../lib/invoiceStatus'
import { withProgram, programOf } from '../lib/program'
import { Card, Field, TextInput, NumberInput, MoneyInput, Select, Checkbox, SearchInput, Spinner } from '../components/ui'
import InvoiceCopyNote from '../components/InvoiceCopyNote'
import { searchText } from '../lib/leads'

const PLAN_PERIOD_DEFAULT = { earlyBird: 'year', standard: 'year', quarterly: 'q1', split: 'sem1', weekly: 'custom', trial: 'custom', staff: 'q1', none: 'q1' }

function blankInputs(lang) {
  return {
    lang, periodId: 'q1', plan: 'quarterly', billQuarters: ['q1'],
    splits: [{ pct: 60, due: '2026-05-20' }, { pct: 40, due: '2026-10-08' }], billSplit: 0, splitBase: 'earlyBird',
    customFrom: '', customTo: '', // a custom period's two dates: they fill in the descriptions, the meal days and the weeks
    customRangeEn: '', customRangeVi: '', customLabelEn: 'the period', customLabelVi: 'kỳ',
    siblingDiscount: true, siblingStudentId: '',
    dueDate: '', // blank = worked out from the plan
    students: [], deductions: [], extraNotes: [''], cashOnly: false, flags: { forceMajeure: true },
  }
}

/**
 * A new invoice, an invoice opened to change it (?edit=<id>) and a copy (?copy=<id>) share
 * one page, so moving between them does not reload it. The builder therefore starts afresh
 * on every arrival here (a link or button, the back or forward button, a changed address):
 * nothing of an invoice opened before stays loaded, and a new invoice never saves over an
 * old one. The address alone is not enough for this, since an address typed by hand can
 * carry the same history key as the page first loaded; the builder never changes it itself.
 */
export default function InvoiceBuilder() {
  const { key, search } = useLocation()
  return <Builder key={`${key}${search}`} />
}

function Builder() {
  const { t, lang: uiLang } = useT()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { loading, students, families, fees, calendar, refresh } = useData()
  const { me } = useAuth()
  const toast = useToast()
  const [inputs, setInputs] = useState(() => blankInputs(uiLang))
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [editId, setEditId] = useState(null)
  const [loadedFrom, setLoadedFrom] = useState(null)
  const [showInactive, setShowInactive] = useState(false)
  const [issueDate, setIssueDate] = useState(null) // of the invoice being rebuilt
  const [lastFamily, setLastFamily] = useState(null) // picked last: says why a child of theirs is not on the invoice
  const [droppedFamilies, setDroppedFamilies] = useState([]) // had a child taken off by a change of quarters: the same note
  const levelPicked = useRef(new Set()) // students whose year was changed on this page
  const [guest, setGuest] = useState(null) // the "someone not in The Current" form, while it is open
  const [sourceNumber, setSourceNumber] = useState('') // the number of the invoice being changed or copied, for the page title
  const [copied, setCopied] = useState(null) // a copy: what was left behind ({ cleared, period }), for the note at the top
  const loadedKey = useRef('') // the invoice being changed as it was when it was read (contentKey)
  const [startKey, setStartKey] = useState('') // the options of an invoice being changed or copied, as they were read
  const [prorateOpen, setProrateOpen] = useState(() => new Set()) // students whose Prorated quarters box was opened by hand

  // ?edit=<id> re-opens an existing invoice's options; ?copy=<id> duplicates.
  useEffect(() => {
    const id = params.get('edit') || params.get('copy')
    if (!id || loadedFrom === id || !fees || !calendar) return
    const editing = !!params.get('edit')
    db.invoices.get(id).then((inv) => {
      if (inv?.inputs) {
        const next = { ...blankInputs(inv.lang), ...inv.inputs }
        // A copy is a new invoice: what was true of the old one only is left behind (lib/invoiceCopy.js).
        if (!editing) {
          const copy = copyInputs(inv, next, fees, calendar)
          setInputs(copy.inputs)
          setStartKey(JSON.stringify(copy.inputs))
          setCopied({ cleared: copy.cleared, period: periodKey(copy.inputs) })
          setSourceNumber(inv.number || '')
          setLoadedFrom(id)
          return
        }
        // A due date set by hand on the invoice page is kept through a rebuild.
        if (!next.dueDate && inv.due_date && inv.due_date !== smartDueDate(next, fees, inv.issue_date)) next.dueDate = inv.due_date
        // The deductions, notes and force majeure switch may have been changed on the invoice page
        // since it was built: a rebuild starts from the invoice as it is now, so they are kept.
        if (inv.doc) {
          next.deductions = deductionsOf(inv)
          const extra = notesOf(inv)
          next.extraNotes = extra.length ? extra : ['']
          next.flags = { ...next.flags, forceMajeure: inv.doc.flags?.forceMajeure ?? next.flags?.forceMajeure ?? true }
        }
        setInputs(next)
        setStartKey(JSON.stringify(next))
      }
      if (editing && inv) { setEditId(id); setIssueDate(inv.issue_date || null); loadedKey.current = contentKey(inv) }
      if (inv) setSourceNumber(inv.number || '')
      setLoadedFrom(id)
    }).catch((e) => toast.error(e.message || String(e)))
  }, [params, loadedFrom, fees, calendar]) // eslint-disable-line react-hooks/exhaustive-deps
  const putBackItem = (item) => {
    setInputs((s) => putBack(s, item, calendar))
    setCopied((c) => ({ ...c, cleared: c.cleared.filter((x) => x !== item) }))
  }

  // A new invoice starts on the quarter in progress (in a break, the one about to begin), not on
  // Quarter 1. An invoice being changed or copied keeps its own quarters.
  const nowQuarter = billingQuarter(calendar)
  const [startedOn, setStartedOn] = useState(false)
  if (calendar && !startedOn) { // once, when the calendar has loaded: nothing can have been chosen yet
    setStartedOn(true)
    if (!params.get('edit') && !params.get('copy') && nowQuarter !== 'q1') setInputs((s) => (s.students.length || s.plan !== 'quarterly' || s.periodId !== 'q1' ? s : { ...s, periodId: nowQuarter, billQuarters: [nowQuarter] }))
  }

  // Somebody is on the invoice and it is not made yet: leaving asks first. One being changed or copied, once something on it is different.
  useLeaveGuard(!busy && (startKey ? JSON.stringify(inputs) !== startKey : inputs.students.length > 0), t('leaveUnsaved'))

  const famById = useMemo(() => Object.fromEntries(families.map((f) => [f.id, f])), [families])
  const set = (patch) => setInputs((s) => ({ ...s, ...patch }))

  const ctx = { periodId: inputs.periodId, plan: inputs.plan }
  // A custom period with both dates picked: its class days and weeks, from the calendar.
  const customCount = inputs.periodId === 'custom' ? customPeriod(inputs, calendar) : null
  /** The options a student starts with on this invoice. */
  const optsFor = (s) => {
    const o = defaultStudentOptions(s, fees, calendar, ctx)
    return customCount ? { ...o, mealDays: customCount.days, weeks: customCount.weeks } : o
  }
  // A student comes onto the invoice with their Program as the dates give it (lib/program.js):
  // a short stay is Global ("TUITION FEE FOR GLOBAL PROGRAM"). The Program picker below changes it
  // for this invoice only.
  const entryFor = (s) => { const st = withProgram(s, calendar); return { student: st, opts: optsFor(st) } }
  const selectedIds = inputs.students.map((e) => e.student.id)

  // Expected end dates (lib/studentDates.js). A student who finishes before every quarter
  // this invoice is for is left off it: picking the family skips them, and changing the
  // quarters takes them off again. Ticking them in the list adds them by hand (`byHand`),
  // and then they stay. No amount, rate or pro-rating changes for this.
  const quarters = invoiceQuarters(inputs, calendar)
  // The student record as it is now: an invoice being copied or rebuilt holds the student as they were then.
  const current = (s) => students.find((x) => x.id === s.id) || s
  const endNote = (s, qs = quarters) => endOnInvoice(current(s), qs)
  const leftOff = (s, qs = quarters) => !!endNote(s, qs)?.out
  /** The students to keep when the quarters change to those of `next`. Those taken off are named in the note above the list. */
  const keptFor = (next, list = inputs.students) => {
    const qs = invoiceQuarters(next, calendar)
    const kept = list.filter((e) => e.byHand || !leftOff(e.student, qs))
    const gone = list.filter((e) => !kept.includes(e)).map((e) => e.student.family_id).filter(Boolean)
    if (gone.length) setDroppedFamilies((fs) => [...new Set([...fs, ...gone])])
    return kept
  }

  const toggleStudent = (s) => {
    if (selectedIds.includes(s.id)) set({ students: inputs.students.filter((e) => e.student.id !== s.id) })
    else {
      const entry = { ...entryFor(s), ...(leftOff(s) ? { byHand: true } : {}) }
      const fam = famById[s.family_id]
      set({ students: [...inputs.students, entry], lang: inputs.students.length === 0 && fam?.language ? fam.language : inputs.lang })
    }
  }
  // Someone with no student record (a family asking what the fees would be, a child who has not
  // been entered yet). They live on this invoice only: nothing is added to Students, the register
  // or the families. They are priced as a new student: a full Quarter 4 and the admission fee
  // (not on a trial day), both of which can be changed below like anyone else's.
  const addGuest = () => {
    const name = (guest?.name || '').trim()
    if (!name) return
    const s = {
      id: crypto.randomUUID(), guest: true, full_name: name, nickname: '', level: guest.level, program: guest.program,
      family_id: null, q4_full: true, is_new: true, guest_parent: (guest.parent || '').trim(), guest_email: (guest.email || '').trim(),
    }
    set({ students: [...inputs.students, { student: s, opts: optsFor(s) }] })
    // The next one is most likely a brother or sister: keep the parent, clear the name.
    setGuest({ ...guest, name: '' })
  }
  /** A family's children for this invoice: those billable, less anyone who finishes before its quarters. */
  const familyKids = (f) => students.filter((s) => s.family_id === f.id && isBillable(s) && !leftOff(s))
  const pickFamily = (f) => {
    // Children already on the invoice keep the options chosen for them; one added by hand stays.
    const kept = Object.fromEntries(inputs.students.map((e) => [e.student.id, e]))
    const handPicked = inputs.students.filter((e) => (e.byHand && e.student.family_id === f.id) || e.student.guest)
    const kids = familyKids(f)
    setLastFamily(f.id)
    setDroppedFamilies([]) // the invoice is now this family's
    set({ students: [...kids.map((s) => kept[s.id] || entryFor(s)), ...handPicked.filter((e) => !kids.some((s) => s.id === e.student.id))], lang: f.language || inputs.lang })
  }
  const pickInactiveFamily = async (f) => {
    const kids = students.filter((s) => s.family_id === f.id)
    if (!kids.length) return
    // Returning students go into the class that fits their birthday (last year's
    // level + 1 when there is no birthday) and pay a full-price Quarter 4.
    const placed = kids.map((s) => {
      if (onRoster(s)) return { level: s.level, why: '' }
      const g = suggestClass(s, students, fees.schoolYear)
      if (!g) return { level: nextLevel(s.level), why: t('placeNoDob') }
      const age = ageOf(s.dob)
      return { level: g.level, why: t(g.combined ? 'placeCombined' : 'placeByAge', { dob: s.dob, age: age ?? '?', group: g.yearGroup }) }
    })
    // Returning students come back pending: billable now, on the register once
    // the office marks them active. An expected end date that has gone by is cleared
    // (it would leave them off this invoice and the register); one still to come is kept
    // and named in the question. Their new-student checklist starts again (lib/onboarding.js).
    const today = todayISO()
    const reactivated = kids.map((s, i) => ({
      ...s, status: 'pending', active: false, q4_full: true, level: placed[i].level,
      ...(endDateOf(s) && endDateOf(s) < today ? { end_date: '' } : {}),
      onboarding: startedBy(me?.email, { returning: true }),
    }))
    const moves = reactivated.map((s, i) => `• ${s.nickname || s.full_name}: ${kids[i].level}${kids[i].level !== s.level ? ` → ${s.level}` : ''}${placed[i].why ? ` (${placed[i].why})` : ''}`
      + (endDateOf(kids[i]) && !endDateOf(s) ? `\n   ${t('returnEndClearedShort', { date: dayText(endDateOf(kids[i]), uiLang) })}` : '')
      + (endDateOf(s) ? `\n   ${t('returnEndKeptShort', { date: dayText(endDateOf(s), uiLang) })}` : '')).join('\n')
    if (!confirm(`${t('reactivateConfirm')}\n\n${moves}\n\n${t('placeCanChange')}`)) return
    setBusy(true)
    try {
      await db.students.saveMany(reactivated)
      await refresh()
      setDroppedFamilies([]) // the invoice is now this family's
      set({ students: reactivated.map(entryFor), lang: f.language || inputs.lang })
    } catch (e) { toast.error(e.message || String(e)) } finally { setBusy(false) }
  }
  const setStudentChoice = (studentId, patch) => {
    if (patch.level) levelPicked.current.add(studentId)
    set({ students: inputs.students.map((e) => {
      if (e.student.id !== studentId) return e
      const next = withStudentChoice(e, patch, fees)
      // Into or out of the Global Program, which has no admission fee: its box starts again.
      const global = (x) => x.student.program === 'global'
      return global(e) === global(next) ? next : { ...next, opts: { ...next.opts, newStudentFee: defaultNewStudentFee(next.student, inputs.plan) } }
    }) })
  }
  const setOpts = (id, patch) => set({ students: inputs.students.map((e) => (e.student.id === id ? { ...e, opts: { ...e.opts, ...patch } } : e)) })

  // Period or plan change: refresh day/month counts for everyone.
  const changePeriod = (periodId) => {
    // Paying by quarter, the period picks the quarters billed: Semester 2 ticks Quarters 3 and 4.
    if (inputs.plan === 'quarterly' && periodQuarters(periodId).length) return setQuarters(periodQuarters(periodId))
    const p = periodInfo(periodId, calendar)
    const next = { ...inputs, periodId }
    set({ periodId, students: keptFor(next).map((e) => ({ ...e, opts: { ...e.opts, mealDays: mealDaysFor(next, e.opts, calendar), transportMonths: periodId === 'custom' ? e.opts.transportMonths : p.months } })) })
  }
  const changePlan = (plan) => {
    // Plans that bill one quarter start on the quarter in progress.
    const periodId = PLAN_PERIOD_DEFAULT[plan] === 'q1' ? nowQuarter : PLAN_PERIOD_DEFAULT[plan] || inputs.periodId
    const billQuarters = plan === 'quarterly' ? [nowQuarter] : inputs.billQuarters
    const p = periodInfo(periodId, calendar)
    const next = { ...inputs, plan, periodId, billQuarters }
    // A trial day includes its meal. Leaving that plan ticks the meals again for those who have them.
    const mealsOn = (e) => (plan === 'trial' ? false : inputs.plan === 'trial' ? e.opts.meals || e.student.meals !== false : e.opts.meals)
    set({ plan, periodId, billQuarters, students: keptFor(next).map((e) => ({ ...e, opts: { ...e.opts, mealDays: mealDaysFor(next, e.opts, calendar), transportMonths: periodId === 'custom' ? e.opts.transportMonths : p.months, meals: mealsOn(e), newStudentFee: newStudentFeeForPlan(e, inputs.plan, plan) } })) })
  }
  // The quarters billed now, and the period they make (Quarters 2, 3 and 4; Semester 2; ...).
  // Meal days add up the quarters' days; transport months are the period's.
  const setQuarters = (next, list = inputs.students) => {
    if (!next.length) return
    const periodId = periodForQuarters(next)
    const months = periodInfo(periodId, calendar).months
    set({ billQuarters: next, periodId, students: keptFor({ ...inputs, billQuarters: next, periodId }, list).map((e) => ({ ...e, opts: { ...e.opts, mealDays: billedDays(next, e.opts, calendar), transportMonths: months } })) })
  }
  const toggleQuarter = (qid) => setQuarters(inputs.billQuarters.includes(qid) ? inputs.billQuarters.filter((x) => x !== qid) : [...inputs.billQuarters, qid].sort())
  // Prorate one quarter for a student by hand (days = null turns it off). Meal days
  // follow the prorated days for the quarters billed now.
  const prorateStudent = (e, qid, days) => {
    const prorate = { ...(e.opts.prorate || {}) }
    const attend = { ...(e.opts.attend || {}) }
    // Unticked by hand: the quarter is charged in full, meals too.
    if (days === null) { delete prorate[qid]; delete attend[qid] } else prorate[qid] = days
    const opts = { ...e.opts, prorate, attend }
    return { ...e, opts: { ...opts, mealDays: inputs.plan === 'quarterly' ? billedDays(inputs.billQuarters, opts, calendar) : opts.mealDays } }
  }
  const setProrate = (id, qid, days) => set({ students: inputs.students.map((e) => (e.student.id === id ? prorateStudent(e, qid, days) : e)) })
  const quarterNames = (ids) => periodInfo(ids.join('+'), calendar)[uiLang === 'vi' ? 'vi' : 'en']
  // The students with new dates on them: a ticked quarter nobody on the invoice is here for is
  // unticked (and said so); otherwise only the meal days of the quarters billed are counted again.
  const applyDated = (list, changed) => {
    const { quarters: next, dropped, added } = quartersAfterDates(inputs.billQuarters, list, calendar, changed)
    if (dropped.length) {
      toast.info(t('quartersUnticked', { quarters: quarterNames(dropped) }) + (added.length ? ` ${t('quartersTicked', { quarters: quarterNames(added) })}` : ''))
      return setQuarters(next, list)
    }
    set({ students: list.map((e) => ({ ...e, opts: { ...e.opts, mealDays: inputs.plan === 'quarterly' ? billedDays(inputs.billQuarters, e.opts, calendar) : e.opts.mealDays } })) })
  }
  // A first day or a last day for one student (lib/invoiceDates.js): the class days of the quarter
  // it cuts short are counted from the calendar in whole weeks. An empty patch counts them again.
  const setDates = (id, patch) => {
    const list = inputs.students.map((e) => (e.student.id === id ? { ...e, opts: withDates(e.opts, patch, calendar) } : e))
    applyDated(list, list.find((e) => e.student.id === id))
  }
  const prorateForAll = (from) => applyDated(inputs.students.map((e) => (e.student.id === from.student.id ? e
    : { ...e, opts: { ...e.opts, prorate: { ...(from.opts.prorate || {}) }, attend: { ...(from.opts.attend || {}) }, startOn: from.opts.startOn || '', endOn: from.opts.endOn || '' } })), from)
  // A custom period's two dates write its descriptions (the way the quarters' are written) and
  // count the meal days and the weeks. All of them can still be changed by hand afterwards.
  const setCustomDates = (patch) => {
    const from = patch.customFrom ?? inputs.customFrom
    const to = patch.customTo ?? inputs.customTo
    if (!from || !to || to < from) return set(patch)
    const r = rangeText(from, to)
    const { days, weeks } = customPeriod({ customFrom: from, customTo: to }, calendar)
    set({ ...patch, customRangeEn: r.en, customRangeVi: r.vi, students: inputs.students.map((e) => ({ ...e, opts: { ...e.opts, mealDays: days, weeks } })) })
  }

  const doc = useMemo(() => (fees && calendar ? buildDocument(inputs, fees, calendar) : null), [inputs, fees, calendar])
  const totals = doc ? docTotals(doc) : null

  // Gmail drafts are made from the invoice page that opens next.
  const create = async () => {
    if (!inputs.students.length) return
    if (editId && !confirm(t('confirmRebuild'))) return
    setBusy('create')
    try {
      // Same order as the invoice tables: priciest student first.
      const ordered = orderedStudents(inputs, fees)
      const names = ordered.map((e) => e.student.nickname || e.student.full_name).join(', ')
      const famIds = [...new Set(ordered.map((e) => e.student.family_id).filter(Boolean))]
      // People with no student record have no family either: the parent typed for them stands in.
      const guestParents = ordered.filter((e) => e.student.guest).map((e) => e.student.guest_parent).filter(Boolean)
      const famName = [...new Set([...famIds.map((id) => famById[id]?.name).filter(Boolean), ...guestParents])].join(' / ')
      const existing = editId ? await db.invoices.get(editId) : null
      if (existing && loadedKey.current !== contentKey(existing) && !confirm(CHANGED_ELSEWHERE[uiLang === 'vi' ? 'vi' : 'en'])) return
      // Bank and QR switched on the invoice page stay, unless "Cash only" has changed here since.
      const keepPay = existing?.doc?.flags && !!existing.inputs?.cashOnly === !!inputs.cashOnly
      const saveDoc = keepPay ? { ...doc, flags: { ...doc.flags, bank: !!existing.doc.flags.bank, qr: !!existing.doc.flags.qr } } : doc
      const paid = existing?.paid || 0
      const row = {
        ...(existing || {}),
        id: existing?.id,
        family_id: famIds[0] || null, family_name: famName,
        student_ids: ordered.filter((e) => !e.student.guest).map((e) => e.student.id), student_names: names,
        school_year: fees.schoolYear, lang: inputs.lang,
        period_label: inputs.lang === 'vi' ? doc.periodLabelVi : doc.periodLabelEn,
        // A new total changes what the payments add up to: 60M paid of a total rebuilt to 66M is partial.
        status: existing ? statusWithPayments(existing.status || 'draft', paid, totals.total) : 'draft',
        issue_date: existing?.issue_date || todayISO(),
        due_date: inputs.dueDate || smartDueDate(inputs, fees, existing?.issue_date || todayISO()),
        total: totals.total, paid,
        inputs, doc: saveDoc, notes: existing?.notes || '',
      }
      // Two people creating invoices at the same moment can be given the same number: the database
      // refuses the second, which then takes the next one.
      let saved
      for (let attempt = 0; ; attempt++) {
        const number = existing?.number || await db.nextNumber('invoice', fees.schoolYear)
        try { saved = await db.invoices.save({ ...row, number }); break }
        catch (e) { if (existing?.number || attempt >= 2 || !isDuplicate(e)) throw e }
      }
      // A year picked on this page is the student's year now: keep the record in step. The year an
      // older invoice was made with is left alone (the student may have moved up since).
      const moved = inputs.students.filter((e) => levelPicked.current.has(e.student.id))
        .map((e) => [students.find((s) => s.id === e.student.id), e.student.level]).filter(([rec, lvl]) => rec && lvl && rec.level !== lvl)
      // The invoice is saved by now: if a record cannot be, that is said, and pressing the button again must
      // not make a second invoice.
      try { if (moved.length) { for (const [rec, level] of moved) await db.students.patch(rec.id, { level }); await refresh() } }
      catch (e) { toast.error(e.message || String(e)) }
      navigate(`/invoices/${saved.id}`)
    } catch (e) { toast.error(e.message || String(e)) } finally { setBusy(false) }
  }

  if (loading || !fees || !calendar) return <Spinner />

  const needle = searchText(q).trim()
  const visible = students.filter((s) => showInactive || isBillable(s)).filter((s) => !needle || searchText(`${s.full_name} ${s.nickname} ${famById[s.family_id]?.name || ''}`).includes(needle))
    .sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || a.full_name.localeCompare(b.full_name))

  const quarterlyLike = inputs.plan === 'quarterly'
  const showTuitionOpts = !['staff', 'trial', 'none'].includes(inputs.plan)
  const autoDue = smartDueDate(inputs, fees, issueDate || todayISO())
  const yearQuarters = quartersOf(calendar)
  const yearStart = yearQuarters[0]?.start || ''
  const yearEnd = yearQuarters[yearQuarters.length - 1]?.end || ''
  const echo = (iso) => (iso ? <span className="mt-1 block text-xs text-slate-500">{dayEcho(iso, uiLang)}</span> : null)

  // Only for what the screen says; nothing below changes an amount.
  const vi = uiLang === 'vi'
  const link = 'text-left text-xs font-semibold text-pra-blue hover:underline'
  const pill = 'rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600 transition-colors hover:border-pra-blue hover:text-pra-blue'
  const tick = 'h-4 w-4 flex-none rounded border-slate-300 text-pra-blue focus:ring-pra-sky'
  const progName = (id) => { const p = PROGRAMS.find((x) => x.id === (id || 'regular')); return p ? (vi ? p.vi : p.en) : id }
  const planOption = PLAN_OPTIONS.find((p) => p.id === inputs.plan)
  const periodOption = PERIOD_OPTIONS.find((p) => p.id === inputs.periodId)
  const periodName = inputs.periodId === 'custom' ? ((vi ? inputs.customRangeVi : inputs.customRangeEn) || (vi ? periodOption.vi : periodOption.en))
    : periodOption ? (vi ? periodOption.vi : periodOption.en) : periodInfo(inputs.periodId, calendar)[vi ? 'vi' : 'en']
  // Why the automatic due date is the date it is. The rule itself is smartDueDate (lib/pricing.js):
  // the deadline of what is billed, or a week after the issue date once that has passed.
  const deadlines = fees.deadlines || {}
  const planDeadline = inputs.plan === 'earlyBird' ? deadlines.earlyBird : inputs.plan === 'standard' ? deadlines.standard
    : inputs.plan === 'quarterly' ? deadlines[QUARTER_IDS.find((k) => inputs.billQuarters.includes(k)) || 'q1']
      : inputs.plan === 'split' ? inputs.splits?.[inputs.billSplit ?? 0]?.due : ''
  const dueWhy = inputs.dueDate ? t('ibDueByHand') : planDeadline && planDeadline === autoDue ? t('dueAuto')
    : planDeadline ? t('ibDuePassed', { date: dayText(planDeadline, uiLang) }) : t('ibDueNoDeadline')
  const today = todayISO()
  const inProgress = yearQuarters.find((x) => x.start <= today && today <= x.end)?.id
  const pctSum = inputs.splits.reduce((s, x) => s + Number(x.pct || 0), 0)
  const langName = (l) => t(l === 'vi' ? 'ibLangVi' : 'ibLangEn')
  const saveLabel = busy === 'create' ? t('saving') : editId ? t('ibSaveChanges') : t('createInvoice')

  return (
    <div className="grid gap-6 pb-24 lg:grid-cols-[1fr_300px] lg:pb-0">
      <div className="space-y-5">
        <div>
          {editId && <Link to={`/invoices/${editId}`} className="mb-1 inline-flex items-center gap-0.5 text-xs font-semibold text-pra-blue hover:underline"><ChevronLeft size={14} />{t('ibBackToInvoice')}</Link>}
          <h1 className="text-2xl font-black text-slate-800">{editId ? t('ibChangeTitle', { number: sourceNumber }) : t('newInvoice')}</h1>
          {editId ? <p className="mt-0.5 text-sm text-slate-500">{t('ibChangeHint')}</p>
            : sourceNumber ? <p className="mt-0.5 text-sm text-slate-500">{t('ibCopyHint', { number: sourceNumber })}</p> : null}
        </div>
        {copied && <InvoiceCopyNote number={sourceNumber} inputs={inputs} cleared={copied.cleared} onPutBack={putBackItem}
          period={copied.period === periodKey(inputs) ? `${periodName}${inputs.plan === 'split' ? `, ${t('ibInstallment', { n: (inputs.billSplit ?? 0) + 1 })}` : ''}` : ''} />}

        {/* 1. Students */}
        <Card title={t('chooseStudents')} subtitle={t('selectFamilyHint')}>
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <SearchInput className="min-w-[12rem] flex-1" placeholder={t('search')} value={q} onChange={setQ} />
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-500 cursor-pointer select-none whitespace-nowrap">
              <input type="checkbox" className="h-3.5 w-3.5 rounded border-slate-300" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
              {t('showInactiveFamilies')}
            </label>
          </div>
          {(() => {
            const activeFamilies = families
              .filter((f) => students.some((s) => s.family_id === f.id && isBillable(s)))
              .filter((f) => !needle || searchText(f.name).includes(needle) || students.some((s) => s.family_id === f.id && searchText(`${s.full_name} ${s.nickname}`).includes(needle)))
              .sort((a, b) => a.name.localeCompare(b.name))
            const inactiveFamilies = showInactive ? families
              .filter((f) => !students.some((s) => s.family_id === f.id && isBillable(s)))
              .filter((f) => students.some((s) => s.family_id === f.id))
              .filter((f) => !needle || searchText(f.name).includes(needle) || students.some((s) => s.family_id === f.id && searchText(`${s.full_name} ${s.nickname}`).includes(needle)))
              .sort((a, b) => a.name.localeCompare(b.name)) : []
            // Children of the families being invoiced who finish before this invoice's quarters, and so are not on it:
            // the family picked last, those still on the invoice, and those a change of quarters took a child from
            // (on an invoice being changed or copied, that can be every child of the family).
            const shownFamilies = new Set([lastFamily, ...droppedFamilies, ...inputs.students.map((e) => e.student.family_id)].filter(Boolean))
            const notOn = students.filter((s) => shownFamilies.has(s.family_id) && isBillable(s) && leftOff(s) && !selectedIds.includes(s.id))
            return (
              <>
                {activeFamilies.length > 0 && (
                  <div className="mb-3">
                    <span className="label">{t('ibFamilies')}</span>
                    <div className="flex flex-wrap gap-1.5">
                      {activeFamilies.map((f) => {
                        const all = students.filter((s) => s.family_id === f.id && isBillable(s))
                        const kids = familyKids(f)
                        const allSelected = kids.length > 0 && kids.every((s) => selectedIds.includes(s.id))
                        return (
                          <button key={f.id} onClick={() => pickFamily(f)}
                            className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${allSelected ? 'border-pra-blue bg-pra-blue text-white' : kids.length ? 'border-slate-300 bg-white hover:border-pra-blue hover:text-pra-blue' : 'border-dashed border-slate-300 bg-white text-slate-400 hover:border-pra-blue'}`}
                            title={all.map((s) => `${s.nickname || s.full_name} (${s.level})${leftOff(s) ? `: ${t('endNotOnShort', { date: dayText(endNote(s).end, uiLang) })}` : ''}`).join(', ')}>
                            {f.name}
                            {kids.length > 1 && <span className="ml-1 opacity-60">×{kids.length}</span>}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
                {notOn.length > 0 && (
                  <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    {notOn.map((s) => <div key={s.id} className="font-semibold">{t('endNotOnInvoice', { name: s.nickname || s.full_name, date: dayText(endNote(s).end, uiLang) })}</div>)}
                    <div className="mt-0.5">{t('endTickToAdd')}</div>
                  </div>
                )}
                {inactiveFamilies.length > 0 && (
                  <div className="mb-3">
                    <span className="label">{t('inactive')}</span>
                    <div className="flex flex-wrap gap-1.5">
                      {inactiveFamilies.map((f) => {
                        const kids = students.filter((s) => s.family_id === f.id)
                        return (
                          <button key={f.id} onClick={() => pickInactiveFamily(f)} disabled={busy}
                            className="rounded-full border border-dashed border-amber-400 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 transition-colors hover:border-amber-500 hover:bg-amber-100 disabled:opacity-50"
                            title={kids.map((s) => `${s.nickname || s.full_name} (${s.level})`).join(', ')}>
                            <RotateCcw size={11} className="mr-1 inline" />
                            {f.name}
                            {kids.length > 1 && <span className="ml-1 opacity-60">×{kids.length}</span>}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </>
            )
          })()}
          <span className="label">{t('students')}</span>
          <div className="max-h-56 overflow-y-auto rounded-lg border border-slate-200">
            {visible.map((s) => {
              const ends = endNote(s)
              return (
                <label key={s.id} className={`flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-0.5 border-b border-slate-100 px-3 py-1.5 text-sm last:border-b-0 hover:bg-slate-50 ${selectedIds.includes(s.id) ? 'bg-sky-50' : ''} ${isPast(s) ? 'opacity-50' : ''}`}>
                  <input type="checkbox" checked={selectedIds.includes(s.id)} onChange={() => toggleStudent(s)} />
                  <span className="font-semibold">{s.full_name}</span>
                  {s.nickname && <span className="text-slate-500">({s.nickname})</span>}
                  {isPending(s) && <span className="chip bg-amber-100 text-amber-700 text-[10px]">{t('pending')}</span>}
                  {isPast(s) && <span className="chip bg-slate-100 text-slate-600 text-[10px]">{t('inactive')}</span>}
                  {ends && <span className="chip bg-amber-50 text-amber-800 text-[10px]">{t(ends.out && !selectedIds.includes(s.id) ? 'endNotOnShort' : 'endsOnShort', { date: dayText(ends.end, uiLang) })}</span>}
                  <span className="w-full pl-7 text-xs text-slate-500 sm:ml-auto sm:w-auto sm:pl-0">{s.level} · {progName(programOf(s, calendar)) || s.program} · {famById[s.family_id]?.name || '—'}</span>
                </label>
              )
            })}
            {visible.length === 0 && <div className="p-4 text-center text-sm text-slate-400">{needle ? t('ibNoMatch') : t('noData')}</div>}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-600">{t('ibOnInvoice')}:</span>
            {inputs.students.length === 0 && <span className="text-xs text-slate-400">{t('ibNobodyYet')}</span>}
            {inputs.students.map(({ student: s }) => (
              <span key={s.id} className="chip gap-1 bg-sky-100 pr-1.5 text-sky-900">
                {s.nickname || s.full_name}
                <button type="button" className="rounded-full p-0.5 hover:bg-sky-200" onClick={() => toggleStudent(s)} title={t('ibTakeOff')} aria-label={`${t('ibTakeOff')}: ${s.nickname || s.full_name}`}><X size={12} /></button>
              </span>
            ))}
          </div>
          {!guest
            ? <button type="button" className={`${link} mt-3`} onClick={() => setGuest({ name: '', level: 'Year 1', program: 'regular', parent: '', email: '' })}><Plus size={12} className="mr-0.5 inline" />{t('guestAdd')}</button>
            : (
              <div className="mt-3 rounded-lg border border-dashed border-slate-300 p-3">
                <div className="mb-2 text-sm font-semibold text-slate-700">{t('guestAdd')}</div>
                <p className="mb-2 text-xs text-slate-500">{t('guestHint')}</p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <Field label={t('guestName')}><TextInput value={guest.name} onChange={(v) => setGuest({ ...guest, name: v })} /></Field>
                  <Field label={t('levelForInvoice')}><Select value={guest.level} onChange={(v) => setGuest({ ...guest, level: v })} options={LEVELS.map((l) => ({ value: l, label: l }))} /></Field>
                  <Field label={t('programForInvoice')}><Select value={guest.program} onChange={(v) => setGuest({ ...guest, program: v })} options={PROGRAMS.map((p) => ({ value: p.id, label: uiLang === 'vi' ? p.vi : p.en }))} /></Field>
                  <Field label={t('guestParent')}><TextInput value={guest.parent} onChange={(v) => setGuest({ ...guest, parent: v })} /></Field>
                  <Field label={t('guestEmail')}><TextInput value={guest.email} onChange={(v) => setGuest({ ...guest, email: v })} /></Field>
                </div>
                <div className="mt-3 flex gap-2">
                  <button type="button" className="btn-secondary" disabled={!guest.name.trim()} onClick={addGuest}><Plus size={14} /> {t('guestAddToInvoice')}</button>
                  <button type="button" className="btn-ghost" onClick={() => setGuest(null)}>{t('close')}</button>
                </div>
              </div>
            )}
        </Card>

        {/* 2. Plan */}
        <Card title={t('choosePlan')}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('plan')}><Select value={inputs.plan} onChange={changePlan} options={PLAN_OPTIONS.map((p) => ({ value: p.id, label: uiLang === 'vi' ? p.vi : p.en }))} /></Field>
            <Field label={t('period')} hint={inputs.periodId === 'custom' ? '' : t(quarterlyLike ? 'ibPeriodHintQuarterly' : 'ibPeriodHintOther')}><Select value={inputs.periodId} onChange={changePeriod} options={[
              ...PERIOD_OPTIONS.map((p) => ({ value: p.id, label: uiLang === 'vi' ? p.vi : p.en })),
              // Other quarters ticked together (Quarters 2 and 3, ...) are listed while they are chosen.
              ...(PERIOD_OPTIONS.some((p) => p.id === inputs.periodId) ? [] : [{ value: inputs.periodId, label: periodInfo(inputs.periodId, calendar)[uiLang === 'vi' ? 'vi' : 'en'] }]),
            ]} /></Field>
          </div>
          {inputs.periodId === 'custom' && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <div className="mb-2 text-sm font-semibold text-slate-700">{t('ibCustomTitle')}</div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t('customFrom')}>
                  <input type="date" className="input" value={inputs.customFrom || ''} onChange={(e) => setCustomDates({ customFrom: e.target.value })} />
                  {echo(inputs.customFrom)}
                </Field>
                <Field label={t('customTo')}>
                  <input type="date" className="input" value={inputs.customTo || ''} min={inputs.customFrom || undefined} onChange={(e) => setCustomDates({ customTo: e.target.value })} />
                  {echo(inputs.customTo)}
                </Field>
                <p className={`-mt-1 text-xs sm:col-span-2 ${inputs.customFrom && inputs.customTo && !customCount ? 'font-semibold text-red-700' : 'text-slate-500'}`}>
                  {customCount ? t('customCounted', { days: customCount.days, weeks: t(customCount.weeks === 1 ? 'nWeeksOne' : 'nWeeks', { n: customCount.weeks }) })
                    : inputs.customFrom && inputs.customTo ? t('datesBackwards') : t('customDatesHint')}
                </p>
                <Field label={`${t('customRange')} (EN)`} hint={t('ibCustomRangeEgEn')}><TextInput value={inputs.customRangeEn} onChange={(v) => set({ customRangeEn: v })} /></Field>
                <Field label={`${t('customRange')} (VI)`} hint={t('ibCustomRangeEgVi')}><TextInput value={inputs.customRangeVi} onChange={(v) => set({ customRangeVi: v })} /></Field>
                <Field label={`${t('ibCustomName')} (EN)`} hint={t('ibCustomNameHintEn')}><TextInput value={inputs.customLabelEn} onChange={(v) => set({ customLabelEn: v })} /></Field>
                <Field label={`${t('ibCustomName')} (VI)`} hint={t('ibCustomNameHintVi')}><TextInput value={inputs.customLabelVi} onChange={(v) => set({ customLabelVi: v })} /></Field>
              </div>
            </div>
          )}
          {quarterlyLike && (
            <div className="mt-4">
              <span className="label">{t('quarters')}</span>
              <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                {calendar.quarters.map((qq) => {
                  const on = inputs.billQuarters.includes(qq.id)
                  return (
                    <label key={qq.id} className={`flex cursor-pointer select-none items-start gap-2 rounded-xl border px-3 py-2.5 transition-colors ${on ? 'border-pra-blue bg-sky-50 ring-1 ring-pra-blue' : 'border-slate-200 bg-white hover:border-slate-400'}`}>
                      <input type="checkbox" className={`${tick} mt-0.5`} checked={on} onChange={() => toggleQuarter(qq.id)} />
                      <span className="min-w-0">
                        <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm font-semibold text-slate-800">
                          {uiLang === 'vi' ? qq.vi : qq.en}
                          {qq.id === nowQuarter && <span className="chip bg-green-100 px-1.5 text-[10px] text-green-800">{t(inProgress === qq.id ? 'ibQuarterNow' : 'ibQuarterNext')}</span>}
                        </span>
                        {qq.start && qq.end && <span className="block text-xs text-slate-500">{qq.start.slice(0, 4) === qq.end.slice(0, 4) ? shortDate(qq.start, uiLang) : dayText(qq.start, uiLang)} – {dayText(qq.end, uiLang)}</span>}
                        <span className="block text-xs text-slate-500">{t('ibQuarterDue', { date: dayText(fees.deadlines[qq.id], uiLang) })}</span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>
          )}
          {inputs.plan === 'split' && (
            <div className="mt-4">
              <Field label={t('ibSplitBase')} className="mb-4 max-w-xs">
                <Select value={inputs.splitBase || 'earlyBird'} onChange={(v) => set({ splitBase: v })}
                  options={[{ value: 'earlyBird', label: t('ibSplitEarly') }, { value: 'standard', label: t('ibSplitStandard') }, { value: 'quarterly', label: t('ibSplitQuarterly') }]} />
              </Field>
              <span className="label">{t('splits')}</span>
              <p className="mb-2 text-xs text-slate-500">{t('ibSplitHint')}</p>
              <div className="space-y-2">
                {inputs.splits.map((s, i) => {
                  const on = inputs.billSplit === i
                  return (
                    <div key={i} className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border px-3 py-2 ${on ? 'border-pra-blue bg-sky-50 ring-1 ring-pra-blue' : 'border-slate-200'}`}>
                      <label className="inline-flex min-w-[11.5rem] cursor-pointer select-none items-center gap-2 text-sm font-semibold text-slate-800">
                        <input type="radio" name="billSplit" checked={on} onChange={() => set({ billSplit: i })} />
                        {t('ibInstallment', { n: i + 1 })}
                        {on && <span className="chip bg-pra-blue px-1.5 text-[10px] text-white">{t('ibBillThis')}</span>}
                      </label>
                      <span className="inline-flex items-center gap-1.5">
                        <NumberInput value={s.pct} onChange={(v) => set({ splits: inputs.splits.map((x, j) => (j === i ? { ...x, pct: v } : x)) })} style={{ width: 80 }} aria-label="%" />
                        <span className="text-sm text-slate-600">%</span>
                      </span>
                      <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t('due')}</span>
                        <input type="date" className="input" style={{ width: 170 }} value={s.due} onChange={(e) => set({ splits: inputs.splits.map((x, j) => (j === i ? { ...x, due: e.target.value } : x)) })} aria-label={t('dueDate')} />
                        <span className="text-xs text-slate-500">{dayEcho(s.due, uiLang)}</span>
                      </span>
                      <button className="btn-ghost ml-auto p-1 text-slate-400 hover:text-red-600" onClick={() => set({ splits: inputs.splits.filter((_, j) => j !== i), billSplit: 0 })} disabled={inputs.splits.length <= 1} title={t('delete')} aria-label={t('delete')}><Trash2 size={14} /></button>
                    </div>
                  )
                })}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <button className="btn-secondary" onClick={() => set({ splits: [...inputs.splits, { pct: 0, due: todayISO() }] })}><Plus size={14} /> {t('addInstallment')}</button>
                  <span className={`text-xs ${pctSum === 100 ? 'text-slate-500' : 'font-semibold text-amber-700'}`}>{pctSum === 100 ? t('ibSplitSumOk') : t('ibSplitSumOff', { n: pctSum })}</span>
                </div>
              </div>
            </div>
          )}
          <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <Field label={t('dueDate')}>
              <input type="date" className="input" value={inputs.dueDate || autoDue} onChange={(e) => set({ dueDate: e.target.value })} />
              <span className="mt-1 block text-xs text-slate-500"><span className="font-semibold text-slate-700">{dayEcho(inputs.dueDate || autoDue, uiLang)}</span> · {dueWhy}</span>
              <span className="mt-1.5 flex flex-wrap gap-1.5">
                {[7, 14].map((n) => <button key={n} type="button" className={pill} onClick={() => set({ dueDate: addDays(todayISO(), n) })}>{t('dueInDays', { n })}</button>)}
                {inputs.dueDate && <button type="button" className={pill} onClick={() => set({ dueDate: '' })}>{t('dueAutoReset')}</button>}
              </span>
            </Field>
            <Field label={t('invoiceLang')} hint={t('ibLangHint')}><Select value={inputs.lang} onChange={(v) => set({ lang: v })} options={[{ value: 'en', label: t('english') }, { value: 'vi', label: t('vietnamese') }]} /></Field>
            {inputs.students.length >= 2 && showTuitionOpts && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-slate-50 px-3 py-2.5 sm:col-span-2">
                <Checkbox checked={inputs.siblingDiscount} onChange={(v) => set({ siblingDiscount: v })} label={t('siblingDiscount')} />
                {inputs.siblingDiscount && (
                  <label className="inline-flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-slate-500">{t('discountStudent')}</span>
                    <Select value={inputs.siblingStudentId} onChange={(v) => set({ siblingStudentId: v })} style={{ width: 240 }}
                      options={[{ value: '', label: t('auto') }, ...inputs.students.map((e) => ({ value: e.student.id, label: studentDisplayName(e.student) }))]} />
                  </label>
                )}
              </div>
            )}
          </div>
        </Card>

        {/* 3. Per student */}
        {inputs.students.length > 0 && (
          <Card title={t('perStudent')}>
            <div className="space-y-4">
              {inputs.students.map(({ student: s, opts }) => {
                // No program = no tuition for this child: only meals, transport and other fees.
                const tuitionOpts = showTuitionOpts && hasProgram(s)
                const quarterly = quarterlyLike && hasProgram(s)
                // The full-year price the fee schedule gives this student: what a blank override stands for.
                const scheduleYear = annualTuition({ ...s, q4_full: opts.q4Full ?? defaultQ4Full(s) }, inputs.plan === 'split' ? (inputs.splitBase || 'earlyBird') : inputs.plan, fees)
                return (
                <div key={s.id} data-student-box className="rounded-xl border border-slate-200">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-t-xl border-b border-slate-200 bg-slate-50 px-4 py-2.5">
                    <span className="font-bold text-slate-800">{studentDisplayName(s)}</span>
                    <span className="text-xs text-slate-500">{s.level} · {progName(s.program)}</span>
                    {s.legacy && <span className="chip bg-purple-100 text-purple-800">legacy</span>}
                    {s.guest && <span className="chip bg-slate-200 text-slate-600">{t('guestChip')}</span>}
                    <button className="btn-ghost ml-auto !px-2 !py-1 text-xs text-slate-500 hover:text-red-600" onClick={() => toggleStudent(s)} title={t('ibTakeOff')}><X size={14} /> {t('ibRemove')}</button>
                  </div>
                  <div className="p-4">
                  {(() => {
                    // Finishes before some (or all) of the quarters billed: said here, amounts left as they are.
                    const ends = endNote(s)
                    return ends && (
                      <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                        {t(ends.out ? 'endOutOnInvoice' : 'endPartInvoice', { name: s.nickname || s.full_name, date: dayText(ends.end, uiLang), quarter: uiLang === 'vi' ? ends.first.vi : ends.first.en })}
                      </p>
                    )
                  })()}
                  {(() => {
                    // Started after a quarter that is ticked to bill had ended: more likely a slip.
                    const firstDay = (datesOk(opts) && opts.startOn) || String(s.start_date || '').slice(0, 10)
                    const before = quarterly ? quartersBeforeStart({ start_date: firstDay }, [], calendar) : []
                    const billed = before.filter((k) => inputs.billQuarters.includes(k))
                    if (!billed.length) return null
                    const args = { name: s.nickname || s.full_name, date: dayText(firstDay, uiLang) }
                    const named = quarterNames
                    return <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">{t('startBilledBefore', { ...args, quarters: named(billed) })}</p>
                  })()}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label={t('levelForInvoice')}>
                      <Select value={s.level} onChange={(v) => setStudentChoice(s.id, { level: v })}
                        options={[...(LEVELS.includes(s.level) ? [] : [{ value: s.level, label: s.level || '—' }]), ...LEVELS.map((l) => ({ value: l, label: l }))]} />
                      {(() => {
                        const g = suggestClass(s, students, fees.schoolYear)
                        if (!g || g.level === s.level) return null
                        return (
                          <button type="button" className="mt-1 text-left text-xs text-amber-700 hover:underline" onClick={() => setStudentChoice(s.id, { level: g.level })}>
                            {t('placeSuggest', { level: g.level, age: ageOf(s.dob) ?? '?' })}
                          </button>
                        )
                      })()}
                    </Field>
                    <Field label={t('programForInvoice')} hint={hasProgram(s) ? '' : t('noProgramHint')}>
                      <Select value={s.program || 'regular'} onChange={(v) => setStudentChoice(s.id, { program: v })}
                        options={PROGRAMS.map((p) => ({ value: p.id, label: uiLang === 'vi' ? p.vi : p.en }))} />
                    </Field>
                    {tuitionOpts && inputs.plan !== 'weekly' && (
                      <Field label={t('ibOverride')} hint={t('ibOverrideHint', { amount: fmt(scheduleYear) })}><MoneyInput value={opts.tuitionOverride} onChange={(v) => setOpts(s.id, { tuitionOverride: v })} allowBlank placeholder="—" /></Field>
                    )}
                    {inputs.plan === 'weekly' && (
                      <>
                        <Field label={t('weeks')}><NumberInput value={opts.weeks} onChange={(v) => setOpts(s.id, { weeks: v })} min={0} /></Field>
                        <Field label={t('ratePerWeek')}><MoneyInput value={opts.weeklyRate} onChange={(v) => setOpts(s.id, { weeklyRate: v })} /></Field>
                      </>
                    )}
                    {tuitionOpts && <Field label={t('extraDiscount')} hint={t('ibExtraDiscountHint')}><NumberInput value={opts.extraDiscountPct} onChange={(v) => setOpts(s.id, { extraDiscountPct: v })} min={0} max={100} /></Field>}
                    {inputs.plan === 'staff' && <Field label={t('staffMonths')}><NumberInput value={opts.staffMonths} onChange={(v) => setOpts(s.id, { staffMonths: v })} min={0} /></Field>}
                  </div>
                  {quarterly && (
                    <label className="mt-3 flex cursor-pointer select-none items-start gap-2 text-sm">
                      <input type="checkbox" className={`${tick} mt-0.5`} checked={!!(opts.q4Full ?? defaultQ4Full(s))} onChange={(e) => setOpts(s.id, { q4Full: e.target.checked })} />
                      <span>
                        <span className="font-semibold text-slate-700">{t('ibQ4Full')}</span>
                        <span className="block text-xs text-slate-500">{t(onRoster(s) ? 'ibQ4RosterHint' : 'ibQ4NewHint')}</span>
                      </span>
                    </label>
                  )}
                  {opts.upper && tuitionOpts && inputs.plan !== 'weekly' && (
                    <div className="mt-3 flex flex-col gap-2">
                      <Checkbox checked={opts.includePathway} onChange={(v) => setOpts(s.id, { includePathway: v })} label={t('includePathway')} />
                      <Checkbox checked={opts.includeAcellus} onChange={(v) => setOpts(s.id, { includeAcellus: v })} label={t('includeAcellus')} />
                    </div>
                  )}
                  {quarterly && (() => {
                    const rec = current(s)
                    const shares = dateShares(opts, calendar)
                    const cuts = shares.filter((c) => c.cut)
                    const dated = !!(opts.startOn || opts.endOn)
                    const hasDays = Object.keys(opts.prorate || {}).length > 0
                    // The dates on the student record, offered when they fall inside the year.
                    const recStart = String(rec.start_date || '').slice(0, 10)
                    const recEnd = endDateOf(rec) || ''
                    const offerStart = recStart && recStart > yearStart && recStart <= yearEnd && recStart !== opts.startOn
                    const offerEnd = recEnd && recEnd >= yearStart && recEnd < yearEnd && recEnd !== opts.endOn
                    const qName = (id) => { const qq = calendar.quarters.find((x) => x.id === id); return uiLang === 'vi' ? qq?.vi : qq?.en }
                    // The box stays shut until it is needed: opened by hand, something set in it, or the
                    // record has a start or an end date inside a quarter this invoice bills.
                    const billedNow = yearQuarters.filter((x) => inputs.billQuarters.includes(x.id))
                    const offered = (offerStart && billedNow.some((x) => x.start < recStart && recStart <= x.end)) || (offerEnd && billedNow.some((x) => x.start <= recEnd && recEnd < x.end))
                    const byHandOpen = prorateOpen.has(s.id)
                    const setOpen = (on) => setProrateOpen((cur) => { const n = new Set(cur); if (on) n.add(s.id); else n.delete(s.id); return n })
                    if (!dated && !hasDays && !offered && !byHandOpen) {
                      return (
                        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-dashed border-slate-300 px-3 py-2">
                          <span className="text-sm font-semibold text-slate-700">{t('proratedQuarters')}</span>
                          <span className="text-xs text-slate-500">{t('ibProrateNone')}</span>
                          <button type="button" className={`${link} ml-auto`} onClick={() => setOpen(true)}>{t('ibProrateOpen')}</button>
                        </div>
                      )
                    }
                    return (
                    <div className="mt-4 rounded-lg border border-dashed border-slate-300 p-3">
                      <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <span className="text-sm font-semibold text-slate-700">{t('proratedQuarters')}</span>
                        <span className="text-xs text-slate-500">{t('proratedHint')}</span>
                        <span className="ml-auto flex flex-wrap gap-x-3">
                          {inputs.students.length > 1 && (hasDays || dated) && (
                            <button type="button" className={link} onClick={() => prorateForAll({ student: s, opts })}>{t('sameForAll')}</button>
                          )}
                          {byHandOpen && !dated && !hasDays && !offered && <button type="button" className={link} onClick={() => setOpen(false)}>{t('ibProrateHide')}</button>}
                        </span>
                      </div>
                      <div className="mb-2 grid gap-3 sm:grid-cols-2">
                        <Field label={t('prorateFirstDay')}>
                          <input type="date" className="input" value={opts.startOn || ''} onChange={(e) => setDates(s.id, { startOn: e.target.value })} />
                          {echo(opts.startOn)}
                          {offerStart && <button type="button" className={`${link} mt-1 block`} onClick={() => setDates(s.id, { startOn: recStart })}>{t('prorateUseStart', { date: dayEcho(recStart, uiLang) })}</button>}
                        </Field>
                        <Field label={t('prorateLastDay')}>
                          <input type="date" className="input" value={opts.endOn || ''} min={opts.startOn || undefined} onChange={(e) => setDates(s.id, { endOn: e.target.value })} />
                          {echo(opts.endOn)}
                          {offerEnd && <button type="button" className={`${link} mt-1 block`} onClick={() => setDates(s.id, { endOn: recEnd })}>{t('prorateUseEnd', { date: dayEcho(recEnd, uiLang) })}</button>}
                        </Field>
                      </div>
                      {!dated && <p className="mb-2 text-xs text-slate-500">{t('prorateDatesHint')}</p>}
                      {dated && (
                        <div className="mb-2 rounded-lg bg-sky-50 px-3 py-2 text-xs text-slate-700 ring-1 ring-sky-100">
                          {!datesOk(opts) ? <div className="font-semibold text-red-700">{t('datesBackwards')}</div>
                            : cuts.length === 0 ? <div>{t('prorateNoCut')}</div>
                              : cuts.map((c) => (
                                <div key={c.id}>
                                  <span className="font-semibold">{qName(c.id)}:</span>{' '}
                                  {t('prorateCounted', { days: c.days, full: c.full, weeks: t(c.weeks === 1 ? 'nWeeksOne' : 'nWeeks', { n: c.weeks }), from: dayEchoShort(c.from, uiLang), to: dayEchoShort(c.to, uiLang) })}
                                  {c.attended !== c.days && ` ${t('prorateMeals', { n: c.attended })}`}
                                  {!inputs.billQuarters.includes(c.id) && (
                                    <div className="font-semibold text-amber-800">
                                      {t('prorateNotBilled', { quarter: qName(c.id) })}{' '}
                                      <button type="button" className="text-pra-blue underline" onClick={() => toggleQuarter(c.id)}>{t('prorateTick', { quarter: qName(c.id) })}</button>
                                    </div>
                                  )}
                                </div>
                              ))}
                          <button type="button" className="mt-1 font-semibold text-pra-blue hover:underline" onClick={() => setDates(s.id, { startOn: '', endOn: '' })}>{t('prorateClear')}</button>
                        </div>
                      )}
                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                        {calendar.quarters.map((qq) => {
                          const full = quarterDays(calendar, qq.id)
                          const on = opts.prorate?.[qq.id] !== undefined
                          const c = cuts.find((x) => x.id === qq.id)
                          return (
                            <div key={qq.id} className={`rounded-lg px-2.5 py-2 ${on ? 'bg-amber-50 ring-1 ring-amber-200' : 'bg-slate-50'}`}>
                              <Checkbox checked={on} onChange={(v) => setProrate(s.id, qq.id, v ? full : null)} label={`${uiLang === 'vi' ? qq.vi : qq.en} · ${t('prorated')}`} className="text-xs font-semibold" />
                              {on && (
                                <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-600">
                                  <NumberInput value={opts.prorate[qq.id]} onChange={(v) => setProrate(s.id, qq.id, v === '' ? '' : Math.min(full, Math.max(0, v)))} min={0} max={full} className="input !w-16 !py-1 text-right text-xs" aria-label={t('prorateDays')} />
                                  <span>{t('ofDays', { n: full })}</span>
                                </div>
                              )}
                              {c && Number(opts.prorate?.[qq.id]) !== c.days && (
                                <button type="button" className="mt-1 block text-left text-[11px] font-semibold text-pra-blue hover:underline" onClick={() => setDates(s.id, {})}>{t('prorateByHand', { n: c.days })}</button>
                              )}
                            </div>
                          )
                        })}
                      </div>
                      <details className="mt-2 text-xs text-slate-500">
                        <summary className="cursor-pointer font-semibold text-pra-blue">{t('prorateHow')}</summary>
                        <ul className="mt-1 list-disc space-y-0.5 pl-5">
                          {['prorateHow1', 'prorateHow2', 'prorateHow3', 'prorateHow4', 'prorateHow5', 'prorateHow6'].map((k) => <li key={k}>{t(k)}</li>)}
                        </ul>
                        <a className="mt-1 inline-block font-semibold text-pra-blue hover:underline" href="#/handbook/fees?s=proration" target="_blank" rel="noreferrer">{t('prorateHowMore')}</a>
                      </details>
                    </div>
                    )
                  })()}
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-lg bg-slate-50 p-3">
                      <Checkbox checked={opts.meals} onChange={(v) => setOpts(s.id, { meals: v, mealRate: mealRateFor(s.level, s.program, fees) })} label={t('meals')} className="font-semibold" />
                      {opts.meals && (
                        <>
                          <div className="mt-2 grid grid-cols-2 gap-2">
                            <Field label={t('mealDays')}><NumberInput value={opts.mealDays} onChange={(v) => setOpts(s.id, { mealDays: v })} min={0} /></Field>
                            <Field label={t('ratePerDay')}><MoneyInput value={opts.mealRate} onChange={(v) => setOpts(s.id, { mealRate: v })} /></Field>
                          </div>
                          <p className="mt-2 text-right text-xs text-slate-500">= <span className="font-semibold tabular-nums text-slate-700">{fmt((Number(opts.mealDays) || 0) * (Number(opts.mealRate) || 0))}</span></p>
                        </>
                      )}
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3">
                      <Checkbox checked={opts.transport} onChange={(v) => setOpts(s.id, { transport: v })} label={t('transport')} className="font-semibold" />
                      {opts.transport && (
                        <>
                          <div className="mt-2 grid grid-cols-2 gap-2">
                            <Field label={t('zone')} className="col-span-2">
                              <Select value={String(opts.transportRate)} onChange={(v) => setOpts(s.id, { transportRate: Number(v) })}
                                options={[
                                  { value: String(fees.transport.hoiAn), label: `${vi ? 'Hội An' : 'Hoi An'} (${fmt(fees.transport.hoiAn)})` },
                                  { value: String(fees.transport.vinhDien), label: `${vi ? 'Vĩnh Điện' : 'Vinh Dien'} (${fmt(fees.transport.vinhDien)})` },
                                  { value: String(fees.transport.daNang), label: `${vi ? 'Đà Nẵng' : 'Da Nang'} (${fmt(fees.transport.daNang)})` },
                                  ...([fees.transport.hoiAn, fees.transport.vinhDien, fees.transport.daNang].includes(opts.transportRate) ? [] : [{ value: String(opts.transportRate), label: t('ibZoneOther', { amount: fmt(opts.transportRate) }) }]),
                                ]} />
                            </Field>
                            <Field label={t('months')}><NumberInput value={opts.transportMonths} onChange={(v) => setOpts(s.id, { transportMonths: v })} min={0} /></Field>
                            <Field label={t('ratePerMonth')}><MoneyInput value={opts.transportRate} onChange={(v) => setOpts(s.id, { transportRate: v })} /></Field>
                          </div>
                          <p className="mt-2 text-right text-xs text-slate-500">= <span className="font-semibold tabular-nums text-slate-700">{fmt((Number(opts.transportMonths) || 0) * (Number(opts.transportRate) || 0))}</span></p>
                        </>
                      )}
                    </div>
                    <div className="space-y-2 rounded-lg bg-slate-50 p-3">
                      <div className="text-sm font-semibold text-slate-800">{t('ibOtherFees')}</div>
                      {inputs.plan !== 'staff' && <Checkbox checked={opts.newStudentFee} onChange={(v) => setOpts(s.id, { newStudentFee: v })} label={`${t('newStudentFee')} (${fmt(fees.newStudentFee)})`} />}
                      <Field label={t('trialDays')} hint={t('ibPerDay', { amount: fmt(fees.trialDay) })}><NumberInput value={trialDaysShown(inputs.plan, opts.trialDays)} onChange={(v) => setOpts(s.id, { trialDays: v })} min={0} max={3} /></Field>
                    </div>
                  </div>
                  </div>
                </div>
                )
              })}
            </div>
          </Card>
        )}

        {/* 4. Deductions + notes */}
        <Card title={t('extras')}>
          <span className="label">{t('deductions')}</span>
          {inputs.deductions.length === 0 && <p className="mb-2 text-xs text-slate-500">{t('ibDeductionsNone')}</p>}
          <div className="space-y-2">
            {inputs.deductions.length > 0 && (
              <div className="flex gap-2 text-xs text-slate-500">
                <span className="flex-1">{t('ibDeductionWhat')}</span>
                <span className="w-[180px] text-right">{t('ibAmountVnd')}</span>
                <span className="w-[30px]" />
              </div>
            )}
            {inputs.deductions.map((d, i) => (
              <div key={i} className="flex gap-2">
                <TextInput value={d.label} onChange={(v) => set({ deductions: inputs.deductions.map((x, j) => (j === i ? { ...x, label: v } : x)) })} placeholder={uiLang === 'vi' ? 'Đã chuyển khoản ngày 28/07' : 'Already transferred on July 28'} aria-label={t('ibDeductionWhat')} />
                <MoneyInput value={d.amount} onChange={(v) => set({ deductions: inputs.deductions.map((x, j) => (j === i ? { ...x, amount: v } : x)) })} className="max-w-[180px]" aria-label={t('ibAmountVnd')} />
                <button className="btn-ghost p-1 text-slate-400 hover:text-red-600" onClick={() => set({ deductions: inputs.deductions.filter((_, j) => j !== i) })} title={t('delete')} aria-label={t('delete')}><Trash2 size={14} /></button>
              </div>
            ))}
            <button className="btn-secondary" onClick={() => set({ deductions: [...inputs.deductions, { label: '', amount: 0 }] })}><Plus size={14} /> {t('addDeduction')}</button>
          </div>
          <div className="mt-5">
            <span className="label">{t('extraNotes')}</span>
            {inputs.extraNotes.map((n, i) => (
              <div key={i} className="mb-2 flex gap-2">
                <TextInput value={n} onChange={(v) => set({ extraNotes: inputs.extraNotes.map((x, j) => (j === i ? v : x)) })} aria-label={t('extraNotes')} />
                <button className="btn-ghost p-1 text-slate-400 hover:text-red-600" onClick={() => set({ extraNotes: inputs.extraNotes.filter((_, j) => j !== i) })} title={t('delete')} aria-label={t('delete')}><Trash2 size={14} /></button>
              </div>
            ))}
            <button className="btn-secondary" onClick={() => set({ extraNotes: [...inputs.extraNotes, ''] })}><Plus size={14} /> {t('ibAddNote')}</button>
          </div>
          <div className="mt-5 border-t border-slate-100 pt-4">
            <span className="label">{t('ibOnPrinted')}</span>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <Checkbox checked={inputs.cashOnly} onChange={(v) => set({ cashOnly: v })} label={t('cashOnly')} />
              <Checkbox checked={inputs.flags?.forceMajeure ?? true} onChange={(v) => set({ flags: { ...inputs.flags, forceMajeure: v } })} label={t('showFM')} />
            </div>
          </div>
        </Card>
      </div>

      {/* Live summary */}
      <aside className="lg:sticky lg:top-[calc(var(--header-h,57px)+1.5rem)] self-start">
        <Card title={t('ibSummary')}>
          {inputs.students.length === 0 && <p className="rounded-lg border border-dashed border-slate-300 px-3 py-4 text-center text-xs text-slate-500">{t('ibSummaryEmpty')}</p>}
          {totals && inputs.students.length > 0 && (
            <div className="text-sm">
              <div className="font-semibold text-slate-800">{inputs.students.map((e) => e.student.nickname || e.student.full_name).join(', ')}</div>
              <div className="text-xs text-slate-500">{planOption ? (vi ? planOption.vi : planOption.en) : inputs.plan} · {periodName}</div>
              <div className="mt-3 space-y-1 border-t border-slate-200 pt-3">
                {totals.lines.map((l, i) => <div key={i} className="flex justify-between gap-3"><span className="text-slate-600">{l.label}</span><span className="tabular-nums">{fmt(l.amount)}</span></div>)}
                {doc.deductions.length > 0 && <div className="flex justify-between gap-3 border-t border-dashed border-slate-200 pt-1 text-slate-500"><span>{t('ibSubtotal')}</span><span className="tabular-nums">{fmt(totals.subtotal)}</span></div>}
                {doc.deductions.map((d) => <div key={d.id} className="flex justify-between gap-3 text-red-600"><span>{d.label || t('deductions')}</span><span className="tabular-nums">-{fmt(d.amount)}</span></div>)}
              </div>
              {inputs.lang !== uiLang && <p className="mt-1 text-[11px] text-slate-400">{t('ibLinesIn', { lang: langName(inputs.lang) })}</p>}
              <div className="mt-3 flex items-baseline justify-between gap-3 border-t border-slate-300 pt-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t('ibTotalDue')}</span>
                <span className="text-xl font-black tabular-nums text-slate-900">{fmt(totals.total)}</span>
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-3 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-bold text-red-700"><span>{t('dueDate')}</span><span>{dayEcho(inputs.dueDate || autoDue, uiLang)}</span></div>
              <div className="mt-2 text-xs text-slate-500">{t('ibInvoiceIn', { lang: langName(inputs.lang) })}</div>
            </div>
          )}
          <button className="btn-green mt-4 w-full justify-center" disabled={!inputs.students.length || !!busy} onClick={create}>
            {saveLabel} <ChevronRight size={16} />
          </button>
        </Card>
      </aside>

      {/* On a narrow screen the card above is at the very bottom: the total and the button stay in reach here. */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-slate-200 bg-white/95 px-4 py-2.5 shadow-[0_-4px_12px_rgba(15,23,42,0.06)] backdrop-blur lg:hidden print:hidden">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{t('ibTotalDue')}</div>
          <div className="text-lg font-black leading-tight tabular-nums text-slate-900">{totals && inputs.students.length ? fmt(totals.total) : '—'}</div>
        </div>
        <button className="btn-green" disabled={!inputs.students.length || !!busy} onClick={create}>{saveLabel} <ChevronRight size={16} /></button>
      </div>
    </div>
  )
}
