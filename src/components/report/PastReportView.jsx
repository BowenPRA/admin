/* eslint-disable react-refresh/only-export-components -- the panel's hooks sit beside the panel */
import { memo, useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, ChevronUp, ExternalLink, History, House, X } from 'lucide-react'
import { useData } from '../../lib/DataContext'
import { useAuth } from '../../lib/AuthContext'
import { tFor } from '../../lib/i18n'
import { fmtDate } from '../../lib/report/utils'
import { loadEarlierReports } from '../../lib/report/loaders'
import { readReport, lastByArea, lastSkills, ownAreas, periodName } from '../../lib/report/past'
import { Icon } from './icons'

// A student's earlier reports beside the one being written: the panel (or, on a narrow screen,
// the sheet) and the one-line reminder at each box. Reading only: nothing here can save.

const EN = tFor('en') // the reports pages are in English

/**
 * The reports before this one, ready to read: { status: 'loading' | 'ready' | 'failed', list: [{ report, notes, view }], last, lastSkills, retry }.
 * It is read once, apart from the report being written, and the object stays the same while someone
 * types, so nothing drawn from it is drawn again on a keystroke.
 */
export function useEarlierReports(report, student) {
  const { reportSettings: settings, teachers, schedule } = useData()
  const { me } = useAuth()
  const [state, setState] = useState({ id: '', status: 'loading', rows: [] })
  const [turn, setTurn] = useState(0)
  const { id, student_id, school_year, period_index, year_group } = report || {}
  useEffect(() => {
    if (!id) return
    let alive = true
    loadEarlierReports({ id, student_id, school_year, period_index })
      .then((rows) => { if (alive) setState({ id, status: 'ready', rows }) })
      .catch(() => { if (alive) setState({ id, status: 'failed', rows: [] }) })
    return () => { alive = false }
  }, [id, student_id, school_year, period_index, turn])
  const retry = useCallback(() => { setState({ id: '', status: 'loading', rows: [] }); setTurn((n) => n + 1) }, [])
  const mine = ownAreas(me?.subjects, year_group).join('|')
  const homeroomMine = !!me?.homeroom_groups?.includes(year_group)
  const partial = student?.partial_from || null // the only field of the student the reading needs
  return useMemo(() => {
    const current = state.id === id ? state : { status: 'loading', rows: [] }
    const list = settings ? current.rows.map((p) => ({
      ...p, view: readReport(settings, { ...p, student: { partial_from: partial } }, { mine: mine.split('|'), teachers, schedule }),
    })) : []
    return { status: current.status, list, last: lastByArea(list), lastSkills: lastSkills(list), homeroomMine, retry }
  }, [state, id, settings, teachers, schedule, mine, homeroomMine, partial, retry])
}

const WIDE = '(min-width: 1280px)'
/** Whether there is room for the panel beside the writing. */
export function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches)
  useEffect(() => {
    const q = window.matchMedia(WIDE)
    const on = () => setWide(q.matches)
    q.addEventListener('change', on)
    return () => q.removeEventListener('change', on)
  }, [])
  return wide
}

/** A level in the scale's own colour. */
export function LevelTag({ level, t = EN }) {
  if (!level) return <span className="whitespace-nowrap text-xs text-slate-400">{t('pastNotAssessed')}</span>
  return <span className="inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold text-white" style={{ background: level.color }}>{level.name}</span>
}

const Words = ({ children }) => <p className="whitespace-pre-line break-words text-[13px] leading-relaxed text-slate-700">{children}</p>
const Small = ({ children }) => <div className="mb-0.5 text-[11px] font-semibold text-slate-500">{children}</div>
const None = ({ children }) => <p className="text-[13px] italic text-slate-400">{children}</p>

/** What was written in one area (or by one teacher, on a Global Program report). */
function AreaWords({ area, t }) {
  const { writes } = area
  return (
    <div className="space-y-2">
      {writes.comment && (area.comment ? <Words>{area.comment}</Words> : <None>{t('pastNoComment')}</None>)}
      {area.next && <div><Small>{t('pastNext')}</Small><Words>{area.next}</Words></div>}
      {area.description ? (
        <div><Small>{t('writingDescription')}</Small><p className="whitespace-pre-line break-words text-xs leading-relaxed text-slate-500">{area.description}</p></div>
      ) : !writes.comment && writes.description && <None>{t('pastNoDescription')}</None>}
    </div>
  )
}

const marks = (cls, t) => [cls.score, cls.summative && `${t('pastEndOfYear')} ${cls.summative}`].filter(Boolean).join(' · ')

const AreaBlock = ({ area, t }) => (
  <li className={`rounded-xl border px-3.5 py-3 ${area.mine ? 'border-sky-200 bg-sky-50/50' : 'border-slate-200 bg-white'}`}>
    <div className="space-y-1.5">
      {area.classes.map((c) => (
        <div key={c.key} className="flex items-start gap-2">
          <Icon name={c.icon} size={15} className="mt-0.5 flex-none text-pra-blue" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold leading-snug text-slate-800">{c.name}</div>
            {marks(c, t) && <div className="text-xs tabular-nums text-slate-500">{marks(c, t)}</div>}
          </div>
          <LevelTag level={c.level} t={t} />
        </div>
      ))}
    </div>
    <div className="mt-2"><AreaWords area={area} t={t} /></div>
    {area.teacher && <p className="mt-2 text-xs text-slate-500">{area.teacher}</p>}
  </li>
)

