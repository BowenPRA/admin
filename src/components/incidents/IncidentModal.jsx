import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, MapPin, Pencil, Printer, Siren, Trash2, UserRound } from 'lucide-react'
import { db, genId } from '../../lib/db'
import { fmtDay } from '../../lib/leads'
import { whoName } from '../../lib/todos'
import { mergeFiles, prepareTodoFile } from '../../lib/todoFiles'
import { incidentFileUrl, removeIncidentFiles, uploadIncidentFile } from '../../lib/incidentFiles'
import {
  INCIDENT_FIELDS, INCIDENT_STATUSES, SEVERITIES, TYPES, classesOf, incidentProblem, label, severityOf, staffPeople, studentsOf, timeText, typeLabel, whoLine,
} from '../../lib/incidents'
import { useToast } from '../../lib/toast'
import { Field, Modal, Select, TextArea, TextInput } from '../ui'
import TodoFiles from '../todos/TodoFiles'
import { SeverityChip, StudentChips, StudentPicker, TypeChip } from './IncidentBits'

const MAX_FILES = 10

function Heading({ children, n }) {
  return (
    <h4 className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-pra-navy">
      {children}{n > 0 && <span className="rounded-full bg-sky-100 px-1.5 text-[11px] text-sky-800">{n}</span>}
    </h4>
  )
}

function Fact({ icon: Icon, tone, label: name, children }) {
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      <span className={`mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-lg ${tone}`}><Icon size={16} /></span>
      <div className="min-w-0">
        <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{name}</div>
        <div className="text-[15px] text-slate-900">{children}</div>
      </div>
    </div>
  )
}

/** One part of the report, as written; left out when empty. */
function Part({ title, text }) {
  if (!String(text || '').trim()) return null
  return (
    <section>
      <Heading>{title}</Heading>
      <p className="whitespace-pre-wrap text-base leading-relaxed text-slate-800">{text}</p>
    </section>
  )
}

/**
 * One incident. A saved one opens to be read: the status buttons, the facts, each part of
 * the report and its pictures, with Edit and Print. A new one opens as the form.
 * `onSave(row)` gets the whole row for a new incident and only the changed fields (plus
 * id) for a saved one, so two people changing different parts do not undo each other;
 * it resolves to the saved incident, or null.
 */
export default function IncidentModal({ value, ...props }) {
  const [editing, setEditing] = useState(!value.id)
  return editing
    ? <IncidentForm value={value} {...props} onCancel={value.id ? () => setEditing(false) : props.onClose} onSaved={() => setEditing(false)} />
    : <IncidentView value={value} {...props} onEdit={() => setEditing(true)} />
}

