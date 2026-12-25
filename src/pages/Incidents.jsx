import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Camera, Plus, UserRoundPlus } from 'lucide-react'
import { db } from '../lib/db'
import { useT } from '../lib/i18n'
import { useAuth } from '../lib/AuthContext'
import { useData } from '../lib/DataContext'
import { useToast } from '../lib/toast'
import { fmtDay, todayIso } from '../lib/leads'
import { foldName } from '../lib/names'
import {
  INCIDENT_STATUSES, TYPES, blankIncident, byNewest, canDeleteIncident, incidentsError, label, severityOf, statusOfIncident, timeText, typeLabel, typeOf, whoLine,
} from '../lib/incidents'
import { removeIncidentFiles } from '../lib/incidentFiles'
import { Card, Empty, PageHeader, SearchInput, Spinner } from '../components/ui'
import IncidentModal from '../components/incidents/IncidentModal'
import { SeverityChip, StatusChip, TypeChip } from '../components/incidents/IncidentBits'
import useOnReturn from '../components/leads/useOnReturn'

// One incident in the list: who, then one quiet line with its number, where and the
// start of what happened. The day, the type and the status sit in their own columns
// (under it on a phone). The left edge is the colour of its type; a serious one is red.
function IncidentRow({ x, students, onOpen, t, lang }) {
  const files = (x.files || []).length
  const edge = x.severity === 'serious' ? 'border-l-red-600' : typeOf(x.type).bar
  const who = whoLine(x, students) || '?'
  return (
    <li className={`flex cursor-pointer items-start gap-3 border-b border-l-4 border-b-slate-100 py-3.5 pl-3 pr-4 transition-colors hover:bg-sky-50/50 sm:items-center ${edge}`} onClick={onOpen}>
      <div className="w-14 flex-none text-sm sm:w-28">
        <div className="font-semibold text-slate-800">{fmtDay(x.happened_on, lang)}</div>
        {x.happened_at && <div className="text-[13px] tabular-nums text-slate-500">{timeText(x.happened_at)}</div>}
      </div>
      <div className="min-w-0 flex-1">
        <button type="button" className="text-left text-base font-semibold leading-snug text-slate-900 hover:text-pra-blue focus:outline-none focus-visible:underline">
          {who}{x.kind === 'student' && x.class_label && <span className="ml-2 text-sm font-normal text-slate-500">{x.class_label}</span>}
        </button>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-slate-600">
          <span className="font-semibold tabular-nums text-slate-400">#{x.number}</span>
          <span className="flex gap-1.5 sm:hidden"><TypeChip x={x} lang={lang} /><SeverityChip id={x.severity} lang={lang} /></span>
          {x.location && <span>{x.location}</span>}
          {files > 0 && <span className="inline-flex items-center gap-1 text-violet-700" title={t('incPictures')}><Camera size={13} />{files}</span>}
          {x.kind === 'student' && !x.parent_contact && <span className="text-amber-700">{t('incParentsNotYet')}</span>}
        </div>
        {x.description && <p className="mt-1 line-clamp-1 text-[13px] text-slate-500">{x.description}</p>}
      </div>
      <div className="hidden w-40 flex-none flex-wrap gap-1.5 sm:flex"><TypeChip x={x} lang={lang} /><SeverityChip id={x.severity} lang={lang} /></div>
      <div className="flex w-auto flex-none justify-end sm:w-32"><StatusChip id={x.status} lang={lang} /></div>
    </li>
  )
}