const Heading = ({ children }) => <h3 className="mb-2 text-xs font-bold text-slate-500">{children}</h3>

/** One earlier report from top to bottom; `homeroomMine` puts the homeroom parts with the reader's own. */
export const PastReportView = memo(function PastReportView({ past, homeroomMine = false, t = EN }) {
  const { view, notes } = past
  const mine = view.areas.filter((a) => a.mine)
  const others = view.areas.filter((a) => !a.mine)
  const homeroom = (
    <li key="homeroom" className={`rounded-xl border px-3.5 py-3 ${homeroomMine ? 'border-sky-200 bg-sky-50/50' : 'border-slate-200 bg-white'}`}>
      <div className="mb-2 flex items-start gap-2"><House size={15} className="mt-0.5 flex-none text-pra-blue" /><span className="text-sm font-bold leading-snug text-slate-800">{t('pastHomeroom')}</span></div>
      {view.homeroom.comment ? <Words>{view.homeroom.comment}</Words> : <None>{t('pastNoComment')}</None>}
      {view.homeroom.teacher && <p className="mt-2 text-xs text-slate-500">{view.homeroom.teacher}</p>}
      {view.skills && (
        <div className="mt-3 border-t border-slate-200/80 pt-2.5">
          <Small>{view.skills.title}</Small>
          <ul className="space-y-1">
            {view.skills.groups.flatMap((g) => g.items).map((it) => (
              <li key={it.key} className="flex items-center justify-between gap-3 text-[13px] text-slate-700"><span>{it.name}</span><LevelTag level={it.level} t={t} /></li>
            ))}
          </ul>
        </div>
      )}
    </li>
  )
  const yours = mine.length > 0 || homeroomMine
  return (
    <div className="space-y-5">
      {notes === null && <p className="text-xs text-amber-700">{t('pastNoNotes')}</p>}
      {yours && (
        <section><Heading>{t('pastYours')}</Heading>
          <ul className="space-y-2.5">{mine.map((a) => <AreaBlock key={a.id} area={a} t={t} />)}{homeroomMine && homeroom}</ul>
        </section>
      )}
      <section>{yours && <Heading>{t('pastOthers')}</Heading>}
        <ul className="space-y-2.5">{!homeroomMine && homeroom}{others.map((a) => <AreaBlock key={a.id} area={a} t={t} />)}</ul>
        {!view.areas.length && <p className="mt-2 text-xs text-slate-500">{t('pastNoParts')}</p>}
      </section>
    </div>
  )
})

/** The panel's inside: which report, its PDF, and the report itself, scrolling on its own. */
export const PastPanel = memo(function PastPanel({ past, schoolYear, name, onClose, autoFocus = false }) {
  const [chosen, setChosen] = useState('')
  const body = useRef(null)
  const closer = useRef(null)
  const { status, list, homeroomMine, retry } = past
  const shown = list.find((p) => p.report.id === chosen) || list[0]
  const choose = (id) => { setChosen(id); if (body.current) body.current.scrollTop = 0 }
  useEffect(() => { if (autoFocus) closer.current?.focus() }, [autoFocus])
  const r = shown?.report
  return (
    <>
      <div className="flex-none border-b border-slate-200 px-4 pb-3 pt-3.5">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold leading-tight text-slate-800">Previous reports</h2>
            {name && <p className="truncate text-xs text-slate-500">{name}</p>}
          </div>
          <button ref={closer} type="button" className="-mr-1.5 -mt-1 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-pra-sky" onClick={onClose} aria-label="Close previous reports"><X size={18} /></button>
        </div>
        {list.length > 1 && (list.length <= 3 && list.every((p) => p.report.school_year === schoolYear) ? (
          <div className="seg mt-2.5" role="group" aria-label="Which report">
            {list.map((p) => <button key={p.report.id} type="button" aria-pressed={p === shown} onClick={() => choose(p.report.id)}>{periodName(p.report, schoolYear)}</button>)}
          </div>
        ) : (
          <select className="input mt-2.5 !py-1.5" aria-label="Which report" value={r.id} onChange={(e) => choose(e.target.value)}>
            {list.map((p) => <option key={p.report.id} value={p.report.id}>{periodName(p.report, schoolYear)}</option>)}
          </select>
        ))}
        {r && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-slate-500">
            <span>{[list.length === 1 && <b key="q" className="font-semibold text-slate-700">{periodName(r, schoolYear)}</b>, r.year_group, r.report_date && fmtDate(r.report_date), r.status !== 'sent' && r.status !== 'published' && EN(`pastStatus_${r.status || 'draft'}`)].filter(Boolean).map((x, i) => <span key={i}>{i > 0 && ' · '}{x}</span>)}</span>
            <Link to={`/print/report/${r.id}`} target="_blank" className="inline-flex items-center gap-1 font-semibold text-pra-blue hover:underline">Open the PDF <ExternalLink size={13} /></Link>
          </div>
        )}
      </div>
      <div ref={body} className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-slate-50/60 px-4 py-4" tabIndex={0} role="region" aria-label="The earlier report">
        {status === 'loading' ? <p className="text-sm text-slate-500">Reading the earlier reports…</p>
          : status === 'failed' ? <PastFailed onRetry={retry} />
            : shown ? <PastReportView key={r.id} past={shown} homeroomMine={homeroomMine} /> : <p className="text-sm text-slate-500">There is no earlier report for this student.</p>}
      </div>
    </>
  )
})

