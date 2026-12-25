import { useEffect, useMemo, useState, useCallback, useRef } from 'react'
import { useToast } from '../../lib/toast'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Printer, Trash2, Settings, Languages, Check, CalendarDays, Mail, X, Ellipsis, FileText, PenLine, Circle, History } from 'lucide-react'
import { useData } from '../../lib/DataContext'
import { useAuth } from '../../lib/AuthContext'
import { db } from '../../lib/db'
import { LEVELS } from '../../lib/fees'
import { loadPreviousSections } from '../../lib/report/loaders'
import { savesSettled } from '../../lib/report/autosave'
import { useListAddress } from '../../lib/listAddress'
import { buildReport, buildSections, buildSection, completion, sectionDone, homeroomDone, descriptionTasks, missingAreas, studentSections, templateForYearGroup, templateForStudent, optionalPart, fmtDate, subjectByKey, nameParts, currentPeriod, scheduledHomeroom, isPublished, REPORT_STATUSES } from '../../lib/report/utils'
import { photoSrc } from '../../lib/report/photo'
import { previousOf, periodName } from '../../lib/report/past'
import { foldName } from '../../lib/names'
import { isEnrolled, isPast, endDateOf } from '../../lib/studentRecords'
import { reportShare, REPORT_SHARE_PCT } from '../../lib/studentDates'
import { withProgram } from '../../lib/program'
import { todayIso } from '../../lib/attendanceSummary'
import { Card, Field, Select, Checkbox, Modal, Empty, Spinner, ReportStatusChip, TextInput, SearchInput, Avatar, Menu } from '../../components/ui'
import { PastSheetFor } from '../../components/report/PastReportView'
import RowMenu from '../../components/report/RowMenu'
import TranslationModal from '../../components/report/TranslationModal'
import FamilyEmailsModal from '../../components/report/FamilyEmailsModal'
import ReportsTabs from '../../components/report/ReportsTabs'

// Nursery, Kindergarten, Year 1 … Upper Secondary, then anything unknown.
const groupIndex = (g) => { const i = LEVELS.indexOf(g); return i < 0 ? 99 : i }
const byYearGroup = (a, b) => groupIndex(a) - groupIndex(b) || String(a).localeCompare(String(b))
const TEMPLATE_KEY = 'pra-report-template'
// The report date every report in `list` has, or '' when they differ or have none.
const sharedDate = (list) => { const ds = new Set((list || []).map((r) => r.report_date || '')); return ds.size === 1 ? [...ds][0] : '' }

function studentAge(dob) {
  if (!dob) return null
  const d = new Date(dob)
  const now = new Date()
  let age = now.getFullYear() - d.getFullYear()
  if (now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) age--
  return age
}

// Send in: the language of the email to the family, and so which PDF it carries.
// Three options side by side, one click. Quiet while the report is being written; a finished
// report (`due`) with nothing chosen has an amber edge, as has a choice with no Vietnamese page.
const SEND_LANGS = [['en', 'English'], ['vi', 'Tiếng Việt'], ['bi', 'Both']]
const NO_VI = 'This report has no Vietnamese page. Set it to English and Vietnamese in its Overview first.'
function SendMark({ value, onChange, disabled, hasVi, due }) {
  const label = SEND_LANGS.find(([v]) => v === value)?.[1]
  const clash = !!value && value !== 'en' && !hasVi
  if (!onChange) {
    return label ? <span className={`chip ${clash ? 'bg-amber-100 text-amber-800' : 'bg-sky-50 text-sky-800'}`} title={clash ? NO_VI : undefined}>{label}</span>
      : <span className="text-xs text-slate-400" title="Not chosen yet">—</span>
  }
  return (
    <span role="group" aria-label="Send in" className={`inline-flex rounded-lg bg-slate-100 p-0.5 ${clash || (due && !value) ? 'ring-1 ring-amber-400' : ''}`} title={clash ? NO_VI : value ? undefined : 'Not chosen yet'}>
      {SEND_LANGS.map(([v, l]) => {
        const on = value === v
        const noVi = v !== 'en' && !hasVi
        return (
          <button key={v} type="button" disabled={disabled || (noVi && !on)} aria-pressed={on} onClick={() => !on && onChange(v)} title={noVi ? NO_VI : undefined}
            className={`whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs transition-colors sm:px-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-pra-sky ${on ? 'bg-white font-semibold text-pra-navy shadow-sm' : noVi ? 'cursor-not-allowed text-slate-300' : 'text-slate-500 hover:text-slate-900'}`}>
            {l}
          </button>
        )
      })}
    </span>
  )
}

// A tick box for choosing reports; `some` shows the dash of a partly ticked list.
function Tick({ checked, some, onChange, label }) {
  const ref = useRef(null)
  useEffect(() => { if (ref.current) ref.current.indeterminate = !checked && !!some }, [checked, some])
  return <input ref={ref} type="checkbox" aria-label={label} title={label} className="h-4 w-4 cursor-pointer rounded border-slate-300 text-pra-blue focus:ring-pra-sky" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
}

/** How much is written, as a thin bar. */
const Bar = ({ pct, className = '' }) => (
  <span className={`h-1.5 flex-none overflow-hidden rounded-full bg-slate-200 ${className}`}><span className={`block h-full rounded-full ${pct === 100 ? 'bg-pra-green' : 'bg-pra-blue'}`} style={{ width: `${pct}%` }} /></span>
)

// A card whose rows reach its edges.
const CARD_HEAD = '[&>div:first-child]:mb-0 [&>div:first-child]:px-4 sm:[&>div:first-child]:px-5 [&>div:first-child]:pt-4 [&>div:first-child]:pb-3'
const LEFT_SHOWN = 6 // rows of Still to write before "Show all"

export default function Reports() {
  const { reportSettings, loading } = useData()
  if (loading || !reportSettings) return <Spinner />
  return <ReportsList settings={reportSettings} />
}

async function fetchPeriod(settings, period) {
  await savesSettled() // an editor just left may still be saving; the list should count what it wrote
  const rs = await db.reports.list({ school_year: settings.schoolYear, period_label: period })
  const [ss, ns, sends] = await Promise.all([
    rs.length ? db.sections.list({ report_id: rs.map((r) => r.id) }) : [],
    db.courseNotes.list({ school_year: settings.schoolYear, period_label: period }),
    // null until supabase/updates-2026-10-23-report-send.sql has been run
    rs.length ? db.reportSend.list(rs.map((r) => r.id)).catch(() => null) : [],
  ])
  return { rs, ss, ns, sends }
}

