import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Printer } from 'lucide-react'
import { db } from '../lib/db'
import { useData } from '../lib/DataContext'
import { useT, tFor } from '../lib/i18n'
import { longDate } from '../lib/printFormat'
import { whoName } from '../lib/todos'
import { isImageFile } from '../lib/todoFiles'
import { incidentFileUrl } from '../lib/incidentFiles'
import { incidentsError, label, reportTitleKey, severityOf, studentName, studentsOf, timeText, typeLabel } from '../lib/incidents'
import { usePrintLang } from '../components/print/Sheets'
import { Empty, Spinner } from '../components/ui'

// One incident on paper, laid out like the Word form it replaces (INJURY REPORT /
// INCIDENT REPORT in the shared drive): the logo, the title, a table of the parts with
// the label on the left, then the pictures. Empty parts still print, with room to
// write by hand. Long text runs on to a second page.

function Row({ name, children, tall }) {
  return (
    <tr className="break-inside-avoid">
      <th className="w-[38mm] border border-slate-300 bg-slate-50 px-[2.5mm] py-[2mm] text-left align-top text-[9pt] font-bold text-pra-navy">{name}</th>
      <td className={`whitespace-pre-wrap border border-slate-300 px-[2.5mm] py-[2mm] align-top text-[10pt] leading-snug text-slate-900 ${tall ? 'h-[16mm]' : 'h-[8mm]'}`}>{children}</td>
    </tr>
  )
}

