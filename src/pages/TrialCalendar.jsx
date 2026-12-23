import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Footprints, Flag, Copy, Check, CalendarDays, Trash2, AlertTriangle, LoaderCircle, ExternalLink } from 'lucide-react'
import { useT } from '../lib/i18n'
import { useData } from '../lib/DataContext'
import { useAuth } from '../lib/AuthContext'
import { useToast } from '../lib/toast'
import { todayIso } from '../lib/attendanceSummary'
import { noClassDays, dayText } from '../lib/studentDates'
import { normalizeSchedule } from '../lib/schedule'
import { useOffDays } from '../lib/eca'
import { trialLine, trialOf, trialNote, trialOutcome, trialStarted, trialMarks, trialMailState, canRemoveTrial, schoolDays, addSchoolDays } from '../lib/trial'
import { isPending } from '../lib/studentRecords'
import { callName } from '../lib/supplyCheck'
import { db } from '../lib/db'
import { monthOf, shiftMonth, addDays, monthWeeks, shortName, toneOf, calendarEntries, byClass, comingText } from '../lib/trialCalendar'
import { flagDaysOf, useTrialTemplate } from '../lib/trialMail'
import { TrialMailChip } from '../components/students/TrialEmail'
import { Card, Checkbox, Empty, Field, Modal, PageHeader, Spinner, TextInput } from '../components/ui'

// How far ahead "Coming up" looks.
const AHEAD_DAYS = 183
// Any Monday, for the names of the weekdays over the columns.
const A_MONDAY = '2026-11-23'

