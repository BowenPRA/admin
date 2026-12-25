import { useEffect, useState } from 'react'
import { useToast } from '../../lib/toast'
import { Link } from 'react-router-dom'
import { ChevronRight, ExternalLink } from 'lucide-react'
import { useData } from '../../lib/DataContext'
import { useAuth } from '../../lib/AuthContext'
import { useT } from '../../lib/i18n'
import { db } from '../../lib/db'
import { fmtDate } from '../../lib/report/utils'
import { loadReportParts } from '../../lib/report/loaders'
import { byPeriod, ownAreas, periodName, readReport, studentReports } from '../../lib/report/past'
import { openTranscript } from '../../lib/transcripts'
import { PastFailed, PastReportView } from './PastReportView'

// Upper Secondary students get two comments and a transcript each quarter in place of a report
// (pages/reports/UpperSecondary.jsx; Year 9 counts with them).
const COMMENTS_ONLY = ['Upper Secondary', 'Year 9']

/**
 * One student's reports, newest first, each opening to read in place: for the student window.
 * `exceptId` leaves one out. The list is one small read; a report's parts are read when it is opened.
 */
export default function PastReports({ studentId, exceptId }) {
  const { t } = useT()
  const { students, reportSettings } = useData()
  const [state, setState] = useState({ of: '', rows: null, failed: false })
  const [turn, setTurn] = useState(0)
  const commentsOnly = COMMENTS_ONLY.includes(students.find((s) => s.id === studentId)?.level)
  useEffect(() => {
    if (!studentId) return
    let alive = true
    Promise.all([db.reports.list({ student_id: studentId }), commentsOnly ? db.upperSecondary.list({ student_id: studentId }) : []])
      .then(([reports, quarters]) => {
        if (!alive) return
        const periods = reportSettings?.periods || []
        const comments = quarters.filter((q) => q.homeroom_comment || q.academic_comment || q.transcript)
          .map((q) => ({ ...q, commentsOnly: true, period_index: periods.find((p) => p.label === q.period_label)?.index || Number(/\d+/.exec(q.period_label)?.[0]) || 0 }))
        setState({ of: studentId, rows: [...studentReports(reports, studentId, exceptId), ...comments].sort((a, b) => byPeriod(b, a)), failed: false })
      })
      .catch(() => { if (alive) setState({ of: studentId, rows: null, failed: true }) })
    return () => { alive = false }
  }, [studentId, exceptId, commentsOnly, turn]) // eslint-disable-line react-hooks/exhaustive-deps -- the periods only order the list
  if (!studentId) return <p className="text-sm text-slate-500">{t('pastNone')}</p>
  if (state.of !== studentId) return <div className="h-12 animate-pulse rounded-xl bg-slate-100" aria-hidden="true" />
  if (state.failed) return <PastFailed t={t} onRetry={() => { setState({ of: '', rows: null, failed: false }); setTurn((n) => n + 1) }} />
  if (!state.rows.length) return <p className="text-sm text-slate-500">{t('pastNone')}</p>
  return <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">{state.rows.map((r) => <PastRow key={r.id} report={r} />)}</ul>
}

function PastRow({ report: r }) {
  const toast = useToast()
  const { t, lang } = useT()
  const { students, reportSettings: settings } = useData()
  const [open, setOpen] = useState(false)
  const [everOpen, setEverOpen] = useState(false)
  const about = r.commentsOnly ? [] : [r.year_group, t(`pastStatus_${r.status || 'draft'}`), r.report_date && fmtDate(r.report_date, lang === 'vi' ? { day: 'numeric', month: 'numeric', year: 'numeric' } : undefined)].filter(Boolean)
  return (
    <li>
      <div className="flex items-center gap-1 pr-2 hover:bg-slate-50">
        <button type="button" aria-expanded={open} onClick={() => { setOpen((v) => !v); setEverOpen(true) }}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-3 py-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-pra-sky">
          <ChevronRight size={16} className={`flex-none text-slate-400 transition-transform ${open ? 'rotate-90' : ''}`} />
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-slate-800">{periodName(r, settings?.schoolYear, lang)}</span>
            {about.length > 0 && <span className="block truncate text-xs text-slate-500">{about.join(' · ')}</span>}
          </span>
        </button>
        {r.commentsOnly ? r.transcript && (
          <button type="button" className="btn-ghost !px-2.5 !py-1 text-xs" onClick={() => openTranscript(r.transcript).catch((e) => toast.error(e.message))}>{t('pastTranscript')} <ExternalLink size={13} /></button>
        ) : <Link to={`/print/report/${r.id}`} target="_blank" title={t('openPdf')} className="btn-ghost !px-2.5 !py-1 text-xs">PDF <ExternalLink size={13} /></Link>}
      </div>
      {everOpen && (
        <div hidden={!open} className="border-t border-slate-100 bg-slate-50/70 px-3 py-3 sm:px-4">
          {r.commentsOnly ? (
            <dl className="space-y-3">
              {[['pastHomeroom', r.homeroom_comment], ['pastAcademicComment', r.academic_comment]].map(([label, words]) => (
                <div key={label}><dt className="text-xs font-semibold text-slate-500">{t(label)}</dt><dd className="whitespace-pre-line text-[13px] leading-relaxed text-slate-700">{words || <span className="italic text-slate-400">{t('pastNoComment')}</span>}</dd></div>
              ))}
            </dl>
          ) : <PastRead report={r} student={students.find((s) => s.id === r.student_id)} />}
        </div>
      )}
    </li>
  )
}

/** The report inside its row, read the first time the row is opened. */
function PastRead({ report, student }) {
  const { t, lang } = useT()
  const { reportSettings: settings, teachers, schedule } = useData()
  const { me } = useAuth()
  const [parts, setParts] = useState(null)
  const [failed, setFailed] = useState(false)
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    let alive = true
    loadReportParts([report]).then(([p]) => { if (alive) setParts(p) }).catch(() => { if (alive) setFailed(true) })
    return () => { alive = false }
  }, [report, turn])
  if (failed) return <PastFailed t={t} what="pastFailedOne" onRetry={() => { setFailed(false); setTurn((n) => n + 1) }} />
  if (!parts || !settings) return <div className="h-24 animate-pulse rounded-xl bg-slate-100" aria-hidden="true" />
  const view = readReport(settings, { ...parts, student }, { mine: ownAreas(me?.subjects, report.year_group), teachers, schedule, lang })
  return <PastReportView past={{ ...parts, view }} homeroomMine={!!me?.homeroom_groups?.includes(report.year_group)} t={t} />
}
