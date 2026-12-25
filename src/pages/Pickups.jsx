import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Ban, Check, ExternalLink, Pencil, Phone, Plus } from 'lucide-react'
import { db } from '../lib/db'
import { useT } from '../lib/i18n'
import { useData } from '../lib/DataContext'
import { useToast } from '../lib/toast'
import { LEVELS } from '../lib/fees'
import { fmtDay } from '../lib/leads'
import { foldName } from '../lib/names'
import { formOf, pickupList } from '../lib/pickups'
import { isEnrolled } from '../lib/studentRecords'
import { photoSrc } from '../lib/report/photo'
import { useToday } from '../components/attendance/useToday'
import PickupModal from '../components/pickups/PickupModal'
import { Avatar, Chip, Empty, PageHeader, SearchInput, Segmented, Spinner } from '../components/ui'

// Authorized pickups (office accounts): who may collect each enrolled student, and who must not.
// The rules are in lib/pickups.js. When the lists cannot be read nothing is shown: a page with
// the "must not collect" people missing would be worse than no page.

const SHOW = ['all', 'ask', 'named', 'confirmed', 'banned']
const LABEL = { all: 'all', ask: 'puAsk', named: 'puNamed', confirmed: 'puConfirmed', banned: 'puBanned' }
const TONE = { ask: 'amber', named: 'sky', confirmed: 'green' }
const SOURCE = { form: 'puFromForm', email: 'puFromEmail', office: 'puFromOffice' }
const inView = (x, show) => show === 'all' || (show === 'banned' ? x.banned.length > 0 : x.status === show)
const notSetUp = (e) => /adm_pickup/.test(e?.message || '') && /(does not exist|schema cache|Could not find)/i.test(e?.message || '')

// Read together, so the page never shows the people without the ones who must not collect.
const read = () => Promise.all([db.pickups.list(), db.pickups.checks(), db.enrollments.list()])
  .then(([rows, checks, forms]) => ({ rows, checks, forms }), (failed) => ({ failed }))

export default function Pickups() {
  const { t, lang } = useT()
  const toast = useToast()
  const { loading, students, families } = useData()
  const today = useToday()
  const [params, setParams] = useSearchParams()
  const [data, setData] = useState(null)
  const [q, setQ] = useState(() => params.get('q') || '') // the student window opens the page on its student
  const [edit, setEdit] = useState(null) // { student, value }

  const load = async () => setData(await read())
  useEffect(() => {
    let alive = true
    read().then((d) => { if (alive) setData(d) })
    return () => { alive = false }
  }, [])
  const failed = data?.failed
  const error = failed ? (notSetUp(failed) ? t('puSetup') : `${t('puLoadError')} ${failed.message || failed}`) : ''

  const lists = useMemo(() => {
    if (!data || data.failed) return []
    const place = (s) => { const i = LEVELS.indexOf(s.level); return i < 0 ? LEVELS.length : i }
    return students.filter(isEnrolled)
      .sort((a, b) => place(a) - place(b) || (a.nickname || a.full_name).localeCompare(b.nickname || b.full_name))
      .map((s) => {
        const kids = s.family_id ? students.filter((k) => k.family_id === s.family_id) : [s]
        return { ...pickupList(s, { family: families.find((f) => f.id === s.family_id), kids, form: formOf(data.forms, s.id), rows: data.rows, check: data.checks.find((c) => c.student_id === s.id), today }), siblings: kids.filter((k) => k.id !== s.id && isEnrolled(k)) }
      })
  }, [data, students, families, today])

  const show = SHOW.includes(params.get('show')) ? params.get('show') : 'all'
  const setShow = (v) => setParams(v === 'all' ? {} : { show: v }, { replace: true })
  const needle = foldName(q)
  const shown = lists.filter((x) => inView(x, show) && (!needle || foldName([x.student.full_name, x.student.nickname, ...[...x.parents, ...x.people, ...x.banned].flatMap((p) => [p.name, p.phone])].filter(Boolean).join(' ')).includes(needle)))
  const groups = [...new Set(shown.map((x) => x.student.level || ''))]

  const confirmList = async (s) => {
    if (!confirm(t('puConfirmAsk', { name: s.nickname || s.full_name }))) return
    try { await db.pickups.confirm(s.id, today); await load() } catch (e) { toast.error(e.message) }
  }

  if (loading || !data) return <Spinner />
  return (
    <div className="space-y-5">
      <PageHeader title={t('puNav')} subtitle={t('puSubtitle')} />
      {error ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">{error}</div> : (<>
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput className="w-full sm:w-72" value={q} onChange={setQ} placeholder={t('puFind')} aria-label={t('puFind')} />
          <div className="max-w-full overflow-x-auto">
            <Segmented className="whitespace-nowrap" value={show} onChange={setShow} options={SHOW.map((v) => ({ value: v, label: `${t(LABEL[v])} ${lists.filter((x) => inView(x, v)).length}` }))} />
          </div>
        </div>
        {!shown.length && <Empty text={t('puNone')} />}
        {groups.map((g) => (
          <section key={g || 'none'}>
            <h2 className="mb-2 text-sm font-bold text-pra-navy">{g || '—'}</h2>
            <ul className="grid gap-3 lg:grid-cols-2">
              {shown.filter((x) => (x.student.level || '') === g).map((x) => (
                <StudentCard key={x.student.id} x={x} t={t} lang={lang} onConfirm={() => confirmList(x.student)}
                  onAdd={() => setEdit({ student: x.student, siblings: x.siblings, value: {} })} onEdit={(value) => setEdit({ student: x.student, value })} />
              ))}
            </ul>
          </section>
        ))}
      </>)}
      {edit && <PickupModal {...edit} onClose={() => setEdit(null)} onSaved={load} />}
    </div>
  )
}

