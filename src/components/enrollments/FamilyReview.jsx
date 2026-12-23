import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, ArrowLeft, ArrowRight, Check, Crop, FileText, Lock, Undo2 } from 'lucide-react'
import { db } from '../../lib/db'
import { LEVELS } from '../../lib/fees'
import { fmtDay, fmtMoment } from '../../lib/leads'
import { birthdayLine, flagsOf, showValue } from '../../lib/enrollment'
import {
  allergiesOf, blockerOf, childOf, familyKids, familyOfForm, parentsOnForms, saveReview, startValues, suggestFamilyName, toLookAt,
} from '../../lib/enrollmentReview'
import { tidyName } from '../../lib/names'
import { suggestClass } from '../../lib/placement'
import { programInfo, programReason } from '../../lib/program'
import { ageOf, contactsOf } from '../../lib/studentRecords'
import { trialNote } from '../../lib/trial'
import { cropToDataUrl, defaultFrame, loadPicture } from '../../lib/studentPhoto'
import { photoSrc } from '../../lib/report/photo'
import { cutFormPhoto, photoOfKid, useFormPhotos } from '../../lib/useFormPhotos'
import { Checkbox, Modal, Select, TextInput } from '../ui'
import EmailSlip from '../EmailSlip'
import PhotoFramer from '../students/PhotoFramer'
import KidFace from './KidFace'

const DATES = ['dob', 'start_date', 'end_date']
// Shown only when there is something in them to decide: a child already on the list has most of these.
const QUIET = ['parents_email', 'parent_phone', 'address', 'allergies']
const LABELS = {
  full_name: 'fullName', first_name: 'erFirstName', dob: 'dob', gender: 'gender', nationality: 'nationality', level: 'erClass',
  parents_email: 'email', parent_phone: 'phone', address: 'address', allergies: 'erAllergies', start_date: 'startDate', end_date: 'erLastDay',
}
const GRID = 'grid gap-x-5 gap-y-1 py-1.5 sm:grid-cols-[7.5rem_minmax(0,1fr)_minmax(0,1.35fr)]'

function LineButton({ onClick, children }) {
  return <button type="button" className="rounded font-semibold text-pra-blue hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-pra-sky" onClick={onClick}>{children}</button>
}

/** One line of the review: what it is, what the family wrote, and the box with what the record will say. */
function Line({ label, wrote, hint = '', children, notes }) {
  return (
    <div className={`${GRID} border-b border-slate-100`}>
      <div className="text-sm font-semibold text-slate-600 sm:pt-2">{label}</div>
      <div className="min-w-0 break-words text-sm text-slate-500 sm:pt-2">{hint && <span className="sm:hidden">{hint}: </span>}{wrote || <span className="text-slate-300">—</span>}</div>
      <div className="min-w-0">
        {children}
        {notes && <div className="mt-1 space-y-0.5 text-xs text-slate-500">{notes}</div>}
      </div>
    </div>
  )
}

/**
 * The child's face at the top, with the photo that goes on the record: framed by a click on the
 * face, taken as it is, or left out. With no photo on the record the form's is offered as it
 * would be cut by itself (lib/studentPhoto.js).
 */