export default function PrintIncident() {
  const { id } = useParams()
  const { t } = useT()
  const { loading, students, teachers } = useData()
  const [params, setParams] = useSearchParams()
  const { lang, setLang } = usePrintLang(params, setParams)
  const T = useMemo(() => tFor(lang), [lang])
  const [state, setState] = useState(null)
  const [urls, setUrls] = useState({})

  useEffect(() => {
    let on = true
    db.incidents.get(id).then((x) => on && setState({ x, error: '' })).catch((e) => on && setState({ x: null, error: incidentsError(e) }))
    return () => { on = false }
  }, [id])
  const x = state?.x
  const files = useMemo(() => x?.files || [], [x])
  useEffect(() => {
    let on = true
    Promise.all(files.map((f) => incidentFileUrl(f).catch(() => ''))).then((list) => on && setUrls(Object.fromEntries(list.map((u, i) => [i, u]))))
    return () => { on = false }
  }, [files])

  const title = x ? T(reportTitleKey(x)) : ''
  useEffect(() => { if (x) document.title = `${title} #${x.number}` }, [x, title])

  if (loading || !state) return <Spinner />
  if (!x) return <div className="p-6"><Empty text={state.error || t('incNotFound')} /></div>

  const staff = x.kind === 'staff'
  const list = studentsOf(x, students)
  const pictures = files.map((f, i) => ({ f, url: urls[i] })).filter((p) => isImageFile(p.f))
  const others = files.filter((f) => !isImageFile(f))
  const sv = severityOf(x.severity)
  const by = whoName(x.created_by, teachers, lang)

  return (
    <div className="min-h-screen bg-slate-200 print:bg-white">
      <style>{'@page { size: A4 portrait; margin: 12mm; }'}</style>
      <div className="no-print sticky top-0 z-10 border-b border-slate-300 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[210mm] flex-wrap items-center gap-2 px-3 py-2">
          <Link to={`/incidents?n=${x.number}`} className="btn-secondary"><ArrowLeft size={16} /> {t('back')}</Link>
          <div className="seg" role="group" aria-label={t('printLanguage')}>
            <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>English</button>
            <button type="button" aria-pressed={lang === 'vi'} onClick={() => setLang('vi')}>Tiếng Việt</button>
          </div>
          <div className="flex-1" />
          <span className="hidden text-xs text-slate-500 sm:inline">{t('incPrintHint')}</span>
          <button className="btn-primary" onClick={() => window.print()}><Printer size={16} /> {t('print')}</button>
        </div>
      </div>

      <article className="mx-auto my-6 w-[210mm] max-w-full bg-white p-[14mm] text-slate-900 shadow-lg print:my-0 print:w-auto print:p-0 print:shadow-none" style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}>
        <header className="flex items-start justify-between gap-8">
          <div className="min-w-0">
            <div className="text-[7.5pt] font-bold uppercase tracking-[0.18em] text-pra-blue">{T('incPrintOverline')}</div>
            <h1 className="mt-[1mm] text-[22pt] font-black uppercase leading-none tracking-tight text-pra-navy">{title}</h1>
            <div className="mt-[2.2mm] text-[9pt] text-slate-500">#{x.number}  ·  {typeLabel(x, lang)}{sv ? `  ·  ${label(sv, lang)}` : ''}  ·  {T(x.status === 'closed' ? 'incPrintClosed' : 'incPrintOpen')}</div>
          </div>
          <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Palm River Academy" className="h-[14mm] flex-none" />
        </header>
        <div className="ps-rule mb-[6mm] mt-[4mm]" />

        <table className="w-full border-collapse">
          <tbody>
            <Row name={T('incDate')}>{longDate(new Date(`${x.happened_on}T00:00:00`), lang)}</Row>
            <Row name={T('incTime')}>{timeText(x.happened_at)}</Row>
            {staff ? <Row name={T('incStaffMember')}>{x.staff_name}</Row> : (
              <>
                <Row name={T(list.length > 1 ? 'incPrintStudents' : 'incPrintStudent')}>{list.map((s) => (s.full_name && s.full_name !== studentName(s) ? `${s.full_name} (${studentName(s)})` : studentName(s))).join('\n')}</Row>
                <Row name={T('incClass')}>{x.class_label}</Row>
              </>
            )}
            <Row name={T('incWhere')}>{x.location}</Row>
            <Row name={T('incWhat')} tall>{x.description}</Row>
            <Row name={T(staff ? 'incActionStaff' : 'incAction')} tall>{x.action_taken}</Row>
            <Row name={T('incWitnesses')}>{x.witnesses}</Row>
            {!staff && <Row name={T('incOnDuty')}>{x.teacher_on_duty}</Row>}
            {!staff && <Row name={T('incMainTeacher')}>{x.main_teacher}</Row>}
            {!staff && <Row name={T('incParents')} tall>{x.parent_contact}</Row>}
            <Row name={T('incFollowUp')} tall>{x.follow_up}</Row>
          </tbody>
        </table>

        {(pictures.length > 0 || others.length > 0) && (
          <section className="mt-[6mm] break-inside-avoid">
            <h2 className="mb-[2mm] text-[9pt] font-bold uppercase tracking-wider text-pra-navy">{T('incPictures')}</h2>
            <div className="grid grid-cols-2 gap-[3mm]">
              {pictures.map((p, i) => (
                <div key={i} className="flex h-[62mm] break-inside-avoid items-center justify-center overflow-hidden rounded-[1.5mm] border border-slate-200 bg-slate-50">
                  {p.url ? <img src={p.url} alt={p.f.name} className="max-h-full max-w-full object-contain" /> : <span className="text-[8pt] text-slate-400">{p.f.name}</span>}
                </div>
              ))}
            </div>
            {others.length > 0 && <p className="mt-[2mm] text-[8.5pt] text-slate-600">{T('incPrintAttached')}: {others.map((f) => f.name).join(', ')}</p>}
          </section>
        )}

        <footer className="mt-[8mm] flex justify-between gap-4 border-t border-slate-200 pt-[1.6mm] text-[7pt] text-slate-500">
          <span>Palm River Academy English Center  ·  The Current</span>
          <span>{[by && x.created_at && T('incPrintBy', { name: by, date: longDate(new Date(x.created_at), lang) }),T('printedOn', { date: longDate(new Date(), lang) })].filter(Boolean).join('  ·  ')}</span>
        </footer>
      </article>
    </div>
  )
}