export function StudentCard({ x, t, lang, onAdd, onEdit, onConfirm }) {
  const { student: s, parents, people, banned, past, status, confirmedOn } = x
  return (
    <li className="card flex flex-col gap-3 p-4">
      <div className="flex items-center gap-3">
        <Avatar src={photoSrc(s.photo)} name={s.nickname || s.full_name} size={44} />
        <div className="min-w-0 flex-1">
          <Link to={`/students?student=${s.id}`} className="block truncate font-bold text-slate-900 hover:underline">{s.nickname || s.full_name}</Link>
          {s.nickname && <div className="truncate text-xs text-slate-500">{s.full_name}</div>}
        </div>
        <Chip tone={TONE[status]}>{t(LABEL[status])}</Chip>
      </div>
      {banned.length > 0 && (
        <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-red-700"><Ban size={14} /> {t('puBanned')}</div>
          <ul>{banned.map((p) => <Person key={p.id} p={p} t={t} lang={lang} onEdit={onEdit} />)}</ul>
        </div>
      )}
      <div>
        <div className="text-xs font-semibold text-slate-500">{t('puParents')}</div>
        {parents.length ? <ul>{parents.map((p, i) => <Person key={i} p={p} t={t} lang={lang} />)}</ul> : <p className="text-sm font-semibold text-amber-700">{t('puNoParents')}</p>}
      </div>
      <div>
        <div className="text-xs font-semibold text-slate-500">{t('puOthers')}</div>
        {people.length ? <ul>{people.map((p) => <Person key={p.id || p.name} p={p} t={t} lang={lang} onEdit={onEdit} />)}</ul> : <p className="text-sm text-slate-500">{t('puNoOthers')}</p>}
      </div>
      {past.length > 0 && (
        <details className="text-sm text-slate-500">
          <summary className="cursor-pointer text-xs font-semibold">{t('puEarlier', { n: past.length })}</summary>
          <ul>{past.map((p) => <Person key={p.id} p={p} t={t} lang={lang} onEdit={onEdit} />)}</ul>
        </details>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
        <button type="button" className="btn-secondary !py-1.5 text-xs" onClick={onAdd}><Plus size={14} /> {t('puAdd')}</button>
        <button type="button" className="btn-ghost !py-1.5 text-xs" onClick={onConfirm}><Check size={14} /> {t('puConfirm')}</button>
        {confirmedOn && <span className="text-xs text-slate-500">{t('puConfirmedOn', { date: fmtDay(confirmedOn, lang) })}</span>}
      </div>
    </li>
  )
}

function Person({ p, t, lang, onEdit }) {
  const from = p.source && [t(SOURCE[p.source]), p.source_date && fmtDay(String(p.source_date).slice(0, 10), lang)].filter(Boolean).join(', ')
  return (
    <li className="flex items-start gap-2 py-1 text-sm">
      <div className="min-w-0 flex-1">
        <span className="font-semibold text-slate-800">{p.name || p.email || '—'}</span>
        {p.relation && <span className="text-slate-500"> ({p.relation})</span>}
        {p.until && <span className="font-semibold text-amber-700"> {t('puUntilShort', { date: fmtDay(String(p.until).slice(0, 10), lang) })}</span>}
        {/* The number is shown as written: some records hold words or two numbers in this box. */}
        {p.phone && <a className="ml-2 inline-flex items-center gap-1 whitespace-nowrap tabular-nums text-pra-blue hover:underline" href={`tel:${String(p.phone).replace(/[^\d+]/g, '')}`}><Phone size={12} />{p.phone}</a>}
        {(from || p.note) && (
          <div className="text-xs text-slate-500">
            {p.source_url ? <a href={p.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:underline">{from} <ExternalLink size={11} /></a>
              : p.form_id ? <Link to={`/enrollments?form=${p.form_id}`} className="hover:underline">{from}</Link> : from}
            {p.note && <span>{from ? '. ' : ''}{p.note}</span>}
          </div>
        )}
      </div>
      {onEdit && <button type="button" className="btn-ghost -my-0.5 px-1.5 py-1" onClick={() => onEdit(p)} aria-label={`${t('edit')}: ${p.name}`} title={t('edit')}><Pencil size={14} /></button>}
    </li>
  )
}