/** A read that failed says so, with a way to try it again. */
export const PastFailed = ({ onRetry, t = EN, what = 'pastFailed' }) => (
  <p className="text-sm text-amber-800">{t(what)} <button type="button" className="font-semibold text-pra-blue hover:underline" onClick={onRetry}>{t('pastTryAgain')}</button></p>
)

/** The panel as a full-height sheet over the page: a phone, a narrow window, and the reports list. */
export function PastSheet({ onClose, ...panel }) {
  const close = useEffectEvent(() => onClose())
  useEffect(() => {
    const before = document.activeElement
    const onKey = (e) => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; before?.focus?.({ preventScroll: true }) }
  }, [])
  return (
    <div className="fixed inset-0 z-50 !m-0 flex justify-end bg-slate-900/40" onMouseDown={onClose}>
      <aside role="dialog" aria-modal="true" aria-label="Previous reports" className="fade-in flex h-full w-full flex-col bg-white shadow-2xl sm:max-w-md" onMouseDown={(e) => e.stopPropagation()}>
        <PastPanel {...panel} onClose={onClose} autoFocus />
      </aside>
    </div>
  )
}

/** The sheet for one row of the reports list: everything before that report. */
export function PastSheetFor({ report, student, onClose }) {
  const past = useEarlierReports(report, student)
  return <PastSheet past={past} schoolYear={report.school_year} name={student?.full_name || report.student_name} onClose={onClose} />
}

/**
 * One quiet line at an area's own box: "Quarter 1: On Target · 45/50 (90%) · Read the comment", which
 * opens there. `part` is 'comment' (with the course description under it, where the area had both),
 * or 'description' for an area with no comment.
 */
export const PastLine = memo(function PastLine({ entry, schoolYear, named = false }) {
  const [open, setOpen] = useState(false)
  if (!entry) return null
  const { report, cls, area } = entry
  const words = area.comment || area.next || area.description
  const others = area.classes.filter((c) => c.key !== cls.key).map((c) => c.name)
  const what = area.writes.comment && (area.comment || !area.description) ? 'comment' : 'course description'
  return (
    <div className="text-xs">
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-slate-500">
        <History size={13} className="flex-none text-slate-400" />
        <span className="font-semibold text-slate-600">{periodName(report, schoolYear)}{named && `, ${cls.name}`}:</span>
        {cls.level ? <span className="font-bold" style={{ color: cls.level.color }}>{cls.level.name}</span> : <span>not assessed</span>}
        {cls.score && <span className="tabular-nums">· {cls.score}</span>}
        {(words || area.writes.comment) && <span aria-hidden="true">·</span>}
        {words ? (
          <button type="button" className="inline-flex items-center gap-0.5 rounded font-semibold text-pra-blue hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-pra-sky" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            {open ? 'Hide' : 'Read'} the {what}{open ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        ) : area.writes.comment && <span>no comment written</span>}
      </div>
      {open && words && (
        <div className="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
          <AreaWords area={area} t={EN} />
          {(area.teacher || others.length > 0) && <p className="mt-1.5 text-xs text-slate-500">{[area.teacher, others.length > 0 && `one comment, also for ${others.join(', ')}`].filter(Boolean).join(' · ')}</p>}
        </div>
      )}
    </div>
  )
})

/** The same for the homeroom comment: "Quarter 1 · Read the homeroom comment". */
export const PastHomeroomLine = memo(function PastHomeroomLine({ past, schoolYear }) {
  const [open, setOpen] = useState(false)
  const last = past.list.find((p) => p.view.homeroom.comment)
  if (!last) return null
  const { teacher, comment } = last.view.homeroom
  return (
    <div className="text-xs">
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-slate-500">
        <History size={13} className="flex-none text-slate-400" />
        <span className="font-semibold text-slate-600">{periodName(last.report, schoolYear)}:</span>
        <button type="button" className="inline-flex items-center gap-0.5 rounded font-semibold text-pra-blue hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-pra-sky" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? 'Hide' : 'Read'} the comment{open ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>
      </div>
      {open && <div className="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5"><Words>{comment}</Words>{teacher && <p className="mt-1.5 text-xs text-slate-500">{teacher}</p>}</div>}
    </div>
  )
})