const dayLabel = (iso, lang, opts = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(`${iso}T00:00:00`).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB', opts)

/** What became of a finished trial, for the hover text (lib/trial.js trialOutcome). */
const OUTCOME_WORDS = { joined: 'trialRecordJoined', not_joined: 'trialRecordNotJoined', left: 'trialRecordLeft' }
// A child who did not join, or has left, is grey whatever their class.
const GREY = 'bg-slate-100 text-slate-500 ring-slate-200'

/**
 * One child on the calendar: their name in their class's colour; trial days with footprints, a first
 * day with a flag. A trial that ended with the child enrolling has a tick; one who did not join, or
 * has left since, is grey. A trial opens its card (`onOpen`); a first day opens the student.
 */
function Entry({ e, t, lang, mine, onOpen }) {
  const tr = e.kind === 'trial' ? trialOf(e.s) : null
  const done = e.kind === 'trial' && e.outcome && e.outcome !== 'trial'
  const grey = done && e.outcome !== 'joined'
  const title = [e.s.full_name, e.s.level, tr ? `${t('tcTrialWord')}: ${trialLine(tr, lang)}` : t('tcStartWord'), e.note, done && t(OUTCOME_WORDS[e.outcome])].filter(Boolean).join(' · ')
  const cls = `flex min-w-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-left text-xs font-semibold ring-1 hover:brightness-95 ${grey ? GREY : toneOf(e.cls.key)} ${e.kind === 'start' ? 'border border-dashed border-current !ring-0' : ''} ${mine ? '!ring-2 !ring-pra-blue' : ''}`
  const inner = (<>
    {e.kind === 'trial' ? <Footprints size={11} className="flex-none" /> : <Flag size={11} className="flex-none" />}
    <span className={`truncate ${grey ? 'font-medium' : ''}`}>{shortName(e.s)}</span>
    {e.day && e.day.of > 1 && <span className="flex-none font-normal opacity-70">{e.day.n}/{e.day.of}</span>}
    {done && e.outcome === 'joined' && <Check size={11} strokeWidth={3} className="flex-none" aria-label={t('trialRecordJoined')} />}
  </>)
  if (e.kind === 'trial') return <button type="button" title={title} className={cls} onClick={() => onOpen(e.s)}>{inner}</button>
  return <Link to={`/students?student=${e.s.id}`} title={title} className={cls}>{inner}</Link>
}

/**
 * One child's trial, opened from the calendar (1 December 2026, Bowen: a clean, easy way to take a
 * child off the trial calendar without removing them as a Pending student). Everyone sees the trial
 * days, the time or note, the register on those days and what became of it. The office can also
 * Change dates and Remove trial days: removing clears only the trial days (and their note), so the
 * child stays Pending with their family, lead, forms and checklist. It is offered before the first
 * trial day, or after it while the register has no present or late mark (lib/trial.js canRemoveTrial);
 * a trial the child came to stays as the record (Bowen, 30 Nov 2026).
 */
function TrialCard({ s, closed, onClose }) {
  const { t, lang } = useT()
  const toast = useToast()
  const data = useData()
  const { isOffice } = useAuth()
  const today = todayIso()
  const tr = trialOf(s)
  const name = callName(s) || s.full_name
  const pending = isPending(s)
  const started = trialStarted(s, today)
  const outcome = trialOutcome(s)
  const [marks, setMarks] = useState(null)
  const [mode, setMode] = useState('view') // 'view' | 'edit' | 'remove'
  const [form, setForm] = useState(() => ({ from: tr.from, to: tr.to, note: trialNote(s) }))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!started) return
    let live = true
    db.attendance.list({ student_id: s.id }).then((rows) => { if (live) setMarks(trialMarks(tr, rows)) }).catch(() => {})
    return () => { live = false }
  }, [s.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const removable = isOffice && pending && canRemoveTrial(s, marks, today)
  const length = schoolDays(tr.from, tr.to)
  const marksText = marks && (marks.marked
    ? t('trialMarksLine', { list: ['present', 'late', 'absent'].filter((k) => marks[k]).map((k) => `${marks[k]} ${t(k).toLowerCase()}`).join(', ') })
    : t('trialMarksNone'))
  const flagDays = flagDaysOf(useTrialTemplate(isOffice))
  const mail = isOffice ? trialMailState(s, { today, flagDays }) : null

  // The dates being typed: moving the first day keeps the trial's length, as in the student window.
  const formTr = form.from ? { from: form.from, to: form.to && form.to >= form.from ? form.to : form.from } : null
  const formBad = !!form.from && !!form.to && form.to < form.from
  const formClosed = []
  if (formTr) for (let d = formTr.from; d <= formTr.to; d = addDays(d, 1)) if (closed.has(d) && schoolDays(d, d)) formClosed.push(d) // weekdays only: a holiday's weekend is no trial day
  const setFrom = (v) => { if (v) setForm((f) => ({ ...f, from: v, to: addSchoolDays(v, schoolDays(f.from, f.to && f.to >= f.from ? f.to : f.from)) })) }

  const write = async (fields, message) => {
    setBusy(true)
    setError('')
    try {
      await db.students.patch(s.id, fields)
      await data.refresh(true)
      toast(message)
      onClose()
    } catch (e) { setError(e.message || String(e)) } finally { setBusy(false) }
  }
  const saveDates = () => (formTr && !formBad) && write({ trial_from: formTr.from, trial_to: formTr.to, trial_note: form.note.trim() || null }, t('studentSaved', { name }))
  const remove = () => write({ trial_from: null, trial_to: null, trial_note: null }, t('tcRemoved', { name }))

  const footer = mode === 'edit' ? (<>
    <button type="button" className="btn-secondary" disabled={busy} onClick={() => { setMode('view'); setForm({ from: tr.from, to: tr.to, note: trialNote(s) }) }}>{t('cancel')}</button>
    <button type="button" className="btn-primary" disabled={busy || !formTr || formBad} onClick={saveDates}>{busy ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}{t('tcSaveDates')}</button>
  </>) : mode === 'remove' ? (<>
    <button type="button" className="btn-secondary" disabled={busy} onClick={() => setMode('view')}>{t('tcKeep')}</button>
    <button type="button" className="btn-primary !bg-red-600 hover:!bg-red-700" disabled={busy} onClick={remove}>{busy ? <LoaderCircle size={16} className="animate-spin" /> : <Trash2 size={16} />}{t('tcRemoveYes')}</button>
  </>) : (<>
    <Link to={`/students?student=${s.id}`} className="btn-ghost mr-auto text-xs"><ExternalLink size={14} />{t('tcOpenStudent')}</Link>
    {isOffice && <button type="button" className="btn-secondary" onClick={() => setMode('edit')}><CalendarDays size={16} />{t('tcChangeDates')}</button>}
    {removable && <button type="button" className="btn-secondary !text-red-700 hover:!border-red-300" onClick={() => setMode('remove')}><Trash2 size={16} />{t('tcRemove')}</button>}
  </>)

  return (
    <Modal open onClose={busy ? undefined : onClose} title={s.full_name} subtitle={[s.level, pending ? t('pending') : t(OUTCOME_WORDS[outcome] || 'pending')].filter(Boolean).join(' · ')} footer={footer}>
      <div className="space-y-3 text-sm">
        <div className="rounded-lg border border-teal-200 bg-teal-50/60 px-3 py-2.5">
          <div className="flex items-center gap-1.5 font-semibold text-teal-900">
            <Footprints size={15} className="flex-none text-teal-600" />
            {t(length === 1 ? 'trialOneSchoolDay' : 'trialSchoolDays', { n: length, dates: trialLine(tr, lang) })}
          </div>
          <div className="mt-1 space-y-0.5 text-xs text-slate-600">
            {trialNote(s) && <p>{trialNote(s)}</p>}
            {marksText && <p>{marksText}</p>}
            {mail && <p><TrialMailChip m={mail} /></p>}
          </div>
        </div>

        {mode === 'edit' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('trialFrom')}><TextInput type="date" value={form.from} onChange={setFrom} /></Field>
            <Field label={t('trialTo')}><TextInput type="date" value={form.to || ''} min={form.from} onChange={(v) => setForm((f) => ({ ...f, to: v || f.from }))} /></Field>
            <Field label={t('trialNoteLabel')} className="sm:col-span-2" hint={t('trialNoteHint')}>
              <TextInput value={form.note} onChange={(v) => setForm((f) => ({ ...f, note: v }))} placeholder={t('trialNotePlaceholder')} />
            </Field>
            <div className="space-y-0.5 text-xs sm:col-span-2">
              {formBad ? <p className="font-semibold text-red-600">{t('trialEndBeforeStart')}</p>
                : formTr && <p className="font-semibold text-teal-800">{t(schoolDays(formTr.from, formTr.to) === 1 ? 'trialOneSchoolDay' : 'trialSchoolDays', { n: schoolDays(formTr.from, formTr.to), dates: trialLine(formTr, lang) })}</p>}
              {formClosed.length > 0 && <p className="flex items-center gap-1 font-semibold text-amber-700"><AlertTriangle size={13} className="flex-none" />{t('trialClosedDays', { dates: formClosed.map((d) => dayText(d, lang)).join(', ') })}</p>}
              {started && <p className="text-slate-500">{t('trialCorrectHint')}</p>}
            </div>
          </div>
        )}

        {mode === 'remove' && (
          <p className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-amber-900">
            <AlertTriangle size={16} className="mt-0.5 flex-none text-amber-600" />
            <span>{t('tcRemoveConfirm', { name, dates: trialLine(tr, lang) })}</span>
          </p>
        )}

        {mode === 'view' && isOffice && pending && started && marks && (
          <p className="text-xs text-slate-500">{removable ? t('tcNoShow', { name }) : t('tcKeptAttended', { name })}</p>
        )}
        {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 font-semibold text-red-700">{error}</p>}
      </div>
    </Modal>
  )
}