function IncidentView({ value: x, students, teachers, canDelete, saving, onClose, onStatus, onDelete, onEdit, t, lang }) {
  const files = x.files || []
  const list = studentsOf(x, students)
  const staff = x.kind === 'staff'
  const stamp = [
    `#${x.number}`,
    x.created_at && x.created_by && t('ldAddedBy', { name: whoName(x.created_by, teachers, lang), date: fmtDay(x.created_at, lang) }),
    x.updated_at && x.updated_by && x.updated_at !== x.created_at && t('ldChangedBy', { name: whoName(x.updated_by, teachers, lang), date: fmtDay(x.updated_at, lang) }),
  ].filter(Boolean).join(' · ')
  const sv = severityOf(x.severity)

  return (
    <Modal open wide onClose={onClose} title={`${typeLabel(x, lang)} · ${whoLine(x, students) || '?'}`} subtitle={stamp}
      footer={<>
        <Link to={`/print/incident/${x.id}`} className="btn-secondary mr-auto"><Printer size={15} /> {t('incPrint')}</Link>
        <button type="button" className="btn-secondary" onClick={onEdit}><Pencil size={15} /> {t('incEdit')}</button>
        <button type="button" className="btn-primary" onClick={onClose}>{t('close')}</button>
      </>}>
      <div className="space-y-6">
        <section>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('status')}>
            {INCIDENT_STATUSES.map((s) => {
              const on = x.status === s.id
              return (
                <button key={s.id} type="button" aria-pressed={on} disabled={saving} onClick={() => !on && onStatus(s.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors disabled:cursor-wait ${on ? `${s.solid} shadow-sm` : `bg-white text-slate-600 ring-1 ring-slate-200 hover:text-slate-900 ${s.hover}`}`}>
                  <span className={`h-2.5 w-2.5 rounded-full ${on ? 'bg-white' : s.dot}`} />{label(s, lang)}
                </button>
              )
            })}
            {canDelete && (
              <>
                <span className="mx-1 hidden h-6 w-px bg-slate-200 sm:block" />
                <button type="button" disabled={saving} onClick={() => onDelete(x)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold text-red-600 ring-1 ring-red-200 transition-colors hover:bg-red-600 hover:text-white disabled:cursor-wait">
                  <Trash2 size={14} />{t('incDelete')}
                </button>
              </>
            )}
          </div>
          <p className="mt-2 text-[13px] text-slate-600">{x.status === 'closed' ? t('incClosedHint') : t('incOpenHint')}</p>
        </section>

        <section className="grid gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Fact icon={CalendarDays} tone="bg-indigo-100 text-indigo-700" label={t('incWhen')}>
            {fmtDay(x.happened_on, lang)}{x.happened_at && <span className="ml-1.5 text-slate-500">{timeText(x.happened_at)}</span>}
          </Fact>
          <Fact icon={UserRound} tone="bg-sky-100 text-sky-700" label={staff ? t('incStaffMember') : t('incStudents')}>
            {staff ? x.staff_name : list.length > 1 ? t('incNStudents', { n: list.length }) : whoLine(x, students) || '?'}
            {!staff && x.class_label && <span className="ml-1.5 text-slate-500">{x.class_label}</span>}
          </Fact>
          <Fact icon={MapPin} tone="bg-violet-100 text-violet-700" label={t('incWhere')}>{x.location || <span className="text-slate-400">-</span>}</Fact>
          <Fact icon={Siren} tone={sv ? sv.tone : 'bg-slate-200/70 text-slate-600'} label={t('incTypeSeverity')}>
            <span className="flex flex-wrap gap-1.5 pt-0.5"><TypeChip x={x} lang={lang} /><SeverityChip id={x.severity} lang={lang} /></span>
          </Fact>
        </section>

        {!staff && list.length > 1 && <StudentChips list={list} t={t} />}

        <Part title={t('incWhat')} text={x.description} />
        <Part title={t(staff ? 'incActionStaff' : 'incAction')} text={x.action_taken} />
        <Part title={t('incWitnesses')} text={x.witnesses} />
        {!staff && (x.teacher_on_duty || x.main_teacher) && (
          <section className="grid gap-4 sm:grid-cols-2">
            <Part title={t('incOnDuty')} text={x.teacher_on_duty} />
            <Part title={t('incMainTeacher')} text={x.main_teacher} />
          </section>
        )}
        {!staff && (x.parent_contact
          ? <Part title={t('incParents')} text={x.parent_contact} />
          : <p className="rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-800 ring-1 ring-amber-200">{t('incParentsMissing')}</p>)}
        {files.length > 0 && (
          <section>
            <Heading n={files.length}>{t('incPictures')}</Heading>
            <TodoFiles items={files} readOnly urlOf={incidentFileUrl} t={t} />
          </section>
        )}
        <Part title={t('incFollowUp')} text={x.follow_up} />
      </div>
    </Modal>
  )
}

function IncidentForm({ value: live, students, teachers, places, onClose, onCancel, onSave, onSaved, t, lang }) {
  const toast = useToast()
  // The incident as it was when the form opened: what is saved is what differs from it, so a
  // change that comes in from someone else while the form is open is not undone.
  const [value] = useState(live)
  const [s, setS] = useState(value)
  const [busy, setBusy] = useState(false)
  // Kept for a second try after a failed one: a new incident's id, and the files already stored.
  const newId = useRef(null)
  const uploaded = useRef(new Map())
  // The class follows the students picked until someone types in it.
  const [classTyped, setClassTyped] = useState(!!value.id && value.class_label !== classesOf(studentsOf(value, students)))
  const set = (k) => (v) => setS((cur) => ({ ...cur, [k]: v }))
  const isNew = !s.id
  const staff = s.kind === 'staff'
  const people = staffPeople(teachers)
  const files = s.files || []
  const sv = severityOf(s.severity)

  const setStudents = (ids) => setS((cur) => ({ ...cur, student_ids: ids, class_label: classTyped ? cur.class_label : classesOf(studentsOf({ student_ids: ids }, students)) }))
  const setClass = (v) => { setClassTyped(true); set('class_label')(v) }
  const setStaff = (v) => setS((cur) => ({ ...cur, staff_name: v, staff_email: people.find((p) => p.label === v.trim())?.email || '' }))

  const run = async (fn) => { setBusy(true); try { await fn() } catch (e) { toast.error(e.message || String(e)) } finally { setBusy(false) } }
  const same = (a, b) => JSON.stringify(a ?? '') === JSON.stringify(b ?? '')
  const changed = Object.fromEntries(INCIDENT_FIELDS.filter((k) => !same(s[k], value[k])).map((k) => [k, typeof s[k] === 'string' && k !== 'happened_at' ? s[k].trim() : s[k]]))
  const filesChanged = files.length !== (value.files || []).length || files.some((f, i) => f !== (value.files || [])[i])

  const addFiles = (picked) => run(async () => {
    const ready = []
    for (const f of picked) ready.push({ ...(await prepareTodoFile(f)), added_at: new Date().toISOString() })
    setS((cur) => ({ ...cur, files: [...(cur.files || []), ...ready.map((p) => ({ ...p, size: p.blob.size }))] }))
  })
  const removeFile = (i) => setS((cur) => ({ ...cur, files: cur.files.filter((_, n) => n !== i) }))

  const save = (e) => {
    e?.preventDefault()
    const problem = incidentProblem(s)
    if (problem) return toast.error(t(problem))
    if (!isNew && !Object.keys(changed).length && !filesChanged) return onCancel()
    return run(async () => {
      const id = s.id || (newId.current ||= genId())
      // Files picked in this form are stored now; the ones already saved are kept as they are.
      const stored = []
      for (const f of files) {
        if (f.blob && !uploaded.current.has(f)) uploaded.current.set(f, await uploadIncidentFile(id, f))
        stored.push(f.blob ? uploaded.current.get(f) : f)
      }
      const gone = [...(value.files || []), ...uploaded.current.values()].filter((f) => f.path && !stored.some((x) => x.path === f.path))
      const trimmed = Object.fromEntries(Object.entries(s).map(([k, v]) => [k, typeof v === 'string' && k !== 'happened_at' ? v.trim() : v]))
      const saved = await onSave(isNew ? { ...trimmed, id, files: stored } : { id, ...changed, ...(filesChanged ? { files: mergeFiles((await db.incidents.get(id))?.files, value.files, stored) } : {}) })
      if (saved && gone.length) removeIncidentFiles(gone).catch((err) => console.warn('Incident files not removed:', err.message))
      if (saved && !isNew) onSaved()
    })
  }

  const title = isNew ? t(staff ? 'incNewStaff' : 'incNewStudent') : t('incEditTitle', { n: value.number })
  return (
    <Modal open wide onClose={() => { if ((!Object.keys(changed).length && !filesChanged) || confirm(t('incDiscard'))) onClose() }} title={title} subtitle={isNew ? t(staff ? 'incNewStaffHint' : 'incNewStudentHint') : whoLine(value, students)}
      footer={<>
        <button type="button" className="btn-secondary" onClick={onCancel}>{t('cancel')}</button>
        <button type="submit" form="incident-form" className="btn-primary" disabled={busy}>{busy ? t('saving') : isNew ? t('incSaveNew') : t('save')}</button>
      </>}>
      <form id="incident-form" onSubmit={save} className="space-y-5">
        <datalist id="inc-people">{people.map((p) => <option key={p.email || p.label} value={p.label} />)}</datalist>
        <datalist id="inc-places">{places.map((p) => <option key={p} value={p} />)}</datalist>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label={t('incDate')}><TextInput type="date" value={s.happened_on} onChange={set('happened_on')} required /></Field>
          <Field label={t('incTime')} hint={t('incTimeHint')}><TextInput type="time" value={timeText(s.happened_at)} onChange={set('happened_at')} /></Field>
          <Field label={t('incType')}>
            <Select value={s.type} onChange={set('type')} options={TYPES.map((x) => ({ value: x.id, label: typeLabel({ kind: s.kind, type: x.id }, lang) }))} />
          </Field>
          <Field label={t('incSeverity')}>
            <Select value={s.severity || ''} onChange={set('severity')} options={[{ value: '', label: t('incNoSeverity') }, ...SEVERITIES.map((x) => ({ value: x.id, label: label(x, lang) }))]} />
          </Field>
        </div>
        {sv && <p className={`-mt-2 rounded-lg px-3 py-2 text-[13px] ${sv.tone}`}>{sv.hint[lang === 'vi' ? 1 : 0]}</p>}

        <div className="border-t border-slate-100 pt-4">
          {staff ? (
            <Field label={t('incStaffMember')} hint={t('incStaffHint')}>
              <TextInput value={s.staff_name} onChange={setStaff} list="inc-people" autoFocus={isNew} maxLength={120} />
            </Field>
          ) : (
            <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
              <div><span className="label">{t('incStudents')}</span><StudentPicker value={s.student_ids || []} onChange={setStudents} students={students} t={t} /></div>
              <Field label={t('incClass')} hint={t('incClassHint')}><TextInput value={s.class_label} onChange={setClass} maxLength={80} /></Field>
            </div>
          )}
          <Field label={t('incWhere')} className="mt-3"><TextInput value={s.location} onChange={set('location')} list="inc-places" placeholder={t('incWherePlaceholder')} maxLength={120} /></Field>
        </div>

        <div className="space-y-3 border-t border-slate-100 pt-4">
          <Field label={t('incWhat')} hint={t(staff ? 'incWhatStaffHint' : 'incWhatHint')}><TextArea rows={5} value={s.description} onChange={set('description')} /></Field>
          <Field label={t(staff ? 'incActionStaff' : 'incAction')} hint={t(staff ? 'incActionStaffHint' : 'incActionHint')}><TextArea rows={3} value={s.action_taken} onChange={set('action_taken')} /></Field>
          <Field label={t('incWitnesses')} hint={t('incWitnessesHint')}><TextInput value={s.witnesses} onChange={set('witnesses')} maxLength={300} /></Field>
          {!staff && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t('incOnDuty')}><TextInput value={s.teacher_on_duty} onChange={set('teacher_on_duty')} list="inc-people" maxLength={120} /></Field>
              <Field label={t('incMainTeacher')}><TextInput value={s.main_teacher} onChange={set('main_teacher')} list="inc-people" maxLength={120} /></Field>
            </div>
          )}
          {!staff && <Field label={t('incParents')} hint={t('incParentsHint')}><TextArea rows={2} value={s.parent_contact} onChange={set('parent_contact')} /></Field>}
        </div>

        <div className="border-t border-slate-100 pt-4">
          <Heading n={files.length}>{t('incPictures')}</Heading>
          <TodoFiles items={files} onAdd={addFiles} onRemove={removeFile} busy={busy} urlOf={incidentFileUrl}
            hint={t(staff ? 'incFilesHintStaff' : 'incFilesHint', { n: MAX_FILES })} t={t} />
        </div>

        <div className="border-t border-slate-100 pt-4">
          <Field label={t('incFollowUp')} hint={t('incFollowUpHint')}><TextArea rows={3} value={s.follow_up} onChange={set('follow_up')} /></Field>
        </div>
      </form>
    </Modal>
  )
}
