import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, CheckCheck, ChevronDown, ChevronRight, Lock, Mail, X } from 'lucide-react'
import { db } from '../lib/db'
import { useT } from '../lib/i18n'
import { useAuth } from '../lib/AuthContext'
import { useData } from '../lib/DataContext'
import { useToast } from '../lib/toast'
import { fmtDay, phoneHas, searchText } from '../lib/leads'
import { enrollmentError } from '../lib/enrollment'
import { allergiesOf, childOf, groupForms, isNote, leftToDo, stageOfForm, startedForms, STAGE_ORDER } from '../lib/enrollmentReview'
import { tidyName } from '../lib/names'
import { ageOf, isPast, isPending, startsLater } from '../lib/studentRecords'
import { photoOfKid, useFormPhotos } from '../lib/useFormPhotos'
import { useOnboardingSources } from '../lib/useOnboardingSources'
import { Card, Checkbox, Empty, Modal, PageHeader, SearchInput, Spinner } from '../components/ui'
import EnrollmentModal from '../components/enrollments/EnrollmentModal'
import FamilyReview from '../components/enrollments/FamilyReview'
import KidFace from '../components/enrollments/KidFace'

async function fetchForms() {
  try { return { forms: await db.enrollments.list(), error: '' } } catch (e) { return { forms: [], error: enrollmentError(e) } }
}
const GROUPS = { record: ['erGroupRecord', 'erGroupRecordHint'], check: ['erGroupCheck', 'erGroupCheckHint'], done: ['erGroupDone', ''] }

/** One child on a family's card: face, name, a grey line, and what is left to do. */
function KidRow({ kid, photo, onRead, t, lang }) {
  const { form, student, todo } = kid
  const name = student?.full_name && kid.stage === 'check' ? student.full_name : tidyName(form.student_name)
  const start = String(student?.start_date || form.data?.student?.start_date || '').slice(0, 10)
  const age = ageOf(student?.dob || form.dob)
  const facts = [
    age != null && (lang === 'vi' ? `${age} tuổi` : `${age} ${age === 1 ? 'year' : 'years'} old`), kid.level,
    student && isPast(student) ? t('erLeft') : !/^\d{4}-/.test(start) ? t('erNoDate') : t(student && !isPending(student) && !startsLater(student) ? 'erStarted' : 'erFirstDay', { date: fmtDay(start, lang) }),
  ].filter(Boolean)
  const allergies = allergiesOf(form)
  return (
    <li className="flex items-start gap-3 py-2">
      <KidFace student={student} photo={photo} name={name} size={44} />
      <div className="min-w-0 flex-1 sm:flex sm:items-start sm:gap-6">
        <div className="min-w-0 sm:flex-1">
          <button type="button" onClick={onRead} title={t('erOpenForm')} className="block max-w-full truncate rounded text-left font-bold text-slate-800 hover:text-pra-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-pra-sky">{name}</button>
          <p className="text-sm text-slate-500">{facts.join(' · ')}</p>
          {(form.photo_consent === 'private' || allergies) && (
            <div className="text-xs font-semibold sm:max-w-xl">
              {form.photo_consent === 'private' && <span className="inline-flex items-center gap-1 text-red-700"><Lock size={11} /> {t('enPhotoPrivate')}</span>}
              {allergies && <p className="truncate text-amber-800" title={allergies}>{t('erAllergies')}: {allergies}</p>}
            </div>
          )}
        </div>
        {kid.stage !== 'done' && (
          <p className={`text-sm sm:w-64 sm:flex-none sm:pt-0.5 ${kid.stage === 'check' ? 'text-slate-600' : 'font-semibold text-amber-800'}`}>
            {todo[0] === 'record' ? t('erTodoRecord') : todo.length ? t('erTodoLook', { list: todo.map((k) => t(`erTodo_${k}`)).join(', ') }) : t('erTodoRead')}
          </p>
        )}
      </div>
    </li>
  )
}

