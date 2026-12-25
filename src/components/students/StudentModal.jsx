import { Fragment, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { rememberStudent } from '../../lib/quickFind'
import { allergyText } from '../../lib/allergies'
import { Link } from 'react-router-dom'
import { Camera, Crop, RotateCcw, Trash2, AlertTriangle, Mail, Phone, ClipboardCheck, Sprout, History, Footprints, Pencil, UserRound, Users, CalendarDays, Receipt, FolderOpen, FileText, Plus, DoorOpen } from 'lucide-react'
import { LEVELS, PROGRAMS } from '../../lib/fees'
import { suggestClass } from '../../lib/placement'
import { guessFirstName } from '../../lib/names'
import { photoSrc } from '../../lib/report/photo'
import { nextStudentCode, codeTakenBy, normalizeCode } from '../../lib/studentIds'
import { ageOf, STATUSES, statusOf, withStatus, partialFrom, DEFAULT_PARTIAL_FROM, endDateOf, startsLater, changedFields, contactsOf } from '../../lib/studentRecords'
import { quartersOf, currentQuarter, dayText, noClassDays } from '../../lib/studentDates'
import { programInfo, programReason, DATED_PROGRAMS } from '../../lib/program'
import { trialOf, nextSchoolDay, addSchoolDays, schoolDays, trialLine, trialNote, trialOutcome, trialStarted, trialMarks, trialHistoryOf, canRemoveTrial } from '../../lib/trial'
import { onChecklist, onboardingOf, startedBy, startChecklist, checklistFor, formFor, ChecklistSetupError } from '../../lib/onboarding'
import { todayIso } from '../../lib/leads'
import { db } from '../../lib/db'
import { bannedNow } from '../../lib/pickups'
import { periodText } from '../../lib/invoiceStatus'
import { fmt } from '../../lib/money'
import { classForYearGroup } from '../../lib/schedule'
import { useData } from '../../lib/DataContext'
import { Field, TextInput, Select, Checkbox, Modal, StatusChip } from '../ui'
import { StudentTrips } from '../attendance/Trips'
import EmailSlip from '../EmailSlip'
import NewStudentChecklist from './NewStudentChecklist'
import StudentDocuments from './StudentDocuments'
import PhotoFramer from './PhotoFramer'
import LearnLoginLine from '../learn/LearnLoginLine'
import PastReports from '../report/PastReports'
import Face from './Face'
import StudentHeader from './StudentHeader'

const telOf = (phone) => `tel:${String(phone).replace(/[^\d+]/g, '')}`
const RELATIONS = ['mother', 'father', 'guardian', 'other']
const relationWord = (relation, t) => { const r = String(relation || '').toLowerCase(); return RELATIONS.includes(r) ? t(r) : relation || '' }

function Section({ title, children }) {
  return (
    <fieldset className="border-t border-slate-100 pt-4 first:border-0 first:pt-0">
      <legend className="mb-3 text-xs font-bold uppercase tracking-wider text-pra-navy">{title}</legend>
      {children}
    </fieldset>
  )
}

// The parts down the left side, or along the top on a phone; the window keeps one height while moving between them.
const LAYOUT = 'grid gap-x-7 gap-y-4 sm:min-h-[calc(100vh-20rem)] sm:grid-cols-[11.5rem_minmax(0,1fr)]'
function PartNav({ parts, part, onPick, label }) {
  return (
    <nav aria-label={label} className="sticky top-0 z-10 -mx-5 -mt-4 flex gap-1 self-start overflow-x-auto border-b border-slate-100 bg-white px-5 py-2 sm:mx-0 sm:mt-0 sm:flex-col sm:overflow-visible sm:border-0 sm:p-0">
      {parts.map(([id, Icon, name, n]) => (
        <button key={id} type="button" aria-current={part === id ? 'true' : undefined} onClick={() => onPick(id)}
          className={`flex flex-none items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-pra-sky ${part === id ? 'bg-sky-100 text-pra-navy' : 'text-slate-600 hover:bg-slate-100'}`}>
          <Icon size={16} className={`flex-none ${part === id ? 'text-pra-blue' : 'text-slate-400'}`} /> {name}
          {n > 0 && <span className="ml-auto rounded-full bg-amber-100 px-1.5 text-xs tabular-nums text-amber-800">{n}</span>}
        </button>
      ))}
    </nav>
  )
}

/**
 * Add / edit a student (office accounts), or a read-only summary for teachers.
 * `onSave(row, opened)` and `onDelete(row)` return promises; the modal stays open on error.
 * `checklist` = { ctx, me, onChanged } shows the new-student checklist (office accounts).
 * The window has parts (Overview, Family, Dates and trial, ...). All of them are one form and stay in the page
 * while another is shown, so nothing typed is lost by moving between them; a new student has them one under the other.
 * `openAt` = { part, field } the part to open at, and the box to stand on (Short-term's "last day", say).
 * `onOpenStudent(s)` opens a brother or sister, `onEditFamily(f)` the family's window on top of this one.
 */
export default function StudentModal({ value, onClose, onSave, onDelete, students, families, schoolYear, calendar, canEdit, checklist, onError, openAt, onOpenStudent, onEditFamily, t, lang }) {
  const [s, setS] = useState(value)
  // The row as saved: ticks on the checklist are written straight away, apart from Save.
  const [saved, setSaved] = useState(value)
  // The student as in the list when the window opened (`value` may hold trial days not saved yet): Save
  // writes only what differs from it, so what a colleague changes meanwhile stays.
  const [opened, setOpened] = useState(() => students.find((x) => x.id === value.id) || null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { rememberStudent(value?.id) }, [value?.id]) // quick find lists the last ones opened
  const set = (k) => (v) => setS((cur) => ({ ...cur, [k]: v }))
  const isNew = !s.id
  const me = checklist?.me
  // After a write from the checklist: keep what it changed, and the rest of the form as typed.
  // The parts of the window. Documents and Reports are read when they are first opened, and kept.
  const { schedule } = useData()
  const [part, setPart] = useState(openAt?.part || 'overview')
  const [seen, setSeen] = useState(() => new Set([openAt?.part]))
  const root = useRef(null)
  const goTo = (id) => {
    setPart(id)
    setSeen((cur) => new Set([...cur, id]))
    const box = root.current?.closest('.overflow-y-auto')
    if (box) box.scrollTop = 0
  }
  useEffect(() => {
    const el = openAt?.field && document.querySelector(`[role=dialog] [data-field="${openAt.field}"]`)
    if (el) { el.scrollIntoView({ block: 'center' }); el.focus({ preventScroll: true }) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // What the form held when it opened, for "Unsaved changes": trial days filled in by Book trial days count as a change.
  const [base, setBase] = useState(() => (value.id ? { ...value, trial_from: opened?.trial_from, trial_to: opened?.trial_to } : value))
  const dirty = canEdit && Object.keys(changedFields(s, base)).length > 0
  const mayLeave = () => !dirty || confirm(t('stDiscard', { name: s.nickname || s.full_name || t('student') }))
  const leave = (fn) => { if (mayLeave()) fn() }
  // A link to another page (an invoice, the form) asks first when something is not saved.
  const guardLinks = (e) => {
    const a = e.target.closest?.('a[href]')
    if (!a || a.target === '_blank' || /^(mailto|tel):/.test(a.getAttribute('href')) || mayLeave()) return
    e.preventDefault(); e.stopPropagation()
  }
  const onChecklistSaved = (row) => {
    if (!row) return
    const written = { onboarding: row.onboarding, ...('lead_id' in row ? { lead_id: row.lead_id } : {}) }
    setSaved((cur) => ({ ...cur, ...row }))
    setS((cur) => ({ ...cur, ...written }))
    setOpened((cur) => cur && { ...cur, ...written })
    setBase((cur) => ({ ...cur, ...written }))
  }
  // A past student brought back (To-Do #38): an expected end date that has gone by is cleared,
  // or it would keep them off the register and the invoices; one still to come is kept, and the
  // window asks. Their checklist starts again: ticks from an earlier time do not count.
  const wasPast = statusOf(value) === 'inactive'
  const changeStatus = (v) => setS((cur) => {
    const next = withStatus(cur, v)
    if (!wasPast) return next
    if (v === 'inactive') return { ...next, end_date: value.end_date ?? '', onboarding: value.onboarding ?? null }
    const oldEnd = endDateOf(value)
    return { ...next, ...(oldEnd && oldEnd < todayIso() ? { end_date: '' } : {}), onboarding: startedBy(me?.email, { returning: true }) }
  })
  const startTracking = async () => {
    try { onChecklistSaved(await startChecklist(db, saved, me?.email)); await checklist?.onChanged?.() } catch (e) { onError?.(e instanceof ChecklistSetupError ? t('checklistSetup') : e.message) }
  }
  // Trial days (lib/trial.js): a Pending student booked to try some days in class; the status stays
  // 'pending', with trial days. Since 30 November 2026 (Bowen) the days are a record kept on the
  // student whatever the status: the Status menu never touches them (it used to offer Trial beside
  // Pending, and choosing Pending wiped the days), and the Trial days box shows them for Enrolled and
  // Past students too. Only Remove trial days takes them off, and only before the first trial day (or
  // days booked in this window and not saved yet), or for a Pending student the register never marked
  // present or late on them (1 Dec 2026, lib/trial.js canRemoveTrial); otherwise they can be corrected,
  // not removed. Moving the first day keeps the trial's length; an emptied date box is ignored.
  const trialLength = (cur) => { const tr = trialOf(cur); return tr ? schoolDays(tr.from, tr.to) : 1 }
  const pickStatus = (v) => changeStatus(v)
  const bookTrial = () => setS((cur) => ({ ...cur, trial_from: nextSchoolDay(), trial_to: nextSchoolDay() }))
  // An Enrolled or Past student's trial is shown as a line; Correct the dates opens the boxes.
  const [trialEdit, setTrialEdit] = useState(false)
  const savedTrial = trialOf(value)
  const cancelTrial = () => {
    if (savedTrial && !confirm(t('trialCancelConfirm', { dates: trialLine(savedTrial, lang) }))) return
    setS((cur) => ({ ...cur, trial_from: '', trial_to: '', ...(cur.trial_note ? { trial_note: '' } : {}) }))
    setTrialEdit(false)
  }
  const setTrialFrom = (v) => { if (v) setS((cur) => ({ ...cur, trial_from: v, trial_to: addSchoolDays(v, trialLength(cur)) })) }
  const setTrialTo = (v) => setS((cur) => ({ ...cur, trial_to: v || cur.trial_from }))
  // The register on the trial days, once the saved trial has started (read when the window opens).
  const [marks, setMarks] = useState(null)
  useEffect(() => {
    if (!value.id || !savedTrial || !trialStarted(value, todayIso())) return
    let live = true
    db.attendance.list({ student_id: value.id }).then((rows) => { if (live) setMarks(trialMarks(savedTrial, rows)) }).catch(() => {})
    return () => { live = false }
  }, [value.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const canCancelTrial = !savedTrial || canRemoveTrial(value, marks, todayIso())
  const marksText = marks && (marks.marked
    ? t('trialMarksLine', { list: ['present', 'late', 'absent'].filter((k) => marks[k]).map((k) => `${marks[k]} ${t(k).toLowerCase()}`).join(', ') })
    : t('trialMarksNone'))
  const OUTCOME_WORDS = { joined: 'trialRecordJoined', not_joined: 'trialRecordNotJoined', left: 'trialRecordLeft' }
  // Trial days moved or taken off earlier (supabase/updates-2026-11-30-trial-history.sql), as one line.
  const trialHistoryText = (() => {
    const list = trialHistoryOf(value)
    return list.length ? t('trialHistoryLine', { list: list.map((h) => `${trialLine(h, lang)} (${t(h.change === 'removed' ? 'trialHistRemoved' : 'trialHistMoved', { date: h.on ? dayText(h.on, lang) : '' }).trim()})`).join(', ') }) : ''
  })()
  // New students: the class follows the birthday until someone picks a class by hand.
  const [levelTouched, setLevelTouched] = useState(false)
  const [levelAuto, setLevelAuto] = useState(false)
  const setDob = (dob) => {
    const g = isNew && !levelTouched ? suggestClass({ ...s, dob }, students, schoolYear) : null
    setS((cur) => ({ ...cur, dob, ...(g ? { level: g.level } : {}) }))
    setLevelAuto(!!g)
  }
  const status = statusOf(s)
  const taken = codeTakenBy(students, s.student_code, s.id)
  const fam = families.find((f) => f.id === s.family_id)
  const programName = (id) => { const p = PROGRAMS.find((x) => x.id === id); return p ? (lang === 'vi' ? p.vi : p.en) : id }
  // Expected end date (lib/studentDates.js): shortcuts to the end of each quarter in the calendar.
  const end = endDateOf(s)
  const quarters = quartersOf(calendar)
  const thisQuarter = currentQuarter(calendar)
  const endsThisQuarter = !!end && status === 'active' && !!thisQuarter && end <= thisQuarter.end
  const endBeforeStart = !!end && !!s.start_date && end < String(s.start_date).slice(0, 10)
  // Regular or Global from the dates (lib/program.js, 11 December 2026): with a start date and an
  // expected end date the dates decide, so the menu offers the two as one choice and says why.
  const prog = programInfo(s, calendar)
  const programLabel = (p) => (lang === 'vi' ? p.vi : p.en)
  const programChoices = prog.fromDates
    ? [{ value: s.program || 'regular', label: `${programName(prog.program)} · ${lang === 'vi' ? 'theo ngày học' : 'from the dates'}` },
      ...PROGRAMS.filter((p) => !DATED_PROGRAMS.includes(p.id)).map((p) => ({ value: p.id, label: programLabel(p) }))]
    : PROGRAMS.map((p) => ({ value: p.id, label: programLabel(p) }))
  const programHint = prog.fromDates ? programReason(prog, lang)
    : DATED_PROGRAMS.includes(prog.saved) && !(s.start_date && end) ? (lang === 'vi' ? 'Khi có đủ ngày bắt đầu và ngày kết thúc, Regular hay Global sẽ theo ngày học.' : 'Once both dates are in, the dates decide Regular or Global.') : undefined
  // Coming back from Past, not saved yet: say what happened to the end date.
  const backFromPast = wasPast && status !== 'inactive'
  const oldEnd = endDateOf(value)
  // New students get an S number; one typed by hand in another form is pointed out.
  const codeNotS = !!s.student_code && !/^S\d+$/.test(normalizeCode(s.student_code)) && (isNew || (status === 'pending' && !onboardingOf(s)?.returning))
  const showChecklist = canEdit && !isNew && !!checklist && onChecklist(s)
  const lead = s.lead_id ? (checklist?.ctx?.leads || []).find((l) => l.id === s.lead_id) : null
  const trial = trialOf(s)
  const trialBad = !!s.trial_from && !!s.trial_to && s.trial_to < s.trial_from
  // A Pending student's trial is booked and moved in the boxes; anyone else's is a record line.
  const trialEditing = status === 'pending' || trialEdit
  const outcome = trialOutcome(s)
  // Trial days on which PRA is closed (the calendar's holidays): pointed out, not blocked.
  const closedTrialDays = (() => {
    if (!trial || trialBad || status !== 'pending') return []
    const off = noClassDays(calendar)
    const out = []
    for (const d = new Date(`${trial.from}T00:00:00`); ; d.setDate(d.getDate() + 1)) {
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      if (iso > trial.to || out.length > 30) break
      if (d.getDay() !== 0 && d.getDay() !== 6 && off.has(iso)) out.push(iso)
    }
    return out
  })()

  const save = async (e) => {
    e?.preventDefault()
    if (!s.full_name.trim() || taken || trialBad) return
    setBusy(true)
    const row = { ...s, full_name: s.full_name.trim(), student_code: normalizeCode(s.student_code) || null }
    // first_name needs supabase/updates-2026-09-15-legal-names.sql; leave it out until someone types one.
    if (!(row.first_name || '').trim() && !('first_name' in value)) delete row.first_name
    // Likewise partial_from (supabase/updates-2026-09-22-partial-day.sql): only sent once someone sets it.
    if (!partialFrom(row) && !('partial_from' in value)) delete row.partial_from
    // And the trial days (supabase/updates-2026-10-26-trial-students.sql).
    if (!trialOf(row) && !('trial_from' in value)) { delete row.trial_from; delete row.trial_to }
    // And the trial's time or note (supabase/updates-2026-11-18-trial-email.sql).
    if (!trialNote(row) && !('trial_note' in value)) delete row.trial_note
    try { await onSave(row, opened) } finally { setBusy(false) }
  }
  // The photo is framed on the face before it is kept (PhotoFramer, lib/studentPhoto.js): a picture
  // from the computer, a website form's photo (Documents > Use as student photo) or the photo already
  // there. `from` goes into photo_from with it.
  const [framing, setFraming] = useState(null) // { source, from }
  const pickPhoto = (file) => setFraming({ source: file, from: 'file' })
  // A photo from a website form is framed again from the whole form picture, not from the square kept.
  const frameAgain = () => {
    const path = String(s.photo_from || '').match(/^(?:auto|form):(.+)$/)?.[1]
    const kept = photoSrc(s.photo)
    if (!path) return setFraming({ source: kept, from: s.photo_from === 'removed' || !s.photo_from ? 'file' : s.photo_from })
    setFraming({ source: () => db.enrollments.fileUrls([path]).then((u) => u[path] || kept, () => kept), from: `form:${path}` })
  }
  const framed = (photo) => { setS((cur) => ({ ...cur, photo, photo_from: framing.from })); setFraming(null) }
  const removePhoto = () => setS((cur) => ({ ...cur, photo: '', photo_from: 'removed' }))
  const photoFromForm = !!s.photo && String(s.photo_from || '').startsWith('auto:')
  const age = ageOf(s.dob)
  const kids = students.filter((k) => fam && k.family_id === fam.id)
  const siblings = kids.filter((k) => k.id !== s.id)
  const contacts = (fam ? contactsOf(fam, kids) : contactsOf({}, [s])).filter((c) => c.name || c.email || c.phone)
  const homeroom = schedule && classForYearGroup(schedule, s.level)?.homeroom
  // Who must not collect the child stands under the name (office accounts; the list itself is on Authorized pickups).
  const [banned, setBanned] = useState([])
  const savedId = value.id
  useEffect(() => {
    if (!canEdit || !savedId) return undefined
    let alive = true
    db.pickups.forStudent(savedId).then((rows) => { if (alive) setBanned(bannedNow(rows, todayIso())) }).catch(() => { if (alive) setBanned(null) }) // null: could not be read, and the window says so
    return () => { alive = false }
  }, [canEdit, savedId])
  const header = (extra) => <StudentHeader s={s} fam={fam} kids={kids} homeroom={homeroom} banned={banned} t={t} lang={lang} {...extra} />
  const siblingList = siblings.length > 0 && (
    <Section title={t('stSiblings')}>
      <div className="flex flex-wrap gap-2">
        {siblings.map((k) => (
          <button key={k.id} type="button" onClick={() => leave(() => onOpenStudent?.(k))}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 py-1.5 pl-1.5 pr-3 text-left text-sm hover:border-pra-blue focus-visible:ring-2 focus-visible:ring-pra-sky">
            <Face student={k} size={32} />
            <span><span className="block font-semibold text-slate-800">{k.nickname || k.full_name}</span><span className="block text-xs text-slate-500">{[k.level, t(statusOf(k) === 'active' ? 'enrolled' : statusOf(k) === 'pending' ? 'pending' : 'past')].filter(Boolean).join(' · ')}</span></span>
          </button>
        ))}
      </div>
    </Section>
  )

  if (!canEdit) {
    const row = (label, v) => v ? <div className="flex gap-3 py-2 text-sm"><span className="w-36 flex-none text-slate-500">{label}</span><span className="min-w-0 break-words text-slate-800">{v}</span></div> : null
    const parts = [['overview', UserRound, t('stOverview')], ['family', Users, t('stFamilyPart')], ['dates', CalendarDays, t('stDatesPart')], ['reports', FileText, t('stReportsPart')]]
    const current = parts.some(([id]) => id === part) ? part : 'overview'
    return (
      <Modal open wide onClose={onClose} title={header()} footer={<button className="btn-secondary" onClick={onClose}>{t('close')}</button>}>
        <div ref={root} className={LAYOUT}>
          <PartNav parts={parts} part={current} onPick={goTo} label={t('stParts')} />
          <div className="min-w-0 space-y-5">
            {current === 'overview' && (<>
              <div className="divide-y divide-slate-100">
                {row(t('legalFirstName'), (s.first_name || '').trim() || guessFirstName(s.full_name, s.nickname))}
                {row(t('classGroup'), s.class_group)}
                {row(t('program'), programName(prog.program))}
                {row(t('allergies'), allergyText(s.allergies) && <span className="font-semibold text-red-700">{s.allergies}</span>)}
                {row(t('dob'), s.dob && `${dayText(s.dob, lang)}${age != null ? ` · ${t('stYears', { n: age })}` : ''}`)}
                {row(t('nationality'), s.nationality)}
              </div>
              {/* The PRA Learn login, for the student's teachers (LearnLoginLine shows nothing to anyone else). */}
              <LearnLoginLine student={s} framed />
            </>)}
            {current === 'family' && (<>
              <div className="divide-y divide-slate-100">
                {row(t('family'), fam?.name)}
                {/* As in the heading, which leaves them out on a phone: the family's contacts, or the student's own. */}
                {contacts.map((c, i) => <Fragment key={i}>{row(c.name || relationWord(c.relation, t) || t('contacts'), <span className="flex flex-col gap-0.5">
                  {c.name && c.relation && <span className="text-xs text-slate-500">{relationWord(c.relation, t)}</span>}
                  {c.email && <a className="break-all text-pra-blue hover:underline" href={`mailto:${c.email}`}>{c.email}</a>}
                  {c.phone && <a className="text-pra-blue hover:underline" href={telOf(c.phone)}>{c.phone}</a>}
                </span>)}</Fragment>)}
              </div>
              {!contacts.length && <p className="text-sm text-slate-500">{t('stNoContact')}</p>}
              {siblingList}
            </>)}
            {current === 'dates' && (<>
              <div className="divide-y divide-slate-100">
                {row(t('startDate'), s.start_date && dayText(String(s.start_date).slice(0, 10), lang))}
                {row(t('endDate'), end && <span className={endsThisQuarter ? 'font-semibold text-sky-800' : ''}>{dayText(end, lang)}{endsThisQuarter ? ` · ${t('endsThisQuarter')}` : ''}</span>)}
                {row(t('trialRow'), trial && <span className={outcome === 'trial' ? 'font-semibold text-teal-800' : ''}>{trialLine(trial, lang)}{trialNote(s) ? ` · ${trialNote(s)}` : ''}{OUTCOME_WORDS[outcome] ? ` · ${t(OUTCOME_WORDS[outcome])}` : ''}</span>)}
                {row(t('arrivesAt'), partialFrom(s) && <span className="font-semibold text-amber-700">{partialFrom(s)} · {t('partialDay')}</span>)}
              </div>
              {/* Trips are added from the attendance page by whoever takes the class; here they are only listed. */}
              <Section title={t('travelSection')}><StudentTrips student={s} canEdit={false} /></Section>
            </>)}
            {current === 'reports' && <PastReports studentId={s.id} />}
          </div>
        </div>
      </Modal>
    )
  }

  const form = formFor(s, checklist?.ctx?.enrollments)
  const sourcesLoaded = !!checklist?.ctx?.loaded
  const invoices = (checklist?.ctx?.invoices || []).filter((i) => (i.student_ids || []).includes(s.id))
    .sort((a, b) => String(b.issue_date || b.created_at || '').localeCompare(String(a.issue_date || a.created_at || '')))
  const stepsOpen = showChecklist ? checklistFor(s, checklist.ctx, lang).open : 0
  const parts = [
    ['overview', UserRound, t('stOverview')],
    showChecklist && ['steps', ClipboardCheck, t('stStepsPart'), stepsOpen],
    ['family', Users, t('stFamilyPart')],
    ['dates', CalendarDays, t('stDatesPart')],
    ['billing', Receipt, t('stBillingPart')],
    ['documents', FolderOpen, t('docsSection')],
    ['reports', FileText, t('stReportsPart')],
  ].filter(Boolean)
  const current = parts.some(([id]) => id === part) ? part : 'overview'
  // A part that is not shown stays in the page, hidden, with what was typed in it.
  const partProps = (id) => ({ 'data-part': id, hidden: !isNew && current !== id, className: 'space-y-5' })
  // The browser refuses a half-typed date on Save: the part it is in is opened, or nothing would seem to happen.
  const onInvalid = (e) => {
    const id = e.target.closest('[data-part]')?.dataset.part
    if (isNew || !id || id === current) return
    const box = e.target
    e.preventDefault()
    setTimeout(() => { flushSync(() => goTo(id)); box.reportValidity?.() }, 0)
  }
  const photoControl = (
    <span className="flex flex-none flex-col items-center gap-1">
      <label className="group relative block cursor-pointer rounded-full focus-within:ring-2 focus-within:ring-pra-sky focus-within:ring-offset-2" title={t('photoHint')}>
        {s.photo ? <><Face student={s} size={84} className="ring-1 ring-slate-200" /><span className="absolute -bottom-0.5 right-0 flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm group-hover:text-pra-blue"><Camera size={14} /></span></>
          : <span className="flex h-[84px] w-[84px] items-center justify-center rounded-full border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400 group-hover:border-pra-blue group-hover:text-pra-blue"><Camera /></span>}
        <input type="file" data-field="photo" accept="image/*,.heic,.heif" className="sr-only" aria-label={t('photoHint')} onChange={(e) => { if (e.target.files[0]) pickPhoto(e.target.files[0]); e.target.value = '' }} />
      </label>
      {s.photo && (
        <span className="flex items-center gap-2 font-normal leading-4">
          <button type="button" className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-pra-blue hover:underline" onClick={frameAgain}><Crop size={11} /> {t('photoFrame')}</button>
          <button type="button" className="text-[11px] text-slate-500 hover:text-red-600" onClick={removePhoto}>{t('removePhoto')}</button>
        </span>
      )}
    </span>
  )

  return (
    <Modal open onClose={() => leave(onClose)} wide title={isNew ? t(value.trial_from ? 'addTrialStudentTitle' : 'addStudent') : header({
      photo: photoControl,
      links: (<>
        {form && <Link to={`/enrollments?form=${form.id}`} onClickCapture={guardLinks} className={`inline-flex items-center gap-1 rounded hover:underline ${form.checked_at ? 'text-pra-blue' : 'text-amber-700'}`}><FileText size={13} /> {t(form.checked_at ? 'stForm' : 'stFormToCheck')}</Link>}
        {invoices.length > 0 && <button type="button" className="inline-flex items-center gap-1 rounded text-pra-blue hover:underline" onClick={() => goTo('billing')}><Receipt size={13} /> {t('stInvoices')} · {invoices.length}</button>}
        {status === 'active' && <Link to={`/pickups?q=${encodeURIComponent(s.full_name || s.nickname)}`} onClickCapture={guardLinks} className="inline-flex items-center gap-1 rounded text-pra-blue hover:underline"><DoorOpen size={13} /> {t('puNav')}</Link>}
      </>),
    })}
      footer={(<>
        {!isNew && onDelete && <button type="button" className="btn-ghost mr-auto text-red-600 hover:bg-red-50" onClick={() => onDelete(s)}><Trash2 size={16} /> {t('delete')}</button>}
        {dirty && !isNew && <span className="text-xs font-semibold text-amber-700" role="status">{t('stUnsaved')}</span>}
        <button type="button" className="btn-secondary" onClick={onClose}>{t('cancel')}</button>
        <button type="submit" form="student-form" className="btn-primary" disabled={busy || !s.full_name.trim() || !!taken || trialBad}>{busy ? t('saving') : t('save')}</button>
      </>)}>
      <div ref={root} className={isNew ? '' : LAYOUT} onClickCapture={guardLinks}>
        {!isNew && <PartNav parts={parts} part={current} onPick={goTo} label={t('stParts')} />}
        <form id="student-form" onSubmit={save} onInvalidCapture={onInvalid} className="min-w-0 space-y-5">
          <div {...partProps('overview')}>
            {photoFromForm && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{t('photoFromForm')}</p>}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              {isNew && photoControl}
              <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-6">
              <Field label={t('fullName')} className="sm:col-span-4"><TextInput value={s.full_name} onChange={set('full_name')} data-field="full_name" autoFocus={isNew} required /></Field>
              <Field label={t('nickname')} className="sm:col-span-2"><TextInput value={s.nickname} onChange={set('nickname')} /></Field>
              <Field label={t('legalFirstName')} className="sm:col-span-6" hint={!(s.first_name || '').trim() && s.full_name.trim() ? t('legalFirstNameHint', { name: guessFirstName(s.full_name, s.nickname) }) : undefined}>
                <TextInput value={s.first_name} onChange={set('first_name')} placeholder={guessFirstName(s.full_name, s.nickname)} />
              </Field>
              <div className="sm:col-span-3">
                <span className="label">{t('studentCode')}</span>
                <div className="flex gap-1.5">
                  <input className={`input font-mono uppercase ${taken ? '!border-red-400 focus:!ring-red-200' : ''}`} value={s.student_code || ''} onChange={(e) => set('student_code')(e.target.value)} placeholder={nextStudentCode(students)} />
                  <button type="button" className="btn-secondary flex-none px-2.5" title={t('nextFreeId')} onClick={() => set('student_code')(nextStudentCode(students.filter((x) => x.id !== s.id)))}><RotateCcw size={15} /></button>
                </div>
                {taken ? <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-red-600"><AlertTriangle size={13} /> {t('idTaken', { name: taken.full_name })}</span>
                  : codeNotS ? <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-amber-700"><AlertTriangle size={13} /> {t('idNotS', { next: nextStudentCode(students.filter((x) => x.id !== s.id)) })}</span>
                  : isNew && <span className="mt-1 block text-xs text-slate-400">{t('idAutoHint')}</span>}
              </div>
              <Field label={t('status')} className="sm:col-span-3" hint={status === 'pending' && !s.trial_from ? t('pendingHint') : undefined}>
                <Select value={status} onChange={pickStatus} data-field="status"
                  options={STATUSES.map((v) => ({ value: v, label: t(v === 'active' ? 'enrolled' : v === 'pending' ? 'pending' : 'past') }))} />
              </Field>
              {backFromPast && (
                <div className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900 sm:col-span-6">
                  <History size={16} className="mt-0.5 flex-none text-sky-600" />
                  <div className="space-y-1">
                    {oldEnd && !end && <div>{t('returnEndCleared', { date: dayText(oldEnd, lang) })} <button type="button" className="font-semibold text-pra-blue underline" onClick={() => set('end_date')(oldEnd)}>{t('returnKeepEnd')}</button></div>}
                    {end && end >= todayIso() && <div>{t('returnEndAsk', { date: dayText(end, lang) })} <button type="button" className="font-semibold text-pra-blue underline" onClick={() => set('end_date')('')}>{t('returnClearEnd')}</button></div>}
                    {end && end < todayIso() && <div className="font-semibold text-amber-800">{t('returnEndPast', { date: dayText(end, lang) })} <button type="button" className="font-semibold text-pra-blue underline" onClick={() => set('end_date')('')}>{t('returnClearEnd')}</button></div>}
                    <div className="text-xs text-sky-800">{t('returnChecklist')}</div>
                  </div>
                </div>
              )}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
            <Field label={t('yearGroup')} hint={levelAuto && !levelTouched ?t('placeAutoHint') : undefined}>
              <Select value={s.level} onChange={(v) => { setLevelTouched(true); set('level')(v) }} options={LEVELS.map((l) => ({ value: l, label: l }))} />
            </Field>
            <Field label={t('classGroup')} className="sm:col-span-2"><TextInput value={s.class_group} onChange={set('class_group')} placeholder={s.level} /></Field>
            <Field label={t('dob')} right={age != null ? `${age} ${lang === 'vi' ? 'tuổi' : 'yrs'}` : null}><TextInput type="date" value={s.dob || ''} onChange={setDob} /></Field>
            <Field label={t('gender')}><Select value={s.gender || ''} onChange={set('gender')} options={[{ value: '', label: '—' }, { value: 'female', label: t('female') }, { value: 'male', label: t('male') }]} /></Field>
            <Field label={t('nationality')}><TextInput value={s.nationality} onChange={set('nationality')} /></Field>
            <Field label={t('allergies')} className="sm:col-span-2"><TextInput value={s.allergies} onChange={set('allergies')} /></Field>
              <Field label={t('notes')} className="sm:col-span-4"><TextInput value={s.notes} onChange={set('notes')} /></Field>
            {/* An enrolled student added before the checklist existed (an August starter, say) can be given one. */}
            {!isNew && checklist && status === 'active' && statusOf(saved) === 'active' && !onboardingOf(saved) && (
              <div className="flex flex-wrap items-center gap-x-2 sm:col-span-4">
                <button type="button" className="btn-ghost px-2 text-xs text-pra-blue" onClick={startTracking}><ClipboardCheck size={14} /> {t('obStartTracking')}</button>
                <span className="text-xs text-slate-400">{t('obStartTrackingHint')}</span>
              </div>
            )}
            </div>
            {/* The PRA Learn login (learn.pra.edu.vn): username, New PIN, Disable, and the card to print. */}
            {!isNew && <LearnLoginLine student={saved} framed />}
          </div>

          {/* Always in the page: an enrolled student's checklist closes by itself once everything on it is done. */}
          {showChecklist && (
            <div {...partProps('steps')}>
              <NewStudentChecklist student={s} record={saved} ctx={checklist.ctx} me={me} t={t} lang={lang}
                locked={statusOf(s) !== statusOf(saved)}
                onSaved={onChecklistSaved} onChanged={checklist.onChanged}
                onTickFee={() => set('is_new')(true)} />
            </div>
          )}

          <div {...partProps('dates')}>
            <Section title={t('sectionEnrollment')}>
              <div className="grid gap-3 sm:grid-cols-4">
            <Field label={t('startDate')}><TextInput type="date" value={s.start_date || ''} onChange={set('start_date')} data-field="start_date" /></Field>
            <Field label={t('endDate')} hint={endsThisQuarter ? <span className="font-semibold text-sky-700">{t('endsThisQuarter')}</span> : undefined}>
              <TextInput type="date" value={end} onChange={set('end_date')} data-field="end_date" />
            </Field>
            {/* Buttons sit outside the Field: a click inside its label would land on the date box. */}
            {quarters.length > 0 && (
              <div className="sm:col-span-2">
                <span className="label">{t('endOfQuarter')}</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {quarters.map((q) => (
                    <button key={q.id} type="button" aria-pressed={end === q.end} title={t('quarterEnds', { quarter: lang === 'vi' ? q.vi : q.en, date: dayText(q.end, lang) })}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${end === q.end ? 'border-pra-blue bg-pra-blue text-white' : 'border-slate-300 bg-white text-slate-600 hover:border-pra-blue hover:text-pra-blue'}`}
                      onClick={() => set('end_date')(q.end)}>
                      {lang === 'vi' ? q.vi : q.en.replace('Quarter ', 'Q')}
                    </button>
                  ))}
                  {end && <button type="button" className="px-1.5 py-1.5 text-xs text-slate-400 hover:text-red-600" onClick={() => set('end_date')('')}>{t('clearEndDate')}</button>}
                </div>
              </div>
            )}
            <p className={`text-xs sm:col-span-4 ${endBeforeStart ? 'font-semibold text-red-600' : 'text-slate-400'}`}>{endBeforeStart ? t('endBeforeStart') : t('endDateHint')}</p>
            {startsLater(s) && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 sm:col-span-4">
                <AlertTriangle size={16} className="mt-0.5 flex-none text-amber-600" />
                <span>{t('startsLaterLong', { date: dayText(String(s.start_date).slice(0, 10), lang) })}</span>
              </div>
            )}
            <Field label={t('program')} className="sm:col-span-4" hint={programHint}><Select value={s.program || 'regular'} onChange={set('program')} options={programChoices} /></Field>
            <Field label={t('enrollmentStatus')} className="sm:col-span-4"><TextInput value={s.enrollment_status} onChange={set('enrollment_status')} placeholder={t('enrollmentNoteHint')} /></Field>
            <div className="sm:col-span-4">
              <div className="flex min-h-[38px] flex-wrap items-center gap-x-4 gap-y-2">
                <Checkbox checked={!!partialFrom(s)} onChange={(on) => set('partial_from')(on ? DEFAULT_PARTIAL_FROM : '')} label={t('partialDay')} />
                {!!partialFrom(s) && (
                  <label className="flex items-center gap-2 text-sm text-slate-600">{t('arrivesAt')}
                    <span className="w-32"><TextInput type="time" value={s.partial_from} onChange={(v) => set('partial_from')(v || DEFAULT_PARTIAL_FROM)} /></span>
                  </label>
                )}
              </div>
              {!!partialFrom(s) && <p className="mt-1 text-xs text-slate-500">{t('partialDayHint')}</p>}
            </div>
              </div>
            </Section>
            {(status === 'pending' || !!s.trial_from || !!trialHistoryText) && <Section title={t('trialRow')}>
              <div className="grid gap-3 sm:grid-cols-6">
              {status === 'pending' && !s.trial_from && (
                <div className="sm:col-span-6">
                  <button type="button" className="btn-secondary text-xs" onClick={bookTrial} title={t('makeTrialHint')}><Footprints size={14} /> {t('trialBook')}</button>
                </div>
              )}
              {!!s.trial_from && (
                <div className={`rounded-lg border px-3 py-2.5 sm:col-span-6 ${status === 'pending' ? 'border-teal-200 bg-teal-50/60' : 'border-slate-200 bg-slate-50'}`}>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-teal-900"><Footprints size={15} className="text-teal-600" /> {t(status === 'pending' ? 'trialCheck' : 'trialRow')}</div>
                    <span className="ml-auto flex items-center gap-3">
                      {!trialEditing && <button type="button" className="text-xs font-semibold text-pra-blue hover:underline" onClick={() => setTrialEdit(true)}>{t('trialCorrect')}</button>}
                      {canCancelTrial && <button type="button" className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-600 hover:border-red-300 hover:text-red-700" onClick={cancelTrial}><Trash2 size={12} />{t('trialCancel')}</button>}
                    </span>
                  </div>
                  {!trialEditing && trial && (
                    <div className="mt-1.5 space-y-0.5 text-xs text-slate-600">
                      <p className="text-sm font-semibold text-slate-800">{t(trialLength(s) === 1 ? 'trialOneSchoolDay' : 'trialSchoolDays', { n: trialLength(s), dates: trialLine(trial, lang) })}{trialNote(s) ? ` · ${trialNote(s)}` : ''}</p>
                      {OUTCOME_WORDS[outcome] && <p>{t(OUTCOME_WORDS[outcome])}</p>}
                      {marksText && <p>{marksText}</p>}
                    </div>
                  )}
                  {trialEditing && <div className="mt-2.5 grid gap-3 sm:grid-cols-6">
                    <Field label={t('trialFrom')} className="sm:col-span-2"><TextInput type="date" value={s.trial_from} onChange={setTrialFrom} data-field="trial_from" /></Field>
                    <Field label={t('trialTo')} className="sm:col-span-2"><TextInput type="date" value={s.trial_to || ''} min={s.trial_from} onChange={setTrialTo} /></Field>
                    {/* Buttons sit outside the Field: a click inside its label would land on the date box. */}
                    <div className="sm:col-span-2">
                      <span className="label">{t('trialLength')}</span>
                      <div className="flex flex-wrap gap-1.5">
                        {[1, 2, 3, 5].map((n) => {
                          const on = !trialBad && trialLength(s) === n
                          return (
                            <button key={n} type="button" aria-pressed={on} onClick={() => set('trial_to')(addSchoolDays(s.trial_from, n))}
                              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${on ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-300 bg-white text-slate-600 hover:border-teal-600 hover:text-teal-700'}`}>
                              {n === 1 ? t('trialOneDay') : t('trialNDays', { n })}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                    <Field label={t('trialNoteLabel')} className="sm:col-span-6" hint={t('trialNoteHint')}>
                      <TextInput value={s.trial_note || ''} onChange={set('trial_note')} placeholder={t('trialNotePlaceholder')} />
                    </Field>
                    <div className="space-y-0.5 text-xs sm:col-span-6">
                      {trialBad ? <p className="font-semibold text-red-600">{t('trialEndBeforeStart')}</p>
                        : trial && <p className="font-semibold text-teal-800">{t(trialLength(s) === 1 ? 'trialOneSchoolDay' : 'trialSchoolDays', { n: trialLength(s), dates: trialLine(trial, lang) })}</p>}
                      {closedTrialDays.length > 0 && <p className="flex items-center gap-1 font-semibold text-amber-700"><AlertTriangle size={13} className="flex-none" />{t('trialClosedDays', { dates: closedTrialDays.map((d) => dayText(d, lang)).join(', ') })}</p>}
                      {marksText && <p className="text-slate-600">{marksText}</p>}
                      <p className="text-slate-500">{status !== 'pending' ? t('trialCorrectHint') : canCancelTrial ? t('trialHint') : t('trialKeptHint')}</p>
                    </div>
                  </div>}
                </div>
              )}
              {trialHistoryText && <p className="text-xs text-slate-500 sm:col-span-6">{trialHistoryText}</p>}
              </div>
            </Section>}
            {/* Trips save by themselves, apart from the Save button below. */}
            {!isNew && <Section title={t('travelSection')}><StudentTrips student={s} /></Section>}
          </div>

          <div {...partProps('family')}>
            {isNew && <h4 className="text-xs font-bold uppercase tracking-wider text-pra-navy">{t('sectionFamily')}</h4>}
            <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('family')}>
              <Select value={s.family_id || ''} onChange={set('family_id')} options={[{ value: '', label: `— ${t('noFamily')} —` }, { value: '__new', label: t('newFamilyOption') }, ...[...families].sort((a, b) => a.name.localeCompare(b.name)).map((f) => ({ value: f.id, label: f.name }))]} />
            </Field>
            <Field label={t('address')}><TextInput value={s.address} onChange={set('address')} /></Field>
            {fam && (fam.contacts || []).length > 0 ? (
              <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600 sm:col-span-2">
                <div className="mb-1 font-semibold text-slate-500">{t('contacts')}</div>
                {(fam.contacts || []).map((c, i) => (
                  <div key={i} className="flex flex-wrap gap-x-4 gap-y-0.5 py-0.5">
                    <span className="font-semibold text-slate-700">{c.name || '—'}{c.relation ? ` (${c.relation})` : ''}</span>
                    {c.email && <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1 hover:text-pra-blue hover:underline"><Mail size={12} />{c.email}</a>}
                    {c.phone && <a href={telOf(c.phone)} className="inline-flex items-center gap-1 hover:text-pra-blue hover:underline"><Phone size={12} />{c.phone}</a>}
                  </div>
                ))}
                {onEditFamily && <button type="button" data-field="parents_email" className="mt-1.5 inline-flex items-center gap-1 rounded font-semibold text-pra-blue hover:underline focus-visible:ring-2 focus-visible:ring-pra-sky" onClick={() => onEditFamily(fam)}><Pencil size={12} /> {t('stEditFamily')}</button>}
                {/* A slip in a parent's address is put right on the family (Students > Families). */}
                <EmailSlip value={(fam.contacts || []).map((c) => c.email).filter(Boolean).join(', ')} t={t} bad={false} className="mt-1" />
              </div>
            ) : (<>
              <div>
                <Field label={t('parentsEmail')}><TextInput value={s.parents_email} onChange={set('parents_email')} data-field="parents_email" /></Field>
                <EmailSlip value={s.parents_email} onFix={set('parents_email')} t={t} className="mt-1" />
              </div>
              <Field label={t('parentPhone')}><TextInput value={s.parent_phone} onChange={set('parent_phone')} /></Field>
            </>)}
            {lead && (
              <div className="flex items-center gap-1.5 text-xs text-slate-500 sm:col-span-2">
                <Sprout size={13} className="text-pra-green" /> {t('obFromLead')} <Link to={`/leads?lead=${lead.id}`} className="font-semibold text-pra-blue hover:underline">{lead.family}</Link>
              </div>
            )}
            </div>
            {!isNew && siblingList}
          </div>

          <div {...partProps('billing')}>
            <Section title={t('sectionBilling')}>
          <div className="flex flex-col gap-2">
            <Checkbox checked={s.is_new} onChange={set('is_new')} label={t('isNew')} />
            <Checkbox checked={!!s.q4_full} onChange={set('q4_full')} label={t('q4Full')} />
            <Checkbox checked={s.legacy} onChange={set('legacy')} label={t('legacy')} />
          </div>
          <Field label={t('mealsAtPra')} hint={t('mealsHint')} className="mt-3 sm:max-w-md">
            <Select value={s.meals === true ? 'yes' : s.meals === false ? 'no' : ''} onChange={(v) => set('meals')(v === 'yes' ? true : v === 'no' ? false : null)}
              options={[{ value: '', label: t('mealsUnknown') }, { value: 'yes', label: t('mealsYes') }, { value: 'no', label: t('mealsNo') }]} />
          </Field>
            </Section>
            {!isNew && (
              <Section title={t('stInvoices')}>
                {!sourcesLoaded ? <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
                  : !checklist.ctx.invoices ? <p className="text-sm text-red-600">{t('stInvoicesUnread')}</p>
                    : !invoices.length ? <p className="text-sm text-slate-500">{t('stInvoicesNone')}</p> : (
                      <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                        {invoices.map((i) => (
                          <li key={i.id}>
                            <Link to={`/invoices/${i.id}`} className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-slate-50">
                              <span className="font-semibold text-pra-blue">{i.number || '—'}</span>
                              <span className="min-w-0 flex-1 truncate text-slate-600">{[periodText(i, lang), i.issue_date && dayText(String(i.issue_date).slice(0, 10), lang)].filter(Boolean).join(' · ')}</span>
                              <span className="tabular-nums text-slate-700">{fmt(i.total)}</span>
                              <StatusChip status={i.status || 'draft'} t={t} />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                <Link to="/invoices/new" className="btn-secondary mt-2 !py-1.5 text-xs"><Plus size={14} /> {t('newInvoice')}</Link>
              </Section>
            )}
          </div>

          {/* Enrollment form, ID papers and photo, from the shared drive and the website form (office only). */}
          {!isNew && (
            <div {...partProps('documents')}>
              {(seen.has('documents') || current === 'documents') && <StudentDocuments student={saved} onUsePhoto={(doc) => setFraming({ source: doc.url, from: `form:${doc.path}` })} />}
            </div>
          )}
          {!isNew && <div {...partProps('reports')}>{(seen.has('reports') || current === 'reports') && <PastReports studentId={s.id} />}</div>}
        </form>
      </div>
      {framing && <PhotoFramer source={framing.source} onDone={framed} onClose={() => setFraming(null)} t={t} />}
    </Modal>
  )
}