function PhotoPart({ child, photo, choice, onChoice, name, t }) {
  const [auto, setAuto] = useState(null)
  const [failed, setFailed] = useState(false)
  const [framing, setFraming] = useState(false)
  const kept = photoSrc(child.student?.photo)
  const off = child.student?.photo_from === 'removed'
  const path = photo?.path
  const offer = !!path && !kept && !off
  useEffect(() => {
    if (!offer || auto) return
    let on = true
    db.enrollments.fileBlob(path).then(loadPicture).then((pic) => {
      const cut = cropToDataUrl(pic, defaultFrame(pic.width, pic.height))
      pic.close?.()
      if (on) { setAuto(cut); onChoice((cur) => cur || { photo: cut, photo_from: `form:${path}` }) }
    }).catch(() => on && setFailed(true))
    return () => { on = false }
  }, [offer, path]) // eslint-disable-line react-hooks/exhaustive-deps
  const shown = choice === 'none' ? null : choice?.photo || kept
  const note = photo === null && !kept ? t('erPhotoNone') : failed ? t('erPhotoFailed') : off && !choice ? t('erPhotoOff') : ''
  const quiet = 'rounded text-xs font-semibold text-slate-500 hover:text-slate-800'
  return (
    <div className="flex flex-none items-center gap-3">
      <KidFace student={shown ? { photo: shown } : null} name={name} size={72} />
      <div className="flex flex-col items-start gap-1.5">
        {path && !failed && <button type="button" className="btn-secondary px-2.5 py-1.5 text-xs" onClick={() => setFraming(() => () => db.enrollments.fileBlob(path))}><Crop size={14} /> {t(kept && !choice && !/^(auto|form):/.test(child.student?.photo_from || '') ? 'erPhotoReplace' : 'erPhotoFrame')}</button>}
        {choice && choice !== 'none' && <button type="button" className={quiet} onClick={() => onChoice(() => (kept || off ? null : 'none'))}>{t('erPhotoLeave')}</button>}
        {choice === 'none' && auto && <button type="button" className={quiet} onClick={() => onChoice(() => ({ photo: auto, photo_from: `form:${path}` }))}>{t('erPhotoUse')}</button>}
        {note && <span className="text-xs text-slate-500">{note}</span>}
      </div>
      {framing && (
        <PhotoFramer source={framing} onClose={() => setFraming(false)} t={t} hint={t('photoFrameHintOnly')}
          onDone={(cut) => { onChoice(() => ({ photo: cut, photo_from: `form:${path}` })); setFraming(false) }} />
      )}
    </div>
  )
}

/**
 * A record that may be the same child, although the database would not join the form to it: nothing is
 * saved for this child until a person says. `decision`: '' | 'different' | 'later'.
 */