/** One family: who sent the forms, each child, and one button. */
function FamilyRow({ group, photos, onReview, onRead, t, lang }) {
  const p = group.parent
  const done = group.stage === 'done'
  return (
    <li className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-6 sm:px-5">
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs text-slate-500">
          <span className="font-semibold text-slate-600">{tidyName(p.parent_name)}</span>{[p.parent_phone, t('erSent', { date: fmtDay(group.received, lang) })].filter(Boolean).map((x) => ` · ${x}`)}
        </p>
        <ul>{group.kids.map((k) => <KidRow key={k.form.id} kid={k} photo={photoOfKid(photos, k)} onRead={() => onRead(k.form)} t={t} lang={lang} />)}</ul>
      </div>
      <div className="flex-none sm:w-28 sm:text-right">
        {!done && <button type="button" className={group.stage === 'record' ? 'btn-primary' : 'btn-secondary'} onClick={onReview}>{t('erReview')} <ArrowRight size={15} /></button>}
      </div>
    </li>
  )
}

// Enrollment forms parents have sent from pra.edu.vn, as an inbox: each family once, under what
// it still needs. Each form arrives by itself (the website calls adm_enroll_submit). A family The
// Current does not know yet gets a pending student straight away; a family already here waits
// until the office reviews it. Review does the rest in one window: components/enrollments/FamilyReview.jsx.
export default function Enrollments() {
  const { t, lang } = useT()
  const toast = useToast()
  const { isSuper, me } = useAuth()
  const { students, families, teachers, fees, calendar, refresh } = useData()
  // Invoices and leads for the new-student checklist; the forms themselves come from this page.
  const sources = useOnboardingSources(true)
  const [params, setParams] = useSearchParams()
  const [state, setState] = useState(null)
  const [q, setQ] = useState('')
  const [toCheck, setToCheck] = useState(false)
  const [showDone, setShowDone] = useState(false)
  // A link from a student's checklist opens their form: /enrollments?form=<id>; Home opens a review: ?review=<id>.
  const [openId, setOpenId] = useState(() => params.get('form'))
  const [reviewId, setReviewId] = useState(() => params.get('review'))
  const [marking, setMarking] = useState(null) // the forms about to be marked checked in one go
  const [skipped, setSkipped] = useState([]) // families put off with Skip for now, by form id: they come up again last
  const [busy, setBusy] = useState(false)
  const [notes, setNotes] = useState([]) // what a person should know after a save that went through

  useEffect(() => { let on = true; fetchForms().then((s) => on && setState(s)); return () => { on = false } }, [])
  const forms = state?.forms
  const reload = async () => { await refresh?.(); await sources.reload(); setState(await fetchForms()) }
  const checklist = {
    ctx: { students, families, invoices: sources.invoices, enrollments: forms || null, leads: sources.leads, loaded: sources.loaded && !!forms, teachers, schoolYear: fees?.schoolYear },
    me, onChanged: reload,
  }
  const clearLink = () => { if (params.get('form') || params.get('review')) setParams({}, { replace: true }) }
  const closeForm = () => { setOpenId(null); clearLink() }
  const closeReview = () => { setReviewId(null); clearLink() }
  const put = (row) => setState((st) => ({ ...st, forms: st.forms.map((f) => (f.id === row.id ? row : f)) }))

  const byId = useMemo(() => new Map((students || []).map((s) => [s.id, s])), [students])
  const groups = useMemo(() => groupForms(forms || [], students || []).map((g) => ({
    ...g,
    kids: g.kids.map((k) => {
      const child = childOf(k, { students: students || [], leads: sources.leads, schoolYear: fees?.schoolYear })
      return { ...k, student: child.student, child, level: child.fields.level.suggest }
    }),
  })), [forms, students, sources.leads, fees?.schoolYear])

  const needle = searchText(q)
  const found = groups.filter((g) => !needle || g.forms.some((f) => [f.student_name, f.parent_name, f.parent_email, f.parent_phone, f.applying_for, byId.get(f.student_id)?.full_name].some((v) => searchText(v).includes(needle)) || phoneHas(f.parent_phone, q)))
  const sections = STAGE_ORDER.map((stage) => ({ stage, list: found.filter((g) => g.stage === stage) }))
  const doneOpen = showDone || !!needle
  const shownForms = sections.filter((s) => s.stage !== 'done' || doneOpen).flatMap((s) => s.list).flatMap((g) => g.kids).filter((k) => !k.student?.photo).flatMap((k) => [k.form, ...k.older]).map((f) => f.id)
  const photos = useFormPhotos(shownForms)
  const old = startedForms(forms, students)
  const waiting = (forms || []).filter((f) => !f.checked_at).length

  const open = (forms || []).find((f) => f.id === openId) || null
  // Families still waiting, in the order of the page: Review goes from one to the next.
  const queue = STAGE_ORDER.slice(0, 2).flatMap((stage) => groups.filter((g) => g.stage === stage))
  const review = queue.find((g) => g.forms.some((f) => f.id === reviewId)) || null
  const place = review ? queue.indexOf(review) : -1
  const nextAfter = (putOff) => { const others = queue.filter((g) => g !== review); return others.find((g) => !g.forms.some((f) => putOff.includes(f.id))) || others[0] || null }
  const skip = () => {
    const all = queue.every((g) => g === review || g.forms.some((f) => skipped.includes(f.id)))
    const next = all ? queue[(place + 1) % queue.length] : nextAfter(skipped)
    setSkipped(all ? [] : [...skipped, review.key]); setReviewId(next.key)
  }

  const check = async (f, checked) => {
    try {
      put(await db.enrollments.patch(f.id, { checked_at: checked ? new Date().toISOString() : null }))
      if (checked) closeForm()
    } catch (e) { toast.error(enrollmentError(e)) }
  }
  const markOld = async () => {
    setBusy(true)
    let n = 0
    try {
      for (const f of marking) { put(await db.enrollments.patch(f.id, { checked_at: new Date().toISOString() })); n++ }
    } catch (e) { toast.error(enrollmentError(e)) }
    setBusy(false); setMarking(null)
    if (n) toast(t('erMarked', { n }))
  }
  // Add pending student goes through the review, which looks for a record of the same child first.
  const makeStudent = async (f) => {
    try {
      if (f.checked_at) put(await db.enrollments.patch(f.id, { checked_at: null }))
      setOpenId(null); setReviewId(f.id)
    } catch (e) { toast.error(enrollmentError(e)) }
  }
  const remove = async (f) => {
    if (!confirm(t('enDeleteConfirm', { name: f.student_name }))) return
    try {
      await db.enrollments.remove(f.id)
      setState((st) => ({ ...st, forms: st.forms.filter((x) => x.id !== f.id) })); closeForm(); toast(t('deletedName', { name: f.student_name }))
    } catch (e) { toast.error(enrollmentError(e)) }
  }
  // After a review was saved: everything is read again, and when nothing is left for that family the next one opens.
  const reviewed = async ({ saved, problems }) => {
    const next = nextAfter(skipped)
    await refresh?.()
    const fresh = await fetchForms()
    if (fresh.error) toast.error(t('erReloadFailed', { error: fresh.error }))
    else setState(fresh)
    if (saved.length) toast(t('erSaved', { names: saved.join(', ') }))
    setNotes(problems.filter(isNote))
    if (problems.some((p) => !isNote(p))) return
    const waits = groupForms(fresh.forms).filter((g) => g.stage !== 'done')
    if (waits.some((g) => g.forms.some((f) => f.id === review.key))) setSkipped((cur) => [...cur, review.key]) // a child was left for later
    // Something to know is shown on the page, so the next window does not open over it.
    if (next && !fresh.error && !problems.length) setReviewId(next.key)
    else { closeReview(); if (!fresh.error && !waits.length) toast.info(t('erAllDone')) }
  }

  if (!forms) return <Spinner />
  const total = (list) => { const n = list.reduce((sum, g) => sum + g.forms.length, 0); return t(n === 1 ? 'erFormsOne' : 'erFormsN', { n }) }

  return (
    <div className="space-y-5">
      <PageHeader title={t('enrollNav')} subtitle={t('enSubtitle')}>
        <Link to="/emails?tab=enroll_family" className="btn-secondary"><Mail size={16} /> {t('mailButton')}</Link>
      </PageHeader>

      {state.error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</div>}

      {notes.length > 0 && !review && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <ul className="min-w-0 flex-1 space-y-1">{notes.map((p, i) => <li key={i}>{t(`erFail_${p.step}`, { name: p.name, error: p.error || '', other: p.other || '' })}</li>)}</ul>
          <button type="button" className="rounded p-1 hover:bg-amber-100" aria-label={t('close')} onClick={() => setNotes([])}><X size={16} /></button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <SearchInput value={q} onChange={setQ} placeholder={t('enSearch')} aria-label={t('enSearch')} className="w-full sm:w-80" />
        <Checkbox checked={toCheck} onChange={setToCheck} label={`${t('enToCheckOnly')} · ${waiting}`} />
        {old.length > 0 && <button type="button" className="btn-ghost sm:ml-auto" onClick={() => setMarking(old)}><CheckCheck size={16} /> {t(old.length === 1 ? 'erMarkStartedOne' : 'erMarkStarted', { n: old.length })}</button>}
      </div>

      {forms.length === 0 && !state.error && <Empty text={t('enNone')}><p className="mt-1">{t('enNoneHint')}</p></Empty>}
      {forms.length > 0 && (found.length === 0 || (!!needle && !sections.some(({ stage, list }) => list.length && !(stage === 'done' && toCheck)))) && <Empty text={t('noMatches')} />}
      {forms.length > 0 && !needle && queue.length === 0 && <Empty text={t('erNothingWaits')} />}

      {sections.map(({ stage, list }) => {
        if (!list.length || (stage === 'done' && toCheck)) return null
        const folded = stage === 'done' && !doneOpen
        const [title, hint] = GROUPS[stage]
        return (
          <section key={stage} aria-label={t(title)}>
            {stage === 'done' ? (
              <button type="button" aria-expanded={!folded} onClick={() => setShowDone((v) => !v)} className="mb-2 flex items-center gap-1.5 rounded text-base font-bold text-slate-700 hover:text-pra-blue">
                {folded ? <ChevronRight size={18} /> : <ChevronDown size={18} />}{t(title)} <span className="text-sm font-normal text-slate-500">{total(list)}</span>
              </button>
            ) : (
              <div className="mb-2">
                <h2 className="text-base font-bold text-slate-800">{t(title)} <span className="ml-1 text-sm font-normal text-slate-500">{total(list)}</span></h2>
                <p className="text-sm text-slate-500">{t(hint)}</p>
              </div>
            )}
            {!folded && (
              <Card className={`!p-0 ${stage === 'record' ? '!border-amber-300' : ''}`}>
                <ul className="divide-y divide-slate-100">
                  {list.map((g) => (
                    <FamilyRow key={g.key} group={{ ...g, kids: g.kids.map((k) => ({ ...k, todo: leftToDo(k.child, { hasPhoto: !!photoOfKid(photos, k) }) })) }} photos={photos}
                      onReview={() => setReviewId(g.key)} onRead={(f) => setOpenId(f.id)} t={t} lang={lang} />
                  ))}
                </ul>
              </Card>
            )}
          </section>
        )
      })}

      {review && (
        <FamilyReview key={review.key} group={review} position={queue.length > 1 ? { n: place + 1, total: queue.length } : null}
          students={students} families={families} leads={sources.leads} schoolYear={fees?.schoolYear} calendar={calendar} me={me}
          onClose={closeReview} onSkip={queue.length > 1 ? skip : null}
          onSaved={reviewed} onRefresh={refresh} onReadForm={(f) => setOpenId(f.id)} t={t} lang={lang} />
      )}
      {open && (
        <EnrollmentModal value={open} student={byId.get(open.student_id)} isSuper={isSuper} onClose={review ? () => setOpenId(null) : closeForm}
          onReview={!review && stageOfForm(open) !== 'done' ? () => { setOpenId(null); setReviewId(open.id) } : null} reading={!!review}
          onCheck={check} onMakeStudent={makeStudent} onDelete={remove} checklist={checklist} t={t} lang={lang} />
      )}
      {marking && (
        <Modal open onClose={() => !busy && setMarking(null)} title={t(marking.length === 1 ? 'erMarkTitleOne' : 'erMarkTitle', { n: marking.length })}
          footer={(<>
            <button type="button" className="btn-secondary" disabled={busy} onClick={() => setMarking(null)}>{t('cancel')}</button>
            <button type="button" className="btn-primary" disabled={busy} onClick={markOld}>{busy ? t('saving') : t('erMarkGo')}</button>
          </>)}>
          <p className="text-sm text-slate-600">{t('erMarkText')}</p>
          <p className="mt-3 text-sm text-slate-800">{marking.map((f) => byId.get(f.student_id)?.full_name || f.student_name).join(', ')}</p>
        </Modal>
      )}
    </div>
  )
}