function ReportsList({ settings }) {
  const toast = useToast()
  const { students, teachers } = useData()
  const { me, isHead, isSuper, canSubject, canHomeroom, myYearGroups } = useAuth()
  const [params] = useSearchParams()
  const periodNow = currentPeriod(settings)?.label || ''
  const [period, setPeriod] = useState(() => (settings.periods?.some((p) => p.label === params.get('quarter')) ? params.get('quarter') : periodNow))
  const [group, setGroup] = useState(() => params.get('group') || '') // the home page links straight to a class
  const navigate = useNavigate()
  const [query, setQuery] = useState(() => params.get('q') || '') // a student's name; it stays when the quarter is changed
  const [status, setStatus] = useState(() => (REPORT_STATUSES.some(([v]) => v === params.get('status')) ? params.get('status') : '')) // one report status, or '' for all
  const [allLeft, setAllLeft] = useState(false) // every row of Still to write
  const [reading, setReading] = useState(null) // the report whose earlier ones are open
  const [mineOnly, setMineOnly] = useState(() => params.get('all') !== '1')
  // Someone with no classes (an office account) sees every report from the start.
  const hasOwn = !isHead && !!myYearGroups?.length
  const scoped = hasOwn && mineOnly
  const listState = useListAddress({ quarter: period === periodNow ? '' : period, q: query.trim(), group, status, all: hasOwn && !mineOnly ? '1' : '' })
  const [reports, setReports] = useState(null)
  const [sections, setSections] = useState([])
  const [notes, setNotes] = useState([]) // the period's course descriptions (adm_course_notes)
  const [creating, setCreating] = useState(false)
  const [busy, setBusy] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [failed, setFailed] = useState(false) // the reports could not be fetched
  const [translating, setTranslating] = useState(false)
  const [dating, setDating] = useState(false) // the super admin's Report date window
  const [sendOf, setSendOf] = useState({}) // report id -> 'en' | 'vi' | 'bi'; null when Send in is not set up
  const [sending, setSending] = useState('') // the report whose Send in is being saved
  const [emailing, setEmailing] = useState(false) // the super admin's Family emails window
  const [picked, setPicked] = useState(() => new Set()) // the head's ticked reports, for one status change
  const [bulk, setBulk] = useState('') // progress while that change saves
  const [earlier, setEarlier] = useState(undefined) // report id -> the student's report before it; null when they could not be read
  // Translation files write every teacher's parts, so only head teachers and super admins get them.
  const canTranslate = ['super_admin', 'head'].includes(me?.access)
  // Everyone sees Send in; the Super Admin, the head teacher and the office (Admin) set it.
  const canSend = ['super_admin', 'head', 'admin'].includes(me?.access)

  const load = useCallback(() => setReloadKey((k) => k + 1), [])
  const studentOf = (r) => students.find((s) => s.id === r.student_id)
  // What each report is made of: a partial-day student's academic sections are left out.
  // `sections` keeps every saved row (deleting a report removes them all).
  const shown = useMemo(() => {
    const byId = new Map(students.map((s) => [s.id, s]))
    const reportOf = new Map((reports || []).map((r) => [r.id, r]))
    return sections.filter((x) => studentSections(settings, [x], byId.get(reportOf.get(x.report_id)?.student_id)).length > 0)
  }, [sections, reports, students, settings])
  // A comment or a level is saved on its own row, so the report's own date alone can be weeks old.
  const newest = useMemo(() => sections.reduce((m, x) => (x.updated_at > (m.get(x.report_id) || '') ? m.set(x.report_id, x.updated_at) : m), new Map()), [sections])
  const lastChanged = (r) => [r.updated_at || '', newest.get(r.id) || ''].sort().at(-1)
  useEffect(() => {
    let alive = true
    fetchPeriod(settings, period).then(({ rs, ss, ns, sends }) => {
      if (alive) { setReports(rs); setSections(ss); setNotes(ns); setSendOf(sends && Object.fromEntries(sends.map((x) => [x.report_id, x.lang]))); setFailed(false) }
    })
      .catch((e) => { if (alive) setFailed(true); toast.error(e.message) })
    return () => { alive = false }
  }, [settings, period, reloadKey, toast])

  // The report before each one on the list, read after the list itself so it never holds it up.
  useEffect(() => {
    const ids = [...new Set((reports || []).map((r) => r.student_id).filter(Boolean))]
    if (!ids.length) return
    let alive = true
    db.reports.list({ student_id: ids }).then((all) => { if (alive) setEarlier(previousOf(reports, all)) }).catch(() => { if (alive) setEarlier(null) })
    return () => { alive = false }
  }, [reports])
  const closeReading = useCallback(() => setReading(null), [])

  const byGroup = useMemo(() => {
    const m = new Map()
    for (const r of reports || []) {
      if (group && r.year_group !== group) continue
      if (scoped && !myYearGroups.includes(r.year_group)) continue
      if (!m.has(r.year_group)) m.set(r.year_group, [])
      m.get(r.year_group).push(r)
    }
    for (const list of m.values()) list.sort((a, b) => (a.student_name || '').localeCompare(b.student_name || ''))
    return [...m.entries()].sort((a, b) => byYearGroup(a[0], b[0]))
  }, [reports, group, scoped, myYearGroups])

  // What this teacher writes, by year group: [{ yearGroup, names: ['English Literacy', 'homeroom'] }].
  const areaName = (key, yearGroup) => nameParts(subjectByKey(settings, key, yearGroup).name).head
  const myParts = useMemo(() => {
    const m = new Map()
    const add = (g, name) => m.set(g, [...(m.get(g) || []), name])
    for (const k of me?.subjects || []) { const [key, g] = k.split(':'); add(g || 'Every year group', nameParts(subjectByKey(settings, key, g).name).head) }
    for (const g of me?.homeroom_groups || []) add(g === '*' ? 'Every year group' : g, 'homeroom')
    return [...m].map(([yearGroup, names]) => ({ yearGroup, names })).sort((a, b) => byYearGroup(a.yearGroup, b.yearGroup))
  }, [me, settings])

  // "Still to write" lists this person's own classes only: what is on their
  // Teachers row. A head can edit everything, but the year group cards already
  // show everyone's progress, so the head's list stays personal too.
  const ownSubject = (key, yg) => (isHead ? (me?.subjects || []).includes(`${key}:${yg}`) : canSubject(key, yg))
  const ownHomeroom = (r) => (isHead ? (me?.homeroom_groups || []).includes(r.year_group) : canHomeroom(r))
  // Per-student parts (a level and, where the area has one, a comment of at least the minimum length)…
  const todo = useMemo(() => {
    const out = []
    for (const r of reports || []) {
      if (isPublished(r)) continue
      const mine = shown.filter((s) => s.report_id === r.id && ownSubject(s.subject_key, r.year_group) && !sectionDone(settings, s, r, { sections: shown.filter((x) => x.report_id === r.id), teachers }))
      const overview = ownHomeroom(r) && !homeroomDone(settings, r)
      if (mine.length || overview) out.push({ report: r, parts: [...mine.map((s) => ({ key: s.subject_key, name: areaName(s.subject_key, r.year_group) })), overview && { key: 'homeroom', name: 'homeroom comment' }].filter(Boolean) })
    }
    return out
  }, [reports, shown, settings, me]) // eslint-disable-line react-hooks/exhaustive-deps
  // …and the course descriptions still to write, one per year group and area on this teacher's row.
  const todoDescriptions = useMemo(() => (
    descriptionTasks(settings, (reports || []).filter((r) => !scoped || myYearGroups.includes(r.year_group)), shown, { subjects: me?.subjects || [], notes }).filter((d) => !d.done)
  ), [reports, shown, notes, settings, me, scoped, myYearGroups])

  const remove = async (r) => {
    if (!confirm(`Delete the ${r.period_label} report for ${r.student_name}? This cannot be undone.`)) return
    try {
      await db.reports.remove(r.id)
      for (const s of sections.filter((x) => x.report_id === r.id)) await db.sections.remove(s.id).catch(() => {})
    } catch (e) { toast.error(e.message) }
    load()
  }
  // Shown at once, put back if the database refuses it.
  const setSend = async (r, lang) => {
    const before = sendOf[r.id]
    setSendOf((m) => ({ ...m, [r.id]: lang }))
    setSending(r.id)
    try { await db.reportSend.set(r.id, lang) } catch (e) {
      setSendOf((m) => ({ ...m, [r.id]: before }))
      const msg = e.message || ''
      toast.error(/row-level security/i.test(msg) ? 'Your account cannot change Send in. The Super Admin, the head teacher and the office accounts can.'
        : /adm_report_send|schema cache|does not exist/i.test(msg) ? 'Send in is not set up yet: run supabase/updates-2026-10-23-report-send.sql in Supabase first.' : msg)
    } finally { setSending('') }
  }
  const pick = (ids, on) => setPicked((cur) => { const next = new Set(cur); for (const id of ids) { if (on) next.add(id); else next.delete(id) } return next })
  // Head: one status on every ticked report on screen. What the database refuses stays as it was.
  const setStatusOf = async (list, status) => {
    const label = REPORT_STATUSES.find(([v]) => v === status)[1]
    const changing = list.filter((r) => r.status !== status)
    if (!changing.length) return
    const reopening = isPublished({ status }) ? 0 : changing.filter(isPublished).length
    const early = status === 'sent' ? changing.filter((r) => !isPublished(r)).length : 0
    const them = (n) => (n === 1 ? 'it' : 'them')
    if (reopening && !confirm(`${reopening} of these report${reopening === 1 ? ' is' : 's are'} published or sent. Set to ${label}, teachers can change ${them(reopening)} again. Go ahead?`)) return
    if (early && !confirm(`${early} of these report${early === 1 ? ' is' : 's are'} not published yet. Mark ${them(early)} sent anyway?`)) return
    let done = 0
    setBulk(`Saving 0 of ${changing.length}…`)
    const results = await Promise.allSettled(changing.map((r) => db.reports.patch(r.id, { status }).then((row) => { setBulk(`Saving ${++done} of ${changing.length}…`); return row })))
    const saved = new Map(results.filter((x) => x.status === 'fulfilled').map((x) => [x.value.id, x.value]))
    setReports((rs) => rs.map((r) => saved.get(r.id) || r))
    setBulk('')
    const failed = results.filter((x) => x.status === 'rejected')
    if (failed.length) alert(`${failed.length} of ${changing.length} report${changing.length === 1 ? '' : 's'} could not be changed: ${failed[0].reason?.message || failed[0].reason}`)
    else setPicked(new Set())
  }
  // Reports created before an area was added to their year group (e.g. Movement for Year 7).
  const missingFor = (list) => list.flatMap((r) => missingAreas(settings, r, shown.filter((s) => s.report_id === r.id), studentOf(r)).map((key) => ({ r, key })))
  const addMissing = async (yg, gaps) => {
    setBusy(yg)
    try { await db.sections.saveMany(gaps.map(({ r, key }) => buildSection(r.id, key, settings, { yearGroup: r.year_group, teachers }))); load() }
    catch (e) { toast.error(e.message) } finally { setBusy('') }
  }

  const periods = settings.periods || []
  const periodInfo = periods.find((p) => p.label === period)
  const studentById = useMemo(() => new Map(students.map((s) => [s.id, s])), [students])
  // The reports of the chosen period, year group and classes; then those the name and the status leave.
  const inView = byGroup.flatMap(([, list]) => list)
  const words = foldName(query).split(/\s+/).filter(Boolean)
  const named = (r) => {
    if (!words.length) return true
    const s = studentById.get(r.student_id)
    const all = foldName([s?.full_name, s?.nickname, s?.first_name, r.student_name].filter(Boolean).join(' '))
    return words.every((w) => all.includes(w))
  }
  const found = (r) => (!status || r.status === status) && named(r)
  const visible = inView.filter(found)
  const pickedHere = isHead ? visible.filter((r) => picked.has(r.id)) : [] // a hidden year group's ticks do not count
  const pctOf = (r) => completion(r, shown.filter((s) => s.report_id === r.id), settings, teachers).pct
  const avgPct = inView.length ? Math.round(inView.reduce((n, r) => n + pctOf(r), 0) / inView.length) : 0
  // Still to write, as rows: the course descriptions (one for a whole year group), then the students.
  const inGroup = (r) => !group || r.year_group === group
  const leftOf = new Map(todo.map((x) => [x.report.id, x.parts]))
  const leftRows = [
    ...(words.length ? [] : todoDescriptions.filter((d) => inGroup(d.report)).map((d) => ({
      id: `${d.yearGroup}:${d.key}`, report: d.report, area: d.key, title: `${areaName(d.key, d.yearGroup)}: course description`,
      about: `${d.yearGroup} · one for the year group · ${d.note?.description?.trim() ? 'too short' : 'not written yet'}`,
    }))),
    ...todo.filter((x) => inGroup(x.report) && named(x.report)).map(({ report, parts }) => ({
      id: report.id, report, area: parts[0].key, student: studentById.get(report.student_id) || null,
      title: studentById.get(report.student_id)?.full_name || report.student_name, about: `${report.year_group} · ${parts.map((p) => p.name).join(', ')}`,
    })),
  ]
  // A teacher's own parts of one report, each written or not.
  const partsOf = (r) => {
    const of = shown.filter((s) => s.report_id === r.id)
    return [
      ...of.filter((s) => canSubject(s.subject_key, r.year_group)).map((s) => ({ key: s.subject_key, name: areaName(s.subject_key, r.year_group), done: sectionDone(settings, s, r, { sections: of, teachers }) })),
      ...(canHomeroom(r) ? [{ key: 'homeroom', name: optionalPart(settings, r, 'homeroom') ? 'Homeroom (optional)' : 'Homeroom', done: homeroomDone(settings, r) }] : []),
    ]
  }
  const previousLink = (r) => {
    const prev = earlier?.get(r.id)
    return prev && (
      <button type="button" className="flex items-center gap-1 whitespace-nowrap rounded text-xs font-semibold text-pra-blue hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-pra-sky" onClick={() => setReading(r)}
        aria-label={`Read ${r.student_name}'s ${periodName(prev, settings.schoolYear)} report`} title={`Read the ${periodName(prev)} report`}>
        <History size={13} /> {prev.school_year === settings.schoolYear ? prev.period_label : prev.school_year}
      </button>
    )
  }
  const shortDate = (d) => fmtDate(d, { day: 'numeric', month: 'short' })

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-black tracking-tight text-slate-800">Progress reports</h1>
          <p className="mt-0.5 text-sm text-slate-500">{settings.schoolYear}{periodInfo?.start && <> · {period}, {shortDate(periodInfo.start)} to {shortDate(periodInfo.end)}</>}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ReportsTabs />
          {isSuper && reports?.length > 0 && <button className="btn-secondary" onClick={() => setEmailing(true)} title={`One Gmail draft per family in admin@’s Drafts, with the ${period} reports chosen under Send in`}><Mail size={16} /> Family emails</button>}
          {(isHead || canTranslate) && (
            <Menu label="More" icon={Ellipsis} items={[
              isSuper && reports?.length > 0 && { label: 'Report date', icon: CalendarDays, hint: `${sharedDate(reports) ? fmtDate(sharedDate(reports)) : reports.some((r) => r.report_date) ? 'Not the same on every report' : 'Not set'}. One date for every ${period} report.`, onClick: () => setDating(true) },
              canTranslate && { label: 'Translate', icon: Languages, hint: 'Download the reports for translation in the Claude desktop app, then upload the Vietnamese.', onClick: () => setTranslating(true) },
              isHead && { label: 'Report settings', icon: Settings, hint: 'Wording, quarters, levels, learning areas and templates.', onClick: () => navigate('/reports/settings') },
            ]} />
          )}
          {isHead && <button className="btn-green" onClick={() => setCreating(true)}><Plus size={16} /> Create reports</button>}
        </div>
      </div>

      {!isHead && (
        <p className="!mt-3 max-w-5xl text-sm leading-relaxed text-slate-500">
          {myParts.length ? <>You write {myParts.map(({ yearGroup, names }, i) => <span key={yearGroup}>{i > 0 && ' · '}<b className="whitespace-nowrap font-semibold text-slate-700">{yearGroup}</b> {names.join(', ')}</span>)}</>
            : canSend ? 'The teachers write the reports. You can read all of them and choose the language each family gets under Send in.'
              : 'You are not linked to any classes yet, so reports are read-only. Ask the head teacher to add you on the Teachers page.'}
        </p>
      )}

      {/* Find a report: the quarter, the student, the year group, whose classes. */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="seg" role="group" aria-label="Quarter">
          {periods.map((p) => <button key={p.label} type="button" className="whitespace-nowrap !px-2.5 sm:!px-3" aria-pressed={p.label === period} title={`${shortDate(p.start)} – ${shortDate(p.end)}`} onClick={() => { setGroup(''); setStatus(''); if (p.label !== period) { setPeriod(p.label); setReports(null); setFailed(false); setPicked(new Set()) } }}><span className="sm:hidden">{String(p.label).replace(/^Quarter\s*/, 'Q')}</span><span className="hidden sm:inline">{p.label}</span></button>)}
        </div>
        <SearchInput className="min-w-[12rem] flex-1 sm:max-w-xs" value={query} onChange={setQuery} placeholder="Find a student" aria-label="Find a student" onKeyDown={(e) => { if (e.key === 'Enter' && visible.length === 1) navigate(`/reports/${visible[0].id}`, { state: listState }) }} />
        <select className="input !w-auto" value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Year group">
          <option value="">All year groups</option>
          {[...new Set([...(reports || []).map((r) => r.year_group), group].filter(Boolean))].sort(byYearGroup).map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
        {hasOwn && (
          <div className="seg" role="group" aria-label="Whose reports">
            <button type="button" aria-pressed={mineOnly} onClick={() => setMineOnly(true)}>My classes</button>
            <button type="button" aria-pressed={!mineOnly} onClick={() => setMineOnly(false)}>All reports</button>
          </div>
        )}
      </div>

      {!reports ? (failed ? (
        <Empty text={`The ${period} reports could not be loaded. Check the internet connection. `}><button className="font-semibold text-pra-blue" onClick={() => { setFailed(false); load() }}>Try again →</button></Empty>
      ) : <Spinner />) : !byGroup.length ? (
        <Empty text={`No ${period} reports yet${scoped ? ' in your classes' : ''}. `}>{isHead && <button className="font-semibold text-pra-blue" onClick={() => setCreating(true)}>Create them →</button>}</Empty>
      ) : (<>
        {/* This person's unfinished parts come first: course descriptions, then students. */}
        {leftRows.length > 0 && (
          <Card className={`!p-0 overflow-hidden ${CARD_HEAD}`} title={<span className="flex items-baseline gap-2">Still to write<span className="text-sm font-normal text-slate-500">{leftRows.length}</span></span>} subtitle={`${isHead ? 'Your own classes. ' : ''}Parts that are empty or shorter than their minimum.`}>
            <ul className="divide-y divide-slate-100 border-t border-slate-100">
              {(allLeft ? leftRows : leftRows.slice(0, LEFT_SHOWN)).map((x) => (
                <li key={x.id} className="flex items-center gap-3 px-4 py-2.5 sm:px-5">
                  {x.student !== undefined ? <Avatar src={photoSrc(x.student?.photo)} name={x.title} size={34} /> : <span className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><FileText size={17} /></span>}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-slate-800">{x.title}</div>
                    <div className="line-clamp-2 text-xs text-slate-500 sm:line-clamp-1" title={x.about}>{x.about}</div>
                  </div>
                  {x.student !== undefined && <span className="hidden sm:block">{previousLink(x.report)}</span>}
                  <Link to={`/reports/${x.report.id}?area=${x.area}`} state={listState} className="btn-primary flex-none !px-3 !py-1.5 text-xs" aria-label={`Write: ${x.title}`}><PenLine size={14} /> Write</Link>
                </li>
              ))}
            </ul>
            {leftRows.length > LEFT_SHOWN && <button type="button" className="w-full border-t border-slate-100 px-5 py-2.5 text-left text-xs font-semibold text-pra-blue hover:bg-slate-50" onClick={() => setAllLeft((v) => !v)}>{allLeft ? 'Show fewer' : `Show all ${leftRows.length}`}</button>}
          </Card>
        )}

        {/* How far the quarter is; each status is also a filter. */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Show reports with this status">
            {[['', 'All'], ...REPORT_STATUSES].map(([v, l]) => {
              const n = v ? inView.filter((r) => r.status === v).length : inView.length
              const on = status === v
              return (
                <button key={v || 'all'} type="button" aria-pressed={on} disabled={!n && !on} onClick={() => setStatus(v)}
                  className={`rounded-lg px-2.5 py-1.5 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-pra-sky disabled:opacity-50 ${on ? 'bg-white font-semibold text-slate-900 shadow-sm ring-1 ring-slate-200' : 'text-slate-600 enabled:hover:bg-white'}`}>
                  {l} <span className={`ml-0.5 tabular-nums ${v === 'ready' && n ? 'font-bold text-sky-700' : 'text-slate-400'}`}>{n}</span>
                </button>
              )
            })}
          </div>
          <span className="inline-flex items-center gap-2 text-sm text-slate-500" title="How much of these reports is filled in"><Bar pct={avgPct} className="w-24" /><span className="tabular-nums">{avgPct}% written</span></span>
          {isHead && visible.length > 0 && (
            <label className="ml-auto inline-flex cursor-pointer select-none items-center gap-2 text-sm text-slate-600">
              <Tick checked={pickedHere.length === visible.length} some={pickedHere.length > 0} onChange={(on) => pick(visible.map((r) => r.id), on)} />
              Select all ({visible.length})
            </label>
          )}
        </div>
        {earlier === null && <p className="!mt-2 text-xs text-amber-700">The earlier reports could not be read. <button type="button" className="font-semibold text-pra-blue hover:underline" onClick={load}>Try again</button></p>}

        {!visible.length && (
          <Empty text={query.trim() ? `No ${period} report for “${query.trim()}”${group ? ` in ${group}` : scoped ? ' in your classes' : ''}${status ? ' with this status' : ''}. ` : 'No reports with this status. '}>
            {status ? <button className="font-semibold text-pra-blue" onClick={() => setStatus('')}>Show every status →</button>
              : group ? <button className="font-semibold text-pra-blue" onClick={() => setGroup('')}>Look in all year groups →</button>
                : scoped && <button className="font-semibold text-pra-blue" onClick={() => setMineOnly(false)}>Look in all reports →</button>}
          </Empty>
        )}

        {/* One card per year group. Its figures are for the whole group; the rows are those the filters leave. */}
        {byGroup.map(([yg, list]) => {
          const rows = list.filter(found)
          if (!rows.length) return null
          const gaps = isHead ? missingFor(list.filter((r) => !isPublished(r))) : []
          const n = (st) => list.filter((r) => r.status === st).length
          const groupPct = Math.round(list.reduce((a, r) => a + pctOf(r), 0) / list.length)
          const bi = list.filter((r) => r.lang === 'bi').length
          const printUrl = (lang) => `/print/reports?year=${encodeURIComponent(settings.schoolYear)}&period=${encodeURIComponent(period)}&group=${encodeURIComponent(yg)}${lang ? `&lang=${lang}` : ''}`
          const ticked = rows.filter((r) => picked.has(r.id)).length
          const summary = [n('sent') && `${n('sent')} sent`, n('published') && `${n('published')} published`, n('ready') && `${n('ready')} ready to review`, n('draft') && `${n('draft')} in draft`].filter(Boolean).join(' · ')
          const unsent = sendOf ? list.filter((r) => !sendOf[r.id]) : []
          return (
            <Card key={yg} className={`!p-0 overflow-hidden ${CARD_HEAD}`}
              title={<span className="flex items-baseline gap-2">{yg}<span className="text-sm font-normal text-slate-500">{rows.length < list.length ? `${rows.length} of ${list.length}` : list.length} report{list.length === 1 ? '' : 's'}</span></span>}
              subtitle={<span className="mt-0.5 inline-flex flex-wrap items-center gap-x-3 gap-y-1"><span className="inline-flex items-center gap-2"><Bar pct={groupPct} className="w-20" /><span className="tabular-nums">{groupPct}% written</span></span>{summary && <span>{summary}</span>}{unsent.length > 0 && <span className={unsent.some(isPublished) ? 'font-semibold text-amber-700' : ''}>Send in: {unsent.length} not chosen</span>}</span>}
              actions={(
                <div className="flex flex-wrap justify-end gap-1">
                  {gaps.length > 0 && <button className="btn-secondary text-xs" disabled={busy === yg} onClick={() => addMissing(yg, gaps)} title="These reports were created before the area was added to this year group"><Plus size={14} /> Add {[...new Set(gaps.map((g) => subjectByKey(settings, g.key).name))].join(', ')} to {new Set(gaps.map((g) => g.r.id)).size} report{new Set(gaps.map((g) => g.r.id)).size === 1 ? '' : 's'}</button>}
                  <Link className="btn-ghost whitespace-nowrap !px-2.5 !py-1.5 text-xs" to={printUrl('')} target="_blank"><Printer size={14} /> Print all{bi ? ' (English)' : ''}</Link>
                  {bi > 0 && <Link className="btn-ghost whitespace-nowrap !px-2.5 !py-1.5 text-xs" to={printUrl('vi')} target="_blank" title="Only the reports set to English and Vietnamese"><Printer size={14} /> Tiếng Việt ({bi})</Link>}
                </div>
              )}>
              {/* Fixed widths, so the columns stand in one line down the page. Under 1280 pixels the figures go under the name. */}
              <table className="w-full table-fixed text-sm">
                <thead>
                  <tr className="border-y border-slate-100 bg-slate-50/70 text-left text-xs text-slate-500 [&>th]:py-1.5 [&>th]:pr-3 [&>th]:font-semibold">
                    {isHead && <th className="w-11 pl-4 sm:pl-5"><Tick checked={ticked === rows.length} some={ticked > 0} onChange={(on) => pick(rows.map((r) => r.id), on)} label={`Tick every ${yg} report`} /></th>}
                    <th className={isHead ? 'pl-1' : 'pl-4 sm:pl-5'}>Student</th>
                    {!isHead && <th className="hidden w-[250px] xl:table-cell">Your parts</th>}
                    <th className="hidden w-[128px] xl:table-cell">Written</th>
                    <th className="hidden w-[132px] xl:table-cell">Status</th>
                    <th className={`hidden xl:table-cell ${canSend ? 'w-[208px]' : 'w-[88px]'}`} title="The language of the email to the family, and which PDF it carries">Send in</th>
                    {earlier?.size > 0 && <th className="hidden w-[108px] xl:table-cell">Previous</th>}
                    <th className="w-[112px] !pr-4"><span className="sr-only">Open</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r) => {
                    const student = studentOf(r)
                    const pct = pctOf(r)
                    const age = studentAge(student?.dob)
                    const parts = isHead ? [] : partsOf(r)
                    const left = isPublished(r) ? null : leftOf.get(r.id)
                    const moved = student?.level && student.level !== r.year_group
                    const meta = [student?.nickname && `“${student.nickname}”`, age != null && `${age} yrs`, moved && `now ${student.level}`].filter(Boolean).join(' · ')
                    const written = <span className="flex items-center gap-2" title={`Last changed ${fmtDate(lastChanged(r))}`}><Bar pct={pct} className="w-14" /><span className={`text-xs tabular-nums ${pct === 100 ? 'font-semibold text-green-700' : 'text-slate-500'}`}>{pct}%</span></span>
                    const send = sendOf ? <SendMark value={sendOf[r.id]} hasVi={r.lang === 'bi'} due={isPublished(r)} onChange={canSend ? (lang) => setSend(r, lang) : null} disabled={sending === r.id} />
                      : <span className="text-xs text-slate-400" title="Run supabase/updates-2026-10-23-report-send.sql to set this up">{canSend ? 'not set up' : '—'}</span>
                    const yours = parts.length ? (
                      <ul className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
                        {parts.map((p) => <li key={p.key} className={`inline-flex items-center gap-1 ${p.done ? 'text-slate-500' : 'font-semibold text-slate-700'}`}>{p.done ? <Check size={12} className="flex-none text-green-600" aria-label="written" /> : <Circle size={9} strokeWidth={3} className="mx-px flex-none text-amber-500" aria-label="to write" />}{p.name}</li>)}
                      </ul>
                    ) : <span className="text-xs text-slate-400">Read-only</span>
                    return (
                      <tr key={r.id} className={picked.has(r.id) && isHead ? 'bg-sky-50' : 'hover:bg-slate-50/70'}>
                        {isHead && <td className="py-2 pl-4 align-top sm:pl-5 xl:align-middle"><Tick checked={picked.has(r.id)} onChange={(on) => pick([r.id], on)} label={`Tick ${student?.full_name || r.student_name}`} /></td>}
                        <td className={`py-2 pr-3 ${isHead ? 'pl-1' : 'pl-4 sm:pl-5'}`}>
                          <Link to={`/reports/${r.id}`} state={listState} className="group flex items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-pra-sky" title={student?.full_name || r.student_name}>
                            <Avatar src={photoSrc(student?.photo)} name={student?.full_name || r.student_name} size={34} />
                            <span className="min-w-0">
                              <span className="flex items-center gap-1.5"><span className="truncate font-semibold text-slate-800 group-hover:text-pra-blue">{student?.full_name || r.student_name}</span>{settings.templates?.[r.template]?.forProgram && <span className="chip flex-none bg-teal-50 text-[10px] text-teal-700">{settings.templates[r.template].name}</span>}</span>
                              {meta && <span className={`block truncate text-xs ${moved ? 'text-amber-700' : 'text-slate-500'}`}>{meta}</span>}
                            </span>
                          </Link>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 xl:hidden"><ReportStatusChip status={r.status} />{written}{previousLink(r)}{(canSend || sendOf?.[r.id]) && <span className="inline-flex items-center gap-1.5 text-xs text-slate-500"><span className="hidden whitespace-nowrap sm:inline">Send in</span>{send}</span>}{!isHead && parts.length > 0 && <div className="basis-full">{yours}</div>}</div>
                        </td>
                        {!isHead && <td className="hidden py-2 pr-3 xl:table-cell">{yours}</td>}
                        <td className="hidden py-2 pr-3 xl:table-cell">{written}</td>
                        <td className="hidden py-2 pr-3 xl:table-cell"><ReportStatusChip status={r.status} /></td>
                        <td className="hidden whitespace-nowrap py-2 pr-3 xl:table-cell">{send}</td>
                        {earlier?.size > 0 && <td className="hidden py-2 pr-3 xl:table-cell">{previousLink(r)}</td>}
                        <td className="whitespace-nowrap py-2 pr-3 text-right align-top xl:align-middle">
                          <span className="inline-flex items-center gap-0.5">
                            {left ? <Link to={`/reports/${r.id}?area=${left[0].key}`} state={listState} className="btn-secondary !px-3 !py-1 text-xs !text-pra-blue">Write</Link> : <Link to={`/reports/${r.id}`} state={listState} className="btn-secondary !px-3 !py-1 text-xs">Open</Link>}
                            <RowMenu label={`More for ${student?.full_name || r.student_name}`} items={[
                              { label: 'Open the PDF', icon: FileText, onClick: () => window.open(`${window.location.href.split('#')[0]}#/print/report/${r.id}`, '_blank') },
                              isHead && { label: 'Delete this report', icon: Trash2, danger: true, onClick: () => remove(r) },
                            ].filter(Boolean)} />
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </Card>
          )
        })}
      </>)}

      {reading && <PastSheetFor report={reading} student={studentOf(reading)} onClose={closeReading} />}

      {/* The head's status bar, while reports are ticked. */}
      {pickedHere.length > 0 && (
        <div className="sticky bottom-4 z-30 flex justify-center">
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-lg">
            <span className="text-sm font-semibold text-slate-800">{pickedHere.length} report{pickedHere.length === 1 ? '' : 's'} ticked</span>
            <span className="text-xs text-slate-500">Set status to</span>
            {REPORT_STATUSES.map(([v, l]) => {
              const n = pickedHere.filter((r) => r.status !== v).length
              return (
                <button key={v} type="button" className={`${v === 'sent' ? 'btn-primary' : 'btn-secondary'} !py-1 text-xs`} disabled={!!bulk || !n} onClick={() => setStatusOf(pickedHere, v)}
                  title={n ? `${n} report${n === 1 ? '' : 's'} will change` : `All ${pickedHere.length} are ${l} already`}>
                  {v === 'sent' && <Mail size={14} />}{l}
                </button>
              )
            })}
            {bulk ? <span className="text-xs text-slate-500">{bulk}</span>
              : <button type="button" className="btn-ghost !py-1 text-xs" onClick={() => setPicked(new Set())}><X size={14} /> Clear</button>}
          </div>
        </div>
      )}

      {translating && <TranslationModal settings={settings} students={students} defaultPeriod={period} defaultGroup={group} onClose={() => setTranslating(false)} onDone={load} />}
      <FamilyEmailsModal open={emailing} onClose={() => { setEmailing(false); load() }} period={period} schoolYear={settings.schoolYear} />

      <Modal open={dating} onClose={() => setDating(false)} title={`${period} report date`} subtitle={`Every ${period} report, all year groups (${reports?.length || 0}).`}>
        {dating && <ReportDateForm reports={reports || []} onClose={() => setDating(false)} onDone={() => { setDating(false); load() }} />}
      </Modal>

      <Modal open={creating} onClose={() => setCreating(false)} title="Create progress reports">
        {creating && <CreateForm onClose={() => setCreating(false)} settings={settings} students={students} defaultPeriod={period} defaultGroup={group} onDone={() => { setCreating(false); load() }} />}
      </Modal>
    </div>
  )
}

// Super admin: one date for every report of the quarter. It prints under the year group in the
// badge at the top right of the page, in English and Vietnamese. Published reports change too.
function ReportDateForm({ reports, onClose, onDone }) {
  const toast = useToast()
  const now = [...reports.reduce((m, r) => m.set(r.report_date || '', (m.get(r.report_date || '') || 0) + 1), new Map())]
    .sort(([a], [b]) => (a || '~').localeCompare(b || '~'))
  // Start from the date most reports already have, so the main button never clears by default.
  const [date, setDate] = useState(() => [...now].filter(([d]) => d).sort((a, b) => b[1] - a[1])[0]?.[0] || '')
  const [busy, setBusy] = useState(false)
  const changing = reports.filter((r) => (r.report_date || '') !== date)
  const published = changing.filter(isPublished).length
  const save = async () => {
    setBusy(true)
    try { await Promise.all(changing.map((r) => db.reports.patch(r.id, { report_date: date || null }))) }
    catch (e) { toast.error(e.message) }
    finally { setBusy(false); onDone() }
  }
  return (
    <div className="space-y-4">
      <Field label="Report date" hint="Leave it empty to print no date. A homeroom teacher can still change one report's date in its Overview.">
        <TextInput type="date" value={date} onChange={setDate} />
      </Field>
      <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
        <div>Now: {now.map(([d, n]) => `${n} ${d ? `on ${fmtDate(d)}` : 'with no date'}`).join(' · ')}</div>
        <div className="mt-1">{changing.length ? `${changing.length} report${changing.length === 1 ? '' : 's'} will change${published ? `, ${published} of them published` : ''}.` : 'Every report already has this date.'}</div>
      </div>
      <div className="flex justify-end gap-2">
        <button className="btn-secondary" onClick={onClose}>Cancel</button>
        <button className="btn-primary" disabled={busy || !changing.length} onClick={save}>{busy ? 'Saving…' : `${date || !changing.length ? 'Set' : 'Clear'}${changing.length ? ` on ${changing.length}` : ''}`}</button>
      </div>
    </div>
  )
}

// Mounted fresh each time the modal opens, so its state starts from the defaults.
function CreateForm({ onClose, settings, students, defaultPeriod, defaultGroup, onDone }) {
  const toast = useToast()
  const { teachers, schedule, calendar } = useData()
  const templates = Object.values(settings.templates || {})
  // Start from the template of the year group being looked at, else the one used last time.
  const firstTpl = () => {
    let last = ''
    try { last = localStorage.getItem(TEMPLATE_KEY) || '' } catch { /* ignore */ }
    return (defaultGroup && templateForYearGroup(settings, defaultGroup)) || settings.templates?.[last] || templates[0]
  }
  const [tpl, setTpl] = useState(() => firstTpl()?.key || '')
  const [periodLabel, setPeriodLabel] = useState(defaultPeriod)
  const [groups, setGroups] = useState(() => (defaultGroup && firstTpl()?.yearGroups?.includes(defaultGroup) ? [defaultGroup] : firstTpl()?.yearGroups || []))
  // Reports that already exist for the chosen period (not just the period the list is showing).
  const [existing, setExisting] = useState(null)
  useEffect(() => {
    let alive = true
    db.reports.list({ school_year: settings.schoolYear, period_label: periodLabel }).then((rs) => alive && setExisting({ period: periodLabel, rs })).catch((e) => toast.error(e.message))
    return () => { alive = false }
  }, [settings.schoolYear, periodLabel, toast])
  const known = existing?.period === periodLabel ? existing.rs : null
  const [single, setSingle] = useState('')
  const [busy, setBusy] = useState(false)

  const template = settings.templates?.[tpl] || templates[0]
  const period = (settings.periods || []).find((p) => p.label === periodLabel)
  const already = new Set((known || []).map((r) => r.student_id))
  // Each student's Program as their dates give it (lib/program.js, 11 December 2026): a stay on the
  // roll for under 60% of every quarter it touches is the Global Program, whatever the record says.
  const dated = useMemo(() => students.map((s) => withProgram(s, calendar)), [students, calendar])
  const active = dated.filter(isEnrolled)
  // Enrolled students, and those set to Past whose expected end date is in this period or later.
  const pool = dated.filter((s) => isEnrolled(s) || (isPast(s) && !!period?.start && endDateOf(s) >= period.start))
  // A program's template (Global Program, since 18 November 2026) is chosen by the student's
  // Program, not by year group: it takes that program's students whose stay ends in the period
  // (up to the next period's start, so a stay ending in the holidays counts too; one with no end
  // date yet, every period from its start), and the year-group templates leave them out. One
  // report covers the whole stay.
  const programTpl = (s) => Object.values(settings.templates || {}).find((t) => t.forProgram && t.forProgram === s.program) || null
  const forProgram = template?.forProgram || ''
  const nextStart = period ? (settings.periods || []).filter((p) => p.start > period.start).map((p) => p.start).sort()[0] || '' : ''
  const inPeriod = (s) => !period || (endDateOf(s)
    ? endDateOf(s) >= period.start && (!nextStart || endDateOf(s) < nextStart)
    : !s.start_date || String(s.start_date).slice(0, 10) <= period.end)
  const candidates = single ? pool.filter((s) => s.id === single)
    : forProgram ? pool.filter((s) => s.program === forProgram && inPeriod(s))
      : pool.filter((s) => groups.includes(s.level) && !programTpl(s))
  const programOut = single || forProgram ? [] : pool.filter((s) => groups.includes(s.level) && programTpl(s))
  const notMade = candidates.filter((s) => !already.has(s.id))
  // Under 60% of the period's class days on the roll (REPORT_SHARE_PCT): left out of whole year groups (studentDates.reportShare).
  // One student only still creates the report, as an agreed exception. A Global Program stay is short
  // by design, so its report is made whatever the number of days.
  const share = new Map(notMade.map((s) => [s.id, reportShare(s, period, calendar)]))
  const short = notMade.filter((s) => !programTpl(s) && !(single && forProgram) && !share.get(s.id).enough)
  const fresh = single ? notMade : notMade.filter((s) => programTpl(s) || share.get(s.id).enough)
  // A Global Program report is made however short the stay, so the note about the share of the quarter does not apply.
  const pastIn = forProgram ? [] : fresh.filter(isPast)
  const today = todayIso()
  const pct = `${REPORT_SHARE_PCT}%` // the share of the class days a report needs (60% since 11 December 2026)
  const day = (d) => fmtDate(d, { day: 'numeric', month: 'short' })
  const why = (s) => {
    const x = share.get(s.id)
    const dates = [x.joined && `${x.joined > today ? 'joins' : 'joined'} ${day(x.joined)}`, x.left && `${x.left < today ? 'left' : 'leaves'} ${day(x.left)}`].filter(Boolean)
    return `${s.full_name} (${[...dates, `${x.days} day${x.days === 1 ? '' : 's'}`].join(', ')})`
  }
  const classDays = short[0] || pastIn[0] ? share.get((short[0] || pastIn[0]).id).of : 0
  const homeroomGroups = single || forProgram ? [...new Set(candidates.map((s) => s.level))] : (template?.yearGroups || []).filter((g) => groups.includes(g))
  // One student with a program's template chosen (Global Program) gets that template whatever their Program says
  // (Bowen, 19 November 2026, for two short-term students); else their Program's or their year group's.
  const singleProgram = single && candidates[0] ? (forProgram ? template : programTpl(candidates[0])) : null
  const date = sharedDate(known) // the date the period's existing reports all have, if any

  const create = async () => {
    if (!period || !template) return
    // One student's report uses the template of their Program (Global Program) or of their own year
    // group, never the one in the dropdown. A Global Program report takes its areas from the year group's.
    const lost = single || forProgram ? fresh.find((s) => !templateForYearGroup(settings, s.level)) : null
    if (lost) { alert(`No report template includes ${lost.level || 'a student without a year group'}, so a report for ${lost.full_name} cannot be created. Add the year group to a template in Settings first.`); return }
    setBusy(true)
    try {
      // Someone else may have made some of these since the window opened: never a second one.
      const made = new Set((await db.reports.list({ school_year: settings.schoolYear, period_label: period.label })).map((r) => r.student_id))
      const making = fresh.filter((s) => !made.has(s.id))
      const previous = await loadPreviousSections(making.map((s) => s.id), settings.schoolYear, period.index)
      const reports = [], sections = []
      for (const s of making) {
        const t = single ? (forProgram ? template : templateForStudent(settings, s)) : template
        const r = buildReport(s, period, t, settings, scheduledHomeroom(schedule, s.level))
        if (date) r.report_date = date // a late report gets the quarter's date
        reports.push(r); sections.push(...buildSections(r.id, t, settings, { yearGroup: s.level, prevSections: previous.get(s.id) || [], teachers, student: s }))
      }
      await db.reports.saveMany(reports)
      await db.sections.saveMany(sections)
      try { localStorage.setItem(TEMPLATE_KEY, template.key) } catch { /* ignore */ }
      onDone()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Period"><Select value={periodLabel} onChange={setPeriodLabel} options={(settings.periods || []).map((p) => ({ value: p.label, label: `${p.label} (${fmtDate(p.start, { day: 'numeric', month: 'short' })} – ${fmtDate(p.end, { day: 'numeric', month: 'short' })})` }))} /></Field>
        <Field label="Template"><Select value={tpl} onChange={(v) => { setTpl(v); setGroups(settings.templates?.[v]?.yearGroups || []) }} options={templates.map((t) => ({ value: t.key, label: t.name }))} /></Field>
      </div>
      <Field label="One student only (optional)" hint={forProgram ? `Leave blank to create a report for every ${template.name} student whose stay ends in the period. Choose a student here to make theirs at any time.` : `Leave blank to create a report for every student in the year groups below who is on the roll for at least ${pct} of the period's class days.`}>
        <Select value={single} onChange={setSingle} options={[{ value: '', label: forProgram ? `— every ${template.name} student —` : '— whole year groups —' }, ...pool.map((s) => ({ value: s.id, label: `${s.full_name} (${s.level}${programTpl(s) ? `, ${programTpl(s).name}` : ''}${isPast(s) ? ', Past' : ''})` }))]} />
      </Field>
      {!single && forProgram && (
        <div>
          <span className="label">{template.name} stays ending in {periodLabel}</span>
          <p className="text-sm text-slate-700">{candidates.length ? candidates.map((s) => `${s.full_name} (${s.level}${endDateOf(s) ? `, until ${fmtDate(endDateOf(s), { day: 'numeric', month: 'short' })}` : ', no end date'})`).join(' · ') : <span className="text-slate-500">None. A student gets this report when their Program is {template.name} and their expected end date falls in the period. The dates decide: a stay with a start date and an expected end date that is on the roll for under {pct} of every quarter it touches goes in the {template.name}.</span>}</p>
          <span className="mt-1 block text-xs text-slate-500">For anyone else, choose them under One student only: with this template chosen, they get a {template.name} report.</span>
          <span className="mt-1 block text-xs text-slate-400">Each report has the learning areas of the student's year group: a comment where the area takes one, a level for the rest, no review scores. The page prints the stay's dates from the student's start and expected end dates.</span>
        </div>
      )}
      {!single && !forProgram && (
        <div>
          <span className="label">Year groups</span>
          <div className="flex flex-wrap gap-3">
            {(template?.yearGroups || []).map((g) => <Checkbox key={g} checked={groups.includes(g)} onChange={(on) => setGroups(on ? [...groups, g] : groups.filter((x) => x !== g))} label={`${g} (${active.filter((s) => s.level === g && !programTpl(s)).length})`} />)}
          </div>
        </div>
      )}
      {homeroomGroups.length > 0 && (
        <div>
          <span className="label">Homeroom teacher</span>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-700">
            {homeroomGroups.map((g) => <span key={g}>{g}: {scheduledHomeroom(schedule, g) ? <b className="font-semibold">{scheduledHomeroom(schedule, g)}</b> : <span className="text-amber-700">none on the Schedule</span>}</span>)}
          </div>
          <span className="mt-1 block text-xs text-slate-400">From the Schedule. Reports follow it when a class's homeroom teacher changes there.</span>
        </div>
      )}
      <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
        {!known ? 'Checking which reports already exist…' : <>{fresh.length} report{fresh.length === 1 ? '' : 's'} will be created</>}{candidates.length - notMade.length > 0 ? `; ${candidates.length - notMade.length} student(s) already have a ${periodLabel} report and are skipped` : ''}.
        {singleProgram && <div className="mt-1 text-xs">{candidates[0].full_name} {programTpl(candidates[0]) === singleProgram ? `is in the ${singleProgram.name}, so the report uses` : 'gets'} the {singleProgram.name} template.</div>}
        {programOut.length > 0 && <div className="mt-1 text-xs">Left out, as they get the {programTpl(programOut[0]).name} report (choose that template): {programOut.map((s) => s.full_name).join(', ')}.</div>}
        {!single && short.length > 0 && <div className="mt-1 text-xs text-amber-800">Left out, on the roll for under {pct} of the {classDays} class days: {short.map(why).join('; ')}. To make one anyway, choose them under One student only.</div>}
        {single && short.length > 0 && <div className="mt-1 text-xs text-amber-800">{why(short[0])} is on the roll for under {pct} of the {classDays} class days, so creating whole year groups leaves them out. Create it only as an agreed exception.</div>}
        {pastIn.length > 0 && <div className="mt-1 text-xs">Included although set to Past, as they were on the roll for at least {pct} of the {classDays} class days: {pastIn.map(why).join('; ')}.</div>}
        {period && Number(period.index) > 1 && <div className="mt-1 text-xs">Previous levels are copied from each student's most recent earlier report this year.</div>}
        {date && <div className="mt-1 text-xs">They get the report date {fmtDate(date)}, as on the other {periodLabel} reports.</div>}
      </div>
      <div className="flex justify-end gap-2"><button className="btn-secondary" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={busy || !known || !fresh.length} onClick={create}>{busy ? 'Creating…' : `Create ${fresh.length || ''}`}</button></div>
    </div>
  )
}