function SameChild({ child, name, decision, onDecide, onFix, onReadForm, busy, t, lang }) {
  const again = !!child.recordId
  const sent = fmtDay(String(child.stuck.submitted_at || child.stuck.created_at || ''), lang)
  if (decision) {
    return <p className="mb-3 flex flex-wrap gap-x-2 rounded-xl bg-slate-50 px-4 py-2.5 text-sm text-slate-700">{t(decision === 'later' ? 'erSaidLater' : 'erSaidDifferent')} <LineButton onClick={() => onDecide('')}>{t('erSaidUndo')}</LineButton></p>
  }
  return (
    <div className="mb-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
      <p className="font-semibold">{again ? t('erAgainStuck', { date: sent }) : t('erLooksLike')}</p>
      <ul className="mt-1.5 space-y-1">
        {child.looksLike.map((s) => (
          <li key={s.id} className="flex flex-wrap gap-x-2">
            <span>{[s.full_name, birthdayLine(s.dob, lang), s.level].filter(Boolean).join(' · ')}</span>
            <a href={`#/students?student=${s.id}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-pra-blue hover:underline">{t('enOpenStudent')}</a>
          </li>
        ))}
        <li className="flex flex-wrap gap-x-2"><span>{t('erOnTheForm', { text: [child.stuck.student_name, birthdayLine(child.stuck.dob, lang)].filter(Boolean).join(' · ') })}</span> <LineButton onClick={() => onReadForm(child.stuck)}>{t('erOpenForm')}</LineButton></li>
      </ul>
      {!child.fix && <p className="mt-1.5">{t('erMatchByHand')}</p>}
      <div className="mt-2.5 flex flex-wrap gap-2">
        {child.fix && <button type="button" className="btn-secondary px-2.5 py-1.5 text-xs" disabled={busy} onClick={onFix}>{t('erSameChild', { name: child.fix.full_name })}</button>}
        {!again && <button type="button" className="btn-secondary px-2.5 py-1.5 text-xs" disabled={busy} onClick={() => onDecide('different')}>{t('erDifferent', { name })}</button>}
        <button type="button" className="btn-ghost px-2.5 py-1.5 text-xs" disabled={busy} onClick={() => onDecide('later')}>{t('erLater')}</button>
      </div>
    </div>
  )
}

/** One child: the form beside the record, with every suggestion filled in and open to change. */
function ChildReview({ child, values, unknown, set, setUnknown, photo, choice, onPhoto, lead, calendar, needsLastDay, onReadForm, t, lang }) {
  const { form, student, fields } = child
  const show = (k, v) => (DATES.includes(k) ? showValue(v, 'date', lang) : k === 'gender' ? (v ? t(v) : '') : v)
  const status = student && t(student.status === 'pending' ? 'pending' : student.status === 'inactive' ? 'inactive' : 'active')
  const age = values.dob ? ageOf(values.dob) : null
  const flags = [...flagsOf(form, lang), allergiesOf(form) && `${t('erAllergies')}: ${allergiesOf(form)}`].filter(Boolean)
  const end = useRef(null)
  useEffect(() => { if (needsLastDay) { end.current?.scrollIntoView({ block: 'center' }); end.current?.querySelector('input')?.focus({ preventScroll: true }) } }, [needsLastDay])

  const notesFor = (k) => {
    const f = fields[k]
    const v = values[k]
    const line = (key, text, action) => <div key={key} className="flex flex-wrap gap-x-2">{text && <span>{text}</span>}{action}</div>
    const takeIt = (value) => <LineButton onClick={() => set(k, value)}>{t('erUse', { value: show(k, value) })}</LineButton>
    const out = []
    if (f.now && v !== f.now) out.push(line('now', t('erNow', { value: show(k, f.now) }), <LineButton onClick={() => set(k, f.now)}>{t('erKeep')}</LineButton>))
    else if (f.suggest && v !== f.suggest) out.push(line('use', '', takeIt(f.suggest)))
    if (f.formSays && v !== f.formSays) out.push(line('form', t(k === 'level' ? 'erBirthdayClass' : 'erFormSays', { value: show(k, f.formSays) }), takeIt(f.formSays)))
    if (k === 'dob' && age != null && (age < 1 || age > 19)) out.push(<div key="age" className="font-semibold text-amber-700">{t('erOddAge', { n: age })}</div>)
    return out.length ? out : null
  }
  // A box that will change the record stands out a little.
  const boxClass = (k) => `input ${!child.isNew && values[k] !== fields[k].now ? 'border-sky-200 bg-sky-50' : ''}`
  const box = (k) => {
    const common = { 'aria-label': t(LABELS[k]), className: boxClass(k) }
    if (k === 'gender') return <Select value={values.gender} onChange={(v) => set(k, v)} options={[{ value: '', label: '—' }, { value: 'female', label: t('female') }, { value: 'male', label: t('male') }]} {...common} />
    if (k === 'level') return <Select value={values.level} onChange={(v) => set(k, v)} options={[{ value: '', label: '—' }, ...LEVELS.map((l) => ({ value: l, label: l }))]} {...common} />
    return <TextInput type={DATES.includes(k) ? 'date' : 'text'} value={values[k]} onChange={(v) => set(k, v)} {...common} />
  }
  const wrote = (k) => (k === 'level' ? t('erClassFrom') : DATES.includes(k) ? showValue(fields[k].wrote, 'date', lang) : fields[k].wrote)
  const row = (k) => (
    <Line key={k} label={t(LABELS[k])} wrote={wrote(k)} hint={k === 'level' ? '' : t('erColWrote')} notes={notesFor(k)}>
      {box(k)}
      {k === 'parents_email' && <EmailSlip value={values[k]} onFix={(v) => set(k, v)} t={t} className="mt-1" />}
    </Line>
  )
  const quiet = QUIET.filter((k) => (child.isNew ? fields[k].wrote && fields[k].suggest : toLookAt(fields[k])))
  const info = programInfo({ program: 'regular', start_date: values.start_date, end_date: values.end_date }, calendar)
  const reason = programReason(info, lang)

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-72">
          <h4 className="text-lg font-bold leading-tight text-slate-800">{values.full_name || tidyName(form.student_name)}</h4>
          <p className="text-sm text-slate-500">
            {[birthdayLine(values.dob, lang), !student ? t('erWillAdd') : !form.student_id ? t('erWillJoin', { name: student.full_name }) : t('erOnList', { status: status.toLowerCase() })].filter(Boolean).join(' · ')}
          </p>
          <div className="mt-1.5 space-y-1 text-sm">
            <p className={form.photo_consent === 'private' ? 'flex items-start gap-1.5 font-semibold text-red-700' : 'text-slate-500'}>
              {form.photo_consent === 'private' && <Lock size={14} className="mt-0.5 flex-none" />}
              {t(form.photo_consent === 'private' ? 'erConsentPrivate' : form.photo_consent === 'total' ? 'erConsentTotal' : 'erConsentNone')}
            </p>
            {flags.length > 0 && <p className="flex items-start gap-1.5 text-amber-800"><AlertTriangle size={14} className="mt-0.5 flex-none" /><span>{flags.join(' · ')}</span></p>}
            {child.older.length > 0 && (
              <p className="flex flex-wrap gap-x-2 text-slate-500">{t('erSentTwice')}
                {child.older.map((f) => <LineButton key={f.id} onClick={() => onReadForm(f)}>{t('erReadOlder', { date: fmtDay(String(f.submitted_at || f.created_at || ''), lang) })}</LineButton>)}
              </p>
            )}
          </div>
        </div>
        <PhotoPart child={child} photo={photo} choice={choice} onChoice={onPhoto} name={values.full_name} t={t} />
      </div>
      <div className={`${GRID} hidden border-b border-slate-200 !py-1.5 text-xs font-semibold text-slate-500 sm:grid`}>
        <span /><span>{t('erColWrote')}</span><span>{t('erColRecord')}</span>
      </div>
      {['full_name', 'first_name', 'start_date'].map(row)}
      <div ref={end} className={needsLastDay ? '-mx-2 rounded-lg bg-amber-50 px-2 ring-1 ring-amber-300' : ''}>
        <Line label={t('erLastDay')} wrote={lead?.timing ? t('erLeadTiming', { text: lead.timing }) : t('erNotAsked')}
          notes={(<>
            {notesFor('end_date')}
            {reason ? <div className={info.program === 'global' ? 'font-semibold text-pra-blue' : ''}>{t(info.program === 'global' ? 'erShortStay' : 'erLongStay', { reason })}</div> : child.asks && <div>{t('erLastDayWhy')}</div>}
          </>)}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="min-w-[9.5rem] flex-1">{box('end_date')}</div>
            {child.asks && !values.end_date && <Checkbox checked={unknown} onChange={setUnknown} label={t('erLastDayUnknown')} />}
          </div>
        </Line>
      </div>
      {child.asks && (
        <Line label={t('erTrial')} wrote={trialNote(student) || t('erNotAsked')}>
          {values.trial_from ? (
            <div className="flex flex-wrap items-center gap-2">
              <TextInput type="date" className="input !w-auto flex-1" aria-label={t('trialFrom')} value={values.trial_from} onChange={(v) => { set('trial_from', v || values.trial_from); if (v && values.trial_to < v) set('trial_to', v) }} />
              <span className="text-slate-400">–</span>
              <TextInput type="date" className="input !w-auto flex-1" aria-label={t('trialTo')} value={values.trial_to} min={values.trial_from} onChange={(v) => set('trial_to', v || values.trial_from)} />
              {!child.trial.from && <button type="button" className="btn-ghost px-2 text-xs" onClick={() => { set('trial_from', ''); set('trial_to', '') }}><Undo2 size={13} /> {t('erTrialRemove')}</button>}
            </div>
          ) : (
            <button type="button" className="btn-secondary px-2.5 py-1.5 text-xs" onClick={() => { const d = values.start_date || new Date().toLocaleDateString('en-CA'); set('trial_from', d); set('trial_to', d) }}>{t('erTrialAdd')}</button>
          )}
        </Line>
      )}
      {['dob', 'level', 'gender', 'nationality', ...quiet].map(row)}
    </div>
  )
}

/**
 * The review of one family's enrollment forms, child by child in one window: what the family
 * wrote beside what the record will say, with every suggestion filled in (lib/enrollmentReview.js).
 * The last button adds the pending students, saves what changed, names the family and marks the
 * forms checked. `group` comes from groupForms; `onSaved(result)` reads the page's data again and
 * opens the next family when nothing is left here; `onRefresh()` reads the students again;
 * `onReadForm(form)` opens the whole form.
 */
export default function FamilyReview({ group, position, students, families, leads, schoolYear, calendar, me, onClose, onSkip, onSaved, onRefresh, onReadForm, t, lang }) {
  const [edits, setEdits] = useState({}) // { [form id]: { field: value, unknown } }
  const [choices, setChoices] = useState({}) // { [form id]: { photo, photo_from } | 'none' }
  const [decisions, setDecisions] = useState({}) // { [form id]: 'different' | 'later' } where a record looks like the same child
  const [familyName, setFamilyName] = useState(null) // null until someone types one
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [problems, setProblems] = useState([])
  const [asked, setAsked] = useState('') // the form whose last day was asked for and not answered
  const [blocked, setBlocked] = useState('')
  const top = useRef(null)
  const saving = useRef(false)

  const children = useMemo(() => group.kids.filter((k) => k.stage !== 'done').map((k) => childOf(k, { students, leads, schoolYear })), [group, students, leads, schoolYear])
  const photos = useFormPhotos(children.flatMap((c) => [c.form, ...c.older]).map((f) => f.id))
  const decisionOf = (c) => (c.looksLike.length ? decisions[c.form.id] || '' : '')
  const decide = (c) => (what) => { setBlocked(''); setDecisions((cur) => ({ ...cur, [c.form.id]: what })) }

  // Brothers and sisters usually leave together: the last day given for one is offered for the others.
  const sharedEnd = Object.values(edits).map((e) => e.end_date).find(Boolean) || ''
  const valuesOf = (c) => {
    const e = edits[c.form.id] || {}
    const v = { ...startValues(c), ...e }
    if (c.asks && !v.end_date && !('end_date' in e) && !e.unknown) v.end_date = sharedEnd
    // The class follows the birthday until someone picks one.
    if ('dob' in e && !('level' in e) && !c.fields.level.now) v.level = suggestClass({ dob: v.dob }, students, schoolYear)?.level || v.level
    delete v.unknown
    return v
  }
  const unknownOf = (c) => !!edits[c.form.id]?.unknown
  const change = (id) => (k, v) => { setBlocked(''); setAsked(''); setEdits((cur) => ({ ...cur, [id]: { ...cur[id], [k]: v } })) }

  const at = Math.min(step, Math.max(children.length - 1, 0))
  const child = children[at]
  const lastStep = at === children.length - 1
  const family = useMemo(() => children.map((c) => familyOfForm(c.form, c.student, students, families)).find(Boolean) || null, [children, students, families])
  const parents = parentsOnForms(group.forms, family)
  const suggested = suggestFamilyName(family, familyKids(family, children, valuesOf, students), parents)
  const famName = familyName ?? suggested
  const going = children.filter((c) => decisionOf(c) !== 'later')
  const news = going.filter((c) => !c.recordId && !c.student).length
  const nameOf = (c) => { const v = valuesOf(c); return v.first_name || v.full_name || c.form.student_name }

  const goTo = (n) => { setStep(n); setBlocked(''); setAsked(''); top.current?.scrollIntoView({ block: 'start' }) }
  const blockerAt = (c) => blockerOf(c, valuesOf(c), unknownOf(c), decisionOf(c))
  const stopAt = (c, why) => { setStep(children.indexOf(c)); setBlocked(t(`erBlock_${why}`, { child: nameOf(c) })); setAsked(why === 'lastDay' ? c.form.id : ''); if (why === 'sameChild') top.current?.scrollIntoView({ block: 'start' }) }
  // The same child: the record gets the form's spelling, so the database joins the two; the name can be tidied afterwards.
  const fixRecord = async (c) => {
    const record = c.looksLike[0]
    setBusy(true); setBlocked('')
    try {
      const now = await db.students.get(record.id)
      if (now && now.full_name === record.full_name) await db.students.patch(record.id, c.fix)
      await onRefresh?.()
    } catch (e) { setBlocked(t('erFail_record', { name: record.full_name, error: e.message || String(e) })) } finally { setBusy(false) }
  }
  const forward = async () => {
    if (saving.current) return
    const here = blockerAt(child)
    if (here) return stopAt(child, here)
    if (!lastStep) return goTo(at + 1)
    const bad = children.find(blockerAt)
    if (bad) return stopAt(bad, blockerAt(bad))
    saving.current = true
    setBusy(true); setProblems([]); setBlocked('')
    try {
      const result = await saveReview(db, {
        // Undefined when nobody chose: the save then fetches the form's photo itself, however early the button was pressed.
        children: going.map((c) => { const p = choices[c.form.id]; return { ...c, values: valuesOf(c), different: decisionOf(c) === 'different', photo: p === 'none' ? null : p || undefined } }),
        cutPhoto: (c) => cutFormPhoto([c.form, ...c.older].map((f) => f.id)),
        family: { opened: family, name: famName }, by: me?.email,
      })
      setProblems(result.problems)
      if (result.problems.length) {
        // The next try saves what was agreed on now, not what the half-saved record suggests. Only a field
        // a colleague changed, or a record not seen before, is looked at afresh.
        setEdits((cur) => Object.fromEntries(children.map((c) => {
          const id = c.form.id
          const p = result.problems.find((x) => x.formId === id)
          const kept = { ...valuesOf(c), unknown: unknownOf(c) }
          if (['joined', 'notJoined', 'looksLike', 'second'].includes(p?.step)) return [id, cur[id]?.end_date || cur[id]?.unknown ? { end_date: kept.end_date, unknown: kept.unknown } : {}]
          p?.fields?.forEach((k) => delete kept[k])
          return [id, kept]
        })))
        if (familyName === null) setFamilyName(famName)
        top.current?.scrollIntoView({ block: 'start' })
      }
      await onSaved(result)
    } finally { saving.current = false; setBusy(false) }
  }

  // A click outside the window, or Escape, must not throw away what was typed.
  const leave = (go) => () => { if (!busy && ((!Object.keys(edits).length && familyName === null) || confirm(t('erLeave')))) go() }
  if (!child) return null
  const goLabel = !lastStep ? t('erNextChild', { name: nameOf(children[at + 1]) }) : !going.length ? t('erSkip') : news === 0 ? t('erGoSave') : news === 1 ? t('erGoAddOne') : t('erGoAdd', { n: news })
  const contacts = family ? contactsOf(family, students.filter((s) => s.family_id === family.id)) : []
  const adults = parents.map((p) => [tidyName(p.name), p.relation && String(p.relation).toLowerCase()].filter(Boolean).join(', ')).filter((x, i, all) => x && all.indexOf(x) === i)
  return (
    <Modal open wide onClose={leave(onClose)} title={t('erTitle', { name: children.map(nameOf).join(', ') })}
      subtitle={[tidyName(group.parent.parent_name), t('enReceivedOn', { date: fmtMoment(group.received, lang) }), position && t('erFamilyOf', position)].filter(Boolean).join(' · ')}
      footer={(<>
        <button type="button" className="btn-ghost mr-auto" onClick={() => onReadForm(child.form)}><FileText size={16} /> {t('erOpenForm')}</button>
        {blocked && <span role="alert" className="w-full text-sm font-semibold text-amber-800 order-first">{blocked}</span>}
        {onSkip && <button type="button" className="btn-ghost" disabled={busy} onClick={leave(onSkip)}>{t('erSkip')}</button>}
        {at > 0 && <button type="button" className="btn-secondary" disabled={busy} onClick={() => goTo(at - 1)}><ArrowLeft size={16} /> {t('back')}</button>}
        <button type="button" className="btn-primary" disabled={busy} onClick={forward}>{lastStep ? <Check size={16} /> : null}{busy ? t('saving') : goLabel}{lastStep ? null : <ArrowRight size={16} />}</button>
      </>)}>
      <div ref={top} className="scroll-mt-4">
        {problems.length > 0 && (
          <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <p className="font-semibold">{t('erProblems')}</p>
            <ul className="mt-1 space-y-0.5">
              {problems.map((p, i) => <li key={i}>{t(`erFail_${p.step}`, { name: p.name, error: p.error || '', other: p.other || '', fields: (p.fields || []).map((k) => t(LABELS[k] || 'erTrial').toLowerCase()).join(', ') })}</li>)}
            </ul>
          </div>
        )}
        {children.length > 1 && (
          <ol className="mb-4 flex flex-wrap gap-x-1 gap-y-1 border-b border-slate-200">
            {children.map((c, i) => (
              <li key={c.form.id}>
                <button type="button" aria-current={i === at ? 'step' : undefined} onClick={() => goTo(i)}
                  className={`-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-semibold ${i === at ? 'border-pra-blue text-pra-blue' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
                  {!blockerAt(c) && i !== at && <Check size={14} className="text-pra-green" />}{nameOf(c)}
                </button>
              </li>
            ))}
          </ol>
        )}
        {child.looksLike.length > 0 && (
          <SameChild child={child} name={nameOf(child)} decision={decisionOf(child)} onDecide={decide(child)} onFix={() => fixRecord(child)} onReadForm={onReadForm} busy={busy} t={t} lang={lang} />
        )}
        <ChildReview key={child.form.id} child={child} values={valuesOf(child)} unknown={unknownOf(child)} set={change(child.form.id)} setUnknown={(v) => change(child.form.id)('unknown', v)}
          photo={photoOfKid(photos, child)} choice={choices[child.form.id]} onPhoto={(fn) => setChoices((cur) => ({ ...cur, [child.form.id]: fn(cur[child.form.id]) }))}
          lead={child.lead} calendar={calendar} needsLastDay={asked === child.form.id} onReadForm={onReadForm} t={t} lang={lang} />
        {lastStep && (
          <section className="mt-5 rounded-xl bg-slate-50 px-4 py-3">
            <h4 className="text-sm font-bold text-slate-800">{t('erFamily')} <span className="font-normal text-slate-500">· {t(family ? 'erFamilyJoins' : 'erFamilyNew')}</span></h4>
            <div className="mt-2 grid gap-x-5 gap-y-1 sm:grid-cols-[1fr_1.35fr]">
              <p className="text-sm text-slate-600 sm:pt-2">{(adults.length ? adults : contacts.map((c) => c.name).filter(Boolean)).join(' · ')}</p>
              <div>
                <TextInput value={famName} onChange={setFamilyName} aria-label={t('erFamilyName')} className={`input ${family && famName !== family.name ? 'border-sky-200 bg-sky-50' : ''}`} />
                {family && famName !== family.name && <p className="mt-1 flex flex-wrap gap-x-2 text-xs text-slate-500">{t('erNow', { value: family.name })} <LineButton onClick={() => setFamilyName(family.name)}>{t('erKeep')}</LineButton></p>}
                {family && famName === family.name && suggested !== famName && <p className="mt-1 text-xs"><LineButton onClick={() => setFamilyName(null)}>{t('erUse', { value: suggested })}</LineButton></p>}
              </div>
            </div>
          </section>
        )}
      </div>
    </Modal>
  )
}