// Incident reports. Anyone on staff writes and reads student incidents (a teacher sees the
// ones they wrote and the ones about students in their classes); staff incidents are for
// office accounts only. Takes over from the Word reports in the shared drive.
export default function Incidents() {
  const { t, lang } = useT()
  const toast = useToast()
  const { isOffice, me } = useAuth()
  const { students, teachers } = useData()
  const [params, setParams] = useSearchParams()
  const [state, setState] = useState(null)
  const [kind, setKind] = useState('student')
  const [status, setStatus] = useState('')
  const [type, setType] = useState('')
  const [q, setQ] = useState('')
  const [openId, setOpenId] = useState(null)
  const [draft, setDraft] = useState(null)
  const [saving, setSaving] = useState('')

  useEffect(() => {
    let on = true
    db.incidents.list().then((rows) => on && setState({ rows, error: '' })).catch((e) => on && setState({ rows: [], error: incidentsError(e) }))
    return () => { on = false }
  }, [])
  // Nobody asked for this one: if it fails, what is on screen stays.
  useOnReturn(() => db.incidents.list().then((list) => setState({ rows: list, error: '' })).catch(() => {}))
  const rows = state?.rows
  const put = (row) => setState((st) => ({ ...st, rows: st.rows.some((x) => x.id === row.id) ? st.rows.map((x) => (x.id === row.id ? row : x)) : [...st.rows, row] }))
  const myEmail = me?.email || ''

  // A link such as /incidents?n=12 opens that incident.
  const wanted = params.get('n')
  const shown = openId === 'new' ? draft
    : (openId && rows?.find((x) => x.id === openId)) || (wanted && rows?.find((x) => String(x.number) === wanted)) || null
  const close = () => { setOpenId(null); setDraft(null); if (wanted) setParams({}, { replace: true }) }
  const start = (k) => { setDraft(blankIncident(k, todayIso())); setOpenId('new') }

  // Places already written, most used first, for the Where box.
  const places = useMemo(() => {
    const n = new Map()
    for (const x of rows || []) { const p = String(x.location || '').trim(); if (p) n.set(p, (n.get(p) || 0) + 1) }
    return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([p]) => p).slice(0, 30)
  }, [rows])

  const counts = useMemo(() => Object.fromEntries(['student', 'staff'].map((k) => {
    const of = (rows || []).filter((x) => x.kind === k)
    return [k, { all: of.length, open: of.filter((x) => x.status !== 'closed').length }]
  })), [rows])
  const TABS = [
    { id: 'student', label: t('incTabStudents') },
    ...(isOffice ? [{ id: 'staff', label: t('incTabStaff') }] : []),
  ]

  const needle = foldName(q)
  const list = (rows || []).filter((x) => x.kind === kind
    && (!status || x.status === status)
    && (!type || x.type === type)
    && (!needle || [whoLine(x, students), x.class_label, x.location, x.description, x.action_taken, x.follow_up, x.teacher_on_duty, x.main_teacher, `#${x.number}`]
      .some((v) => foldName(v).includes(needle))))
    .sort(byNewest)
  const filtersOn = !!(status || type || q)
  const clearFilters = () => { setStatus(''); setType(''); setQ('') }

  const changeStatus = async (x, next) => {
    setSaving(x.id)
    try {
      put(await db.incidents.patch(x.id, { status: next, updated_by: myEmail }))
      toast(`#${x.number}: ${label(statusOfIncident(next), lang)}`)
    } catch (e) { toast.error(incidentsError(e)) } finally { setSaving('') }
  }

  /** Saves a new incident (whole row) or the changed fields of one; resolves to the saved incident, or null. */
  const save = async (row) => {
    try {
      const isNew = !rows.some((x) => x.id === row.id)
      const saved = isNew
        ? await db.incidents.save({ ...row, created_by: myEmail, updated_by: myEmail })
        : await db.incidents.patch(row.id, { ...row, updated_by: myEmail })
      put(saved); toast(t('incSaved', { n: saved.number }))
      if (isNew) { setDraft(null); setOpenId(saved.id) }
      return saved
    } catch (e) { toast.error(incidentsError(e)); return null }
  }
  const remove = async (x) => {
    if (!confirm(t('incConfirmDelete', { n: x.number }))) return
    try {
      await db.incidents.remove(x.id)
      removeIncidentFiles(x.files).catch((e) => console.warn('Incident files not removed:', e.message))
      setState((st) => ({ ...st, rows: st.rows.filter((y) => y.id !== x.id) })); close(); toast(t('deletedName', { name: `#${x.number}` }))
    } catch (e) { toast.error(incidentsError(e)) }
  }

  if (!rows) return <Spinner />
  const error = state.error
  const serious = list.filter((x) => x.status !== 'closed' && severityOf(x.severity)?.id === 'serious').length

  return (
    <div className="space-y-5">
      <PageHeader title={t('incNav')} subtitle={t(isOffice ? 'incSubtitleOffice' : 'incSubtitle')}>
        {isOffice && <button className="btn-secondary" disabled={!!error} onClick={() => { setKind('staff'); start('staff') }}><UserRoundPlus size={16} /> {t('incNewStaff')}</button>}
        <button className="btn-primary" disabled={!!error} onClick={() => { setKind('student'); start('student') }}><Plus size={16} /> {t('incNewStudent')}</button>
      </PageHeader>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <Card className="overflow-hidden !p-0">
        {TABS.length > 1 && (
          <div className="no-scrollbar flex gap-1 overflow-x-auto border-b border-slate-100 px-2 pt-2">
            {TABS.map((v) => {
              const on = kind === v.id
              const n = counts[v.id].open
              return (
                <button key={v.id} type="button" aria-pressed={on} onClick={() => setKind(v.id)}
                  className={`-mb-px flex flex-none items-center gap-2 border-b-[3px] px-3 py-2.5 text-[15px] font-semibold transition-colors ${on ? 'border-pra-blue text-pra-blue' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
                  {v.label}
                  <span title={t('incOpenCount', { n })} className={`min-w-[1.5rem] rounded-full px-1.5 py-px text-center text-xs font-bold tabular-nums ${on ? 'bg-pra-blue text-white' : n ? 'bg-sky-100 text-sky-800' : 'bg-slate-100 text-slate-400'}`}>{n}</span>
                </button>
              )
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-3">
          <SearchInput value={q} onChange={setQ} placeholder={t(kind === 'staff' ? 'incSearchStaff' : 'incSearch')} className="w-full sm:w-64" />
          <select className="input w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label={t('status')}>
            <option value="">{t('incAnyStatus')}</option>
            {INCIDENT_STATUSES.map((s) => <option key={s.id} value={s.id}>{label(s, lang)}</option>)}
          </select>
          <select className="input w-auto" value={type} onChange={(e) => setType(e.target.value)} aria-label={t('incType')}>
            <option value="">{t('incAnyType')}</option>
            {TYPES.map((x) => <option key={x.id} value={x.id}>{typeLabel({ kind, type: x.id }, lang)}</option>)}
          </select>
          {filtersOn && <button className="btn-ghost text-xs" onClick={clearFilters}>{t('clearFilters')}</button>}
          {serious > 0 && <span className="chip bg-red-100 text-red-700">{t('incSeriousOpen', { n: serious })}</span>}
          <span className="ml-auto text-xs text-slate-400">{list.length === 1 ? t('incCountOne') : t('incCount', { n: list.length })}</span>
        </div>

        {state.error && !state.rows?.length ? null : list.length === 0 ? (
          <div className="p-4">
            {filtersOn ? <Empty text={t('noMatches')} />
              : <Empty text={t(kind === 'staff' ? 'incNoneStaff' : 'incNone')}><p className="mt-1">{t(kind === 'staff' ? 'incNoneStaffHint' : 'incNoneHint')}</p></Empty>}
          </div>
        ) : (
          <>
            <div className="hidden items-center gap-3 border-b border-slate-100 bg-slate-50/60 px-4 py-2 sm:flex">
              <span className="th w-28 flex-none py-0">{t('incWhen')}</span>
              <span className="th flex-1 py-0">{kind === 'staff' ? t('incStaffMember') : t('incStudents')}</span>
              <span className="th w-40 flex-none py-0">{t('incTypeSeverity')}</span>
              <span className="th w-32 flex-none py-0 text-right">{t('status')}</span>
            </div>
            <ul>
              {list.map((x) => <IncidentRow key={x.id} x={x} students={students} onOpen={() => setOpenId(x.id)} t={t} lang={lang} />)}
            </ul>
          </>
        )}
      </Card>

      {shown && (
        <IncidentModal key={shown.id || 'new'} value={shown} students={students} teachers={teachers} places={places}
          canDelete={canDeleteIncident(isOffice)} saving={saving === shown.id}
          onClose={close} onSave={save} onStatus={(v) => changeStatus(shown, v)} onDelete={remove} t={t} lang={lang} />
      )}
    </div>
  )
}