export default function TrialCalendar() {
  const { t, lang } = useT()
  const toast = useToast()
  const data = useData()
  const { isOffice, myYearGroups } = useAuth()
  const offDays = useOffDays()
  const today = todayIso()
  const [month, setMonth] = useState(() => monthOf(today))
  const [starts, setStarts] = useState(true)
  const [card, setCard] = useState(null) // the trial child whose card is open

  const schedule = useMemo(() => normalizeSchedule(data.schedule), [data.schedule])
  const closed = useMemo(() => noClassDays(data.calendar), [data.calendar])
  const weeks = useMemo(() => monthWeeks(month), [month])
  const monthFrom = weeks[0].find(Boolean)
  const monthTo = [...weeks[weeks.length - 1]].reverse().find(Boolean)
  const inMonth = useMemo(() => calendarEntries(data.students, { from: monthFrom, to: monthTo, today, closed, starts, schedule }), [data.students, monthFrom, monthTo, today, closed, starts, schedule])
  // Coming up (and Copy for email) lists only trials still to happen: Pending students, as before.
  const ahead = useMemo(() => calendarEntries(data.students, { from: today, to: addDays(today, AHEAD_DAYS), today, closed, starts, records: false, schedule }), [data.students, today, closed, starts, schedule])
  const comingDays = Object.keys(ahead).sort()

  if (data.loading) return <Spinner />

  // The name of a closed day, from the academic calendar on the website when it has one.
  const closedName = (iso) => {
    const ev = (offDays || []).find((e) => iso >= e.iso && iso <= (e.end || e.iso))
    return ev ? (lang === 'vi' ? ev.vi || ev.en : ev.en) : t('tcClosed')
  }
  // A teacher's own classes are outlined (every class for the head teacher and the office).
  const mine = (s) => !isOffice && !!myYearGroups && myYearGroups.includes(s.level)
  const whenWord = (iso) => (iso === today ? t('today') : iso === addDays(today, 1) ? t('tcTomorrow') : '')
  const usedClasses = (schedule.classes || []).filter((c) => Object.values(inMonth).some((list) => list.some((e) => e.cls.key === c.key)))

  const copy = async () => {
    const text = comingText(comingDays, ahead, {
      title: t('tcEmailTitle'),
      label: (iso) => dayLabel(iso, lang, { weekday: 'long', day: 'numeric', month: 'long' }),
      words: { trial: t('tcTrialWord'), start: t('tcStartWord') },
    })
    try { await navigator.clipboard.writeText(text); toast(t('tcCopied')) } catch { toast.error(t('tcCopyFailed')) }
  }

  return (
    <div className="space-y-5">
      <PageHeader title={t('tcNav')} subtitle={t('tcSubtitle')}>
        <Checkbox checked={starts} onChange={setStarts} label={t('tcShowStarts')} className="px-1" />
      </PageHeader>

      <Card className="!p-0">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-3">
          <button type="button" className="btn-ghost px-2" onClick={() => setMonth(shiftMonth(month, -1))} aria-label={t('tcPrev')} title={t('tcPrev')}><ChevronLeft size={18} /></button>
          <h2 className="min-w-[10rem] text-center text-base font-bold capitalize text-slate-800">{dayLabel(`${month}-01`, lang, { month: 'long', year: 'numeric' })}</h2>
          <button type="button" className="btn-ghost px-2" onClick={() => setMonth(shiftMonth(month, 1))} aria-label={t('tcNext')} title={t('tcNext')}><ChevronRight size={18} /></button>
          {month !== monthOf(today) && <button type="button" className="btn-ghost text-xs" onClick={() => setMonth(monthOf(today))}>{t('today')}</button>}
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            {usedClasses.map((c) => <span key={c.key} className={`chip !text-[11px] ring-1 ${toneOf(c.key)}`}>{c.name}</span>)}
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="grid min-w-[36rem] grid-cols-5">
            {weeks[0].map((_, i) => (
              <div key={i} className="border-b border-slate-100 bg-slate-50/60 px-2 py-1.5 text-xs font-semibold capitalize text-slate-500">
                {dayLabel(addDays(A_MONDAY, i), lang, { weekday: 'long' })}
              </div>
            ))}
            {weeks.flat().map((iso, i) => {
              if (!iso) return <div key={`x${i}`} className="min-h-[5.5rem] border-b border-r border-slate-100 bg-slate-50/40" />
              const off = closed.has(iso)
              const list = inMonth[iso] || []
              return (
                <div key={iso} className={`min-h-[5.5rem] border-b border-r border-slate-100 p-1.5 ${off ? 'bg-slate-100/80' : ''} ${iso === today ? 'outline outline-2 -outline-offset-2 outline-pra-blue' : ''}`}>
                  <div className="mb-1 flex items-baseline gap-1.5">
                    <span className={`text-xs font-bold ${iso === today ? 'text-pra-blue' : off ? 'text-slate-400' : 'text-slate-600'}`}>{Number(iso.slice(8))}</span>
                    {off && <span className="truncate text-[11px] text-slate-400" title={closedName(iso)}>{closedName(iso)}</span>}
                  </div>
                  <div className="flex flex-col gap-0.5">
                    {list.map((e) => <Entry key={`${e.s.id}-${e.kind}`} e={e} t={t} lang={lang} mine={mine(e.s)} onOpen={setCard} />)}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </Card>

      <Card title={t('tcComingUp')} subtitle={t('tcComingHint')}
        actions={isOffice && comingDays.length > 0 ? <button type="button" className="btn-secondary text-xs" onClick={copy} title={t('tcCopyHint')}><Copy size={14} /> {t('tcCopy')}</button> : null}>
        {comingDays.length === 0 ? <Empty text={t('tcNothing')} /> : (
          <ul className="divide-y divide-slate-100">
            {comingDays.map((iso) => (
              <li key={iso} className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:gap-4">
                <div className="w-40 flex-none">
                  <button type="button" className="text-left text-sm font-bold capitalize text-slate-800 hover:text-pra-blue" onClick={() => setMonth(monthOf(iso))}>{dayLabel(iso, lang, { weekday: 'long', day: 'numeric', month: 'short' })}</button>
                  {whenWord(iso) && <span className="ml-1.5 chip bg-teal-600 !text-[11px] text-white">{whenWord(iso)}</span>}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  {byClass(ahead[iso]).map((g) => (
                    <div key={g.cls.key} className="flex flex-wrap items-center gap-1.5 text-sm">
                      <span className={`chip !text-[11px] ring-1 ${toneOf(g.cls.key)}`}>{g.cls.name}</span>
                      {g.items.map((e) => {
                        const inner = (<>
                          {shortName(e.s)}
                          <span className="text-xs text-slate-400"> ({[e.kind === 'trial' ? t('tcTrialWord') : t('tcStartWord'), e.day && e.day.of > 1 ? t('tcDayOf', e.day) : '', e.note].filter(Boolean).join(', ')})</span>
                        </>)
                        const look = `text-left text-slate-700 hover:text-pra-blue hover:underline ${mine(e.s) ? 'font-bold' : ''}`
                        return e.kind === 'trial'
                          ? <button key={`${e.s.id}-${e.kind}`} type="button" className={look} title={e.s.full_name} onClick={() => setCard(e.s)}>{inner}</button>
                          : <Link key={`${e.s.id}-${e.kind}`} to={`/students?student=${e.s.id}`} className={look} title={e.s.full_name}>{inner}</Link>
                      })}
                    </div>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {card && <TrialCard key={card.id} s={card} closed={closed} onClose={() => setCard(null)} />}
    </div>
  )
}
