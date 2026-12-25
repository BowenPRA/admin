import { useCallback, useEffect, useRef, useState, useMemo } from 'react'
import { useToast } from '../../lib/toast'
import { useLocation, useParams, useSearchParams, Link } from 'react-router-dom'
import { ArrowLeft, Printer, Eye, EyeOff, Lock, ChevronDown, ChevronUp, Plus, Users, Copy, Check, Languages, AlertTriangle, PenLine, History } from 'lucide-react'
import { useData } from '../../lib/DataContext'
import { photoSrc } from '../../lib/report/photo'
import { partialFrom } from '../../lib/studentRecords'
import { useAuth } from '../../lib/AuthContext'
import { useT } from '../../lib/i18n'
import { db, genId } from '../../lib/db'
import { loadReportBundle } from '../../lib/report/loaders'
import { backTo } from '../../lib/listAddress'
import { createAutosave, savesSettled, takeUnsaved, skillField, withReportFields, reportFields, saveReportFields } from '../../lib/report/autosave'
import { subjectByKey, completion, charCount, levelInfo, hasNum, sectionsByTier, missingAreas, buildSection, pctFromRaw, overHundred, isNA, teacherNameFor, sectionTeacher, hasReviewScores, scheduledHomeroom, reportHomeroom, isHomeroomSignature, templateOf, skillGroupsFor, textLimits, textMinimums, writingFor, fixedDescription, classScores, avg, isPublished, isProgramReport, stayLine, optionalPart, ownLayout, tierOf, teacherGroups } from '../../lib/report/utils'
import { TIERS } from '../../lib/report/defaults'
import { reportTitle } from '../../lib/report/strings'
import { Card, Field, TextInput, TextArea, NumberInput, Select, Spinner, LevelPicker, SaveState, ReportStatusChip } from '../../components/ui'
import { Icon } from '../../components/report/icons'
import { WritingTags } from '../../components/report/WritingTags'
import ReportPdfPreview, { ReportCheckNotes } from '../../components/report/ReportPdfPreview'
import { useEarlierReports, useWide, PastPanel, PastSheet, PastLine, PastHomeroomLine } from '../../components/report/PastReportView'
import { periodName } from '../../lib/report/past'
import { wordingIssues } from '../../lib/report/wording'
import { viField, fromField, viState, viPatch, stillFits, viCounts } from '../../lib/report/viSource'
import { diffWords } from '../../lib/newsletter/text'
import { legalFirstName } from '../../lib/names'

const STALE_MS = 2 * 60 * 1000 // a tab left open longer than this is read again when someone comes back to it

// Browser spell check on everything teachers write.
const EN = { spellCheck: true, lang: 'en' }
const VI = { spellCheck: true, lang: 'vi' }

/** Wording advice under a text box (school, report card, grades/tests, nickname, missing accents). Never blocks. */
function Wording({ text, lang = 'en', name }) {
  const issues = wordingIssues(Array.isArray(text) ? text.join('\n') : text, { lang, legalName: name?.legal, nickname: name?.nickname })
  if (!issues.length) return null
  return issues.map((m) => <span key={m} className="mt-0.5 flex items-start gap-1 font-semibold text-amber-700"><AlertTriangle size={12} className="mt-0.5 flex-none" />{m}</span>)
}

const GUIDE_KEY = 'pra-report-guide-hidden'
const PAST_KEY = 'pra-report-previous-open'

/** Notes for teachers, with the student's legal first name ready to copy. */
function WritingGuide({ name }) {
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem(GUIDE_KEY) === '1' } catch { return false } })
  const [copied, setCopied] = useState(false)
  const toggle = () => setHidden((h) => { try { localStorage.setItem(GUIDE_KEY, h ? '0' : '1') } catch { /* private window */ } return !h })
  const copy = async () => {
    try { await navigator.clipboard.writeText(name.legal); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* clipboard blocked: the name is still visible to type */ }
  }
  const showNick = name.nickname && name.nickname.trim().toLowerCase() !== name.legal.toLowerCase()
  return (
    <section className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-sm text-indigo-950">
      <div className="flex flex-wrap items-center gap-2">
        <PenLine size={15} className="text-indigo-600" />
        <span className="font-bold">Writing comments</span>
        {name.legal && (<>
          <span className="text-indigo-900/80">· Use the legal first name</span>
          <button type="button" onClick={copy} title="Copy the name" className="inline-flex items-center gap-1.5 rounded-md bg-white px-2 py-0.5 font-bold text-slate-800 ring-1 ring-indigo-200 hover:bg-indigo-100">
            {name.legal} {copied ? <Check size={13} className="text-green-600" /> : <Copy size={13} className="text-indigo-500" />}
          </button>
          {showNick && <span className="text-xs text-indigo-900/70">not the nickname “{name.nickname}”</span>}
        </>)}
        <button type="button" className="btn-ghost ml-auto !py-1 text-xs" onClick={toggle}>{hidden ? <ChevronDown size={14} /> : <ChevronUp size={14} />} {hidden ? 'Show guidelines' : 'Hide guidelines'}</button>
      </div>
      {!hidden && (
        <>
          <ul className="mt-2 grid list-disc gap-x-8 gap-y-1 pl-5 text-[13px] sm:grid-cols-2">
            <li>Use the student’s <b>legal first name</b>, not their nickname, with Vietnamese accents where the name has them.</li>
            <li>Never refer to Palm River Academy as a <b>school</b>. Say “Palm River Academy” or “our learning community”.</li>
            <li>Never call this a <b>report card</b>. It is a Learning Progress Report.</li>
            <li>Avoid <b>grades</b> and <b>tests</b>. Say <b>scores</b> and <b>assessments</b>.</li>
            <li>Call the reporting period a <b>quarter</b>, never a term.</li>
            <li>A comment shorter than its minimum counts as not written yet, so it stays on your task list.</li>
            <li className="sm:col-span-2">Spell check is on: fix words underlined in red (right-click a word for suggestions). Words that break these rules are flagged under the box as you type.</li>
          </ul>
          {name.legal && name.guessed && <p className="mt-1.5 text-xs text-indigo-900/70">“{name.legal}” was worked out from the full name “{name.full}”. If it is not right, ask the office to enter the legal first name on the student record.</p>}
        </>
      )}
    </section>
  )
}

const filled = (v) => (Array.isArray(v) ? v.some((x) => (x || '').trim()) : !!(v || '').trim())

/**
 * Vietnamese versions folded away under one button per card, so the English
 * fields stay compact. `parts` = [[row, field], ...] for the status chip, which
 * also says when the English has changed since (lib/report/viSource.js).
 */
function ViPanel({ parts, openAll, children }) {
  const [open, setOpen] = useState(!!openAll?.open)
  // The header's Show/Hide button opens or closes every panel; each can still be toggled on its own after.
  const [seen, setSeen] = useState(openAll)
  if (openAll !== seen) { setSeen(openAll); if (openAll) setOpen(openAll.open) }
  const { needed, missing, changed } = viCounts(parts)
  const [label, tone] = !needed ? ['nothing to translate yet', 'bg-slate-100 text-slate-500']
    : !missing && !changed ? ['all written', 'bg-green-100 text-green-800']
      : [[missing && `${needed - missing} of ${needed} written`, changed && `English changed since${needed > 1 ? `: ${changed} of ${needed}` : ''}`].filter(Boolean).join(' · '), 'bg-amber-100 text-amber-800']
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/70">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
        className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-xs font-semibold text-slate-600 hover:bg-slate-100">
        <Languages size={14} className="text-pra-navy" /> Tiếng Việt
        <span className={`chip !py-0 ${tone}`}>{label}</span>
        <span className="ml-auto flex items-center gap-1 font-normal text-slate-400">{open ? 'Hide' : 'Show'} {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</span>
      </button>
      {open && <div className="space-y-2 border-t border-slate-200 p-3">{children}</div>}
    </div>
  )
}

/**
 * One Vietnamese box. While the English has changed since the Vietnamese was made, a note above it
 * shows which words, until someone says the Vietnamese fits (or a new translation is filled in).
 */
function ViBox({ label, row, field, onPatch, rows, max, min, name, disabled }) {
  const text = row?.[viField(field)]
  return (
    <div className="space-y-1.5">
      {viState(row, field) === 'changed' && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs leading-relaxed text-amber-950">
          <div className="font-semibold">The English changed since this was translated</div>
          <div className="mt-1 text-slate-700 [&_del]:mr-0.5 [&_del]:bg-red-100 [&_del]:text-red-800 [&_ins]:bg-green-100 [&_ins]:text-green-900 [&_ins]:no-underline" dangerouslySetInnerHTML={{ __html: diffWords(row[fromField(field)], row[field]) }} />
          {!disabled && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" className="btn-secondary !py-1 text-xs" onClick={() => onPatch(stillFits(row, field))}><Check size={13} /> The Vietnamese still fits</button>
              <span>If it does not, correct it below first, then press this.</span>
            </div>
          )}
        </div>
      )}
      <Field label={label} right={<Count text={text} max={max} min={min} />} hint={<Wording lang="vi" text={text} name={name} />}>
        <TextArea {...VI} rows={rows} value={text || ''} onChange={(v) => onPatch(viPatch(row, field, v))} disabled={disabled} />
      </Field>
    </div>
  )
}

const COUNT_TONES = {
  empty: { text: 'text-slate-500', bar: 'bg-slate-300' },
  short: { text: 'font-semibold text-amber-700', bar: 'bg-amber-400' },
  ok: { text: 'text-green-700', bar: 'bg-green-500' },
  full: { text: 'text-green-700', bar: 'bg-amber-400' },
  over: { text: 'font-semibold text-red-600', bar: 'bg-red-500' },
}

/**
 * "312 / 480" with a small meter: amber below the minimum (the box still saves,
 * but counts as not written yet), green in range (the meter turns amber when
 * nearly full), red when it will not fit. The tick on the meter marks the minimum.
 */
function Count({ text, max, min }) {
  const n = charCount(text)
  const state = n > max ? 'over' : min && n < min ? (n ? 'short' : 'empty') : n > max * 0.9 ? 'full' : 'ok'
  const note = { over: 'too long to fit', short: `too short: at least ${min} to count as written`, empty: `at least ${min}`, full: 'nearly full', ok: '' }[state]
  return (
    <span className={`inline-flex items-center gap-2 ${COUNT_TONES[state].text}`} title={min ? `${min}–${max} characters. Below ${min} it counts as not written yet.` : `Up to ${max} characters`}>
      <span className="relative h-1.5 w-16 overflow-hidden rounded-full bg-slate-200">
        <span className={`absolute inset-y-0 left-0 ${COUNT_TONES[state].bar}`} style={{ width: `${Math.min(100, (n / max) * 100)}%` }} />
        {min ? <span className="absolute inset-y-0 w-0.5 bg-slate-500/70" style={{ left: `${(min / max) * 100}%` }} /> : null}
      </span>
      <span>{n} / {max}{note ? ` · ${note}` : ''}</span>
    </span>
  )
}

/** The questions a box answers (the Global Program's, from Seth), numbered from `start`. */
function PromptList({ title, prompts, start = 1 }) {
  return (
    <div className="rounded-lg border border-teal-200 bg-teal-50/70 p-3 text-xs text-teal-900">
      <div className="mb-1 font-semibold">{title}</div>
      <ol className="list-decimal space-y-1 pl-4" start={start}>
        {prompts.map((p, i) => <li key={i}><b className="font-semibold">{p.title}:</b> {p.question}</li>)}
      </ol>
    </div>
  )
}

/**
 * Text written for a box that no longer prints (next focus, the student's
 * words, experiences: dropped 24 September 2026). It stays saved; this shows it
 * so the teacher can move it into a comment. Read-only.
 */
function NoLongerPrinted({ label, text }) {
  const shown = (Array.isArray(text) ? text.map((x) => (x || '').trim()).filter(Boolean).join(' · ') : (text || '')).trim()
  if (!shown) return null
  return <p className="mt-1 text-xs text-slate-500"><b className="font-semibold">{label} is no longer printed.</b> What you wrote: “{shown}”. Move it into the comment if you want to keep it.</p>
}

/** A fresh editor for each report, so nothing typed on one can reach another when only the address changes (the browser's Back list). */
export default function ReportEditor() {
  const { id } = useParams()
  return <Editor key={id} id={id} />
}

function Editor({ id }) {
  const toast = useToast()
  const { reportSettings: settings, teachers, schedule } = useData()
  const { me, isHead, canSubject, canHomeroom, displayName } = useAuth()
  const [bundle, setBundle] = useState(null)
  const [report, setReport] = useState(null)
  const [sections, setSections] = useState([])
  const [notes, setNotes] = useState({})
  const [err, setErr] = useState('')
  const [saveState, setSaveState] = useState('idle')
  const [saveError, setSaveError] = useState('')
  const [preview, setPreview] = useState(false)
  const [previewLang, setPreviewLang] = useState('en')
  const [check, setCheck] = useState(null)
  const [showHomeroom, setShowHomeroom] = useState(false)
  // Header button that opens or closes every Vietnamese panel at once.
  const [viAll, setViAll] = useState(null)
  // The student's earlier reports, read apart from this one (components/report/PastReportView.jsx).
  // Beside the writing the panel stays as this computer last had it; the sheet of a narrow screen starts closed.
  const past = useEarlierReports(report, bundle?.student)
  const wide = useWide()
  const [pastOpen, setPastOpen] = useState(() => { try { return localStorage.getItem(PAST_KEY) === '1' } catch { return false } })
  const [pastSheet, setPastSheet] = useState(false)
  const keepPast = useCallback((on) => { setPastOpen(on); try { localStorage.setItem(PAST_KEY, on ? '1' : '0') } catch { /* private window */ } }, [])
  const closePast = useCallback(() => keepPast(false), [keepPast])
  const closeSheet = useCallback(() => setPastSheet(false), [])
  // The bar at the top can take two lines: the panel beside the writing starts under it.
  const [bar, setBar] = useState(null)
  const [barHeight, setBarHeight] = useState(57)
  useEffect(() => {
    if (!bar) return
    const seen = new ResizeObserver(() => setBarHeight(bar.offsetHeight))
    seen.observe(bar)
    return () => seen.disconnect()
  }, [bar])

  // `latest` mirrors the three pieces of state so rapid keystrokes always build
  // on the newest value; it is only touched inside event handlers.
  const latest = useRef({ report: null, sections: [], notes: {} })
  // Autosave (lib/report/autosave.js). Only the fields that changed are sent, so a report
  // left open does not write old values over what someone else saved meanwhile.
  const [auto] = useState(() => createAutosave({ id }))
  const loadedAt = useRef(0)
  useEffect(() => {
    auto.open((state, message) => { setSaveState(state); setSaveError(message) })
    return () => { auto.close() }
  }, [auto])

  const show = (b) => {
    const notesMap = Object.fromEntries(b.courseNotes.map((n) => [n.subject_key, n]))
    latest.current = { report: b.report, sections: b.sections, notes: notesMap }
    loadedAt.current = Date.now()
    setBundle(b); setReport(b.report); setSections(b.sections); setNotes(notesMap)
  }
  const openPdf = async (e, lang) => {
    if (!auto.unsaved()) return // nothing unsaved: the link opens as usual
    e.preventDefault()
    const tab = window.open('', '_blank')
    await auto.flush()
    // The PDF is made from what is saved: without the last words it would look finished and be wrong.
    if (auto.unsaved()) { tab?.close(); toast.error('Your last changes are not saved yet, so the PDF would be missing them. Check the connection and try again.'); return }
    const url = `${window.location.href.split('#')[0]}#/print/report/${id}${lang ? `?lang=${lang}` : ''}`
    if (tab) tab.location = url; else window.location.assign(url)
  }
  // The live report for the PDF preview (a new object only when something changes).
  const pdfBundle = useMemo(() => bundle && { ...bundle, report, sections, courseNotes: Object.values(notes) }, [bundle, report, sections, notes])

  const patchReport = (p) => {
    const n = withReportFields(latest.current.report, p); latest.current.report = n; setReport(n)
    auto.queue('report', p, (fields) => saveReportFields(db, n.id, fields), () => reportFields(latest.current.report))
  }
  const patchSection = (sid, p) => {
    const fields = { ...p, updated_by: me?.email || null }
    const list = latest.current.sections.map((s) => (s.id === sid ? { ...s, ...fields } : s))
    latest.current.sections = list; setSections(list)
    auto.queue(`section:${sid}`, fields, (f) => db.sections.patch(sid, f), () => latest.current.sections.find((s) => s.id === sid))
  }
  const patchNote = (key, p) => {
    const r = latest.current.report
    // Notes are shared by the year group and found by year group + period + area.
    const where = { school_year: r.school_year, period_label: r.period_label, year_group: r.year_group, subject_key: key }
    const cur = latest.current.notes[key] || { id: genId(), ...where, description: '', description_vi: '', teacher_name: '' }
    const n = { ...cur, ...p }
    const map = { ...latest.current.notes, [key]: n }; latest.current.notes = map; setNotes(map)
    // Only the changed fields are sent, so an editor left open does not wipe a
    // translation or another teacher's text saved since it loaded.
    auto.queue(`note:${key}`, { ...where, ...p }, (fields) => db.courseNotes.save(fields), () => latest.current.notes[key])
  }
  // What an earlier editor of this report could not save (the connection dropped, then the page
  // was left) goes back in its boxes and is saved from here.
  const restore = (unsaved) => {
    for (const [key, fields] of Object.entries(unsaved)) {
      const [kind, ...rest] = key.split(':')
      const of = rest.join(':')
      if (kind === 'report') patchReport(fields)
      else if (kind === 'section' && latest.current.sections.some((s) => s.id === of)) patchSection(of, fields)
      else if (kind === 'note') patchNote(of, fields)
    }
  }
  useEffect(() => {
    let alive = true
    // The editor just left may still be saving: this one starts from what it wrote.
    savesSettled().then(() => loadReportBundle(id, settings)).then((b) => {
      if (!alive) return
      show(b)
      restore(takeUnsaved(id))
    }).catch((e) => { if (alive) setErr(e.message) })
    return () => { alive = false }
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps -- load once per report; a settings refresh must not reset the editor

  // A tab left open is read again when someone comes back to it (as DataContext does), so what
  // they correct next starts from what colleagues have written since. Never over unsaved typing.
  useEffect(() => {
    let alive = true
    const onShow = () => {
      if (document.visibilityState !== 'visible' || !loadedAt.current || Date.now() - loadedAt.current < STALE_MS || auto.unsaved()) return
      const typed = auto.edits()
      loadReportBundle(id, settings).then((b) => { if (alive && auto.edits() === typed) show(b) }).catch(() => {})
    }
    document.addEventListener('visibilitychange', onShow)
    return () => { alive = false; document.removeEventListener('visibilitychange', onShow) }
  }, [auto, id, settings])

  // Write on the reports list opens the report at that part (?area=english, ?area=homeroom).
  const [params] = useSearchParams()
  const listTo = backTo('/reports', useLocation())
  const area = params.get('area')
  const loaded = !!bundle
  useEffect(() => {
    if (!loaded || !area) return undefined
    // A moment later: the bar at the top is measured first (two or three rows on a phone), and the part goes under it.
    const timer = setTimeout(() => document.getElementById(`sec-${area}`)?.scrollIntoView({ block: 'start' }), 80)
    return () => clearTimeout(timer)
  }, [loaded, area])

  const [adding, setAdding] = useState('')
  const addArea = async (key) => {
    if (adding) return
    setAdding(key)
    const r = latest.current.report
    const sec = buildSection(r.id, key, settings, { yearGroup: r.year_group, teachers })
    try {
      await db.sections.save(sec)
      const list = [...latest.current.sections, sec]; latest.current.sections = list; setSections(list)
    } catch (e) { toast.error(e.message) } finally { setAdding('') }
  }

  if (err) return <div className="p-8 text-red-600">{err}</div>
  if (!bundle || !report || !settings) return <Spinner />

  const student = bundle.student
  const published = isPublished(report)
  const homeroomOk = canHomeroom(report) && (!published || isHead)
  const subjectOk = (key) => canSubject(key, report.year_group) && (!published || isHead)
  const levels = settings.levels || []
  // 'bi' = this student also gets a Vietnamese report (printed as its own page)
  const bi = report.lang === 'bi'
  const shownLang = bi ? previewLang : 'en'
  const tiers = sectionsByTier(settings, sections, report.year_group)
  const comp = completion(report, sections, settings, teachers)
  const periods = settings.periods || []
  const isLastPeriod = periods.length > 0 && Number(report.period_index) >= Math.max(...periods.map((p) => Number(p.index)))
  const lastLabel = periods.length ? periods[periods.length - 1].label : 'final'
  const missing = missingAreas(settings, report, sections, student).filter((k) => subjectOk(k))
  const teacherNames = teachers.filter((t) => t.active !== false).map((t) => `${t.title ? t.title + ' ' : ''}${t.name}`)
  // The homeroom teacher comes from the Schedule; the name typed here counts only while the Schedule has none.
  const scheduledHr = scheduledHomeroom(schedule, report.year_group)
  const fromSchedule = <>From the <Link to="/schedule" className="font-semibold text-pra-blue">Schedule</Link></>
  const legal = legalFirstName(student)
  const name = { legal: legal.name, guessed: legal.guessed, nickname: student?.nickname || '', full: student?.full_name || report.student_name || '' }
  const reviewScores = hasReviewScores(settings, report)
  // Character limits and suggested minimums (a template can raise them, e.g. Early Years Applied English).
  const L = textLimits(settings, report)
  const MIN = textMinimums(settings, report)
  // Headings and learner skills follow the report's template (Early Years has its own).
  const template = templateOf(settings, report)
  // A Global Program report: a comment answering the template's questions, or a level only.
  const programReport = isProgramReport(settings, report)
  // Parts the template lets a teacher leave empty (Global Program: the homeroom comment and the learner skills).
  const optionalHomeroom = optionalPart(settings, report, 'homeroom')
  const optionalSkills = optionalPart(settings, report, 'skills')
  const hasPast = past.list.length > 0
  const pastShown = hasPast && pastOpen && wide && !preview
  const lastSkills = homeroomOk ? past.lastSkills : new Map()
  const togglePast = () => { if (!wide) setPastSheet(true); else if (preview) { setPreview(false); keepPast(true) } else keepPast(!pastOpen) }
  // With a panel beside the writing, a card puts the level and score above its boxes, which keep the full width.
  const narrow = pastShown || (preview && wide)
  const cardProps = { narrow, past, reviewScores, settings, levels, bi, teachers, isHead, signName: displayName, yearGroup: report.year_group, isLastPeriod, lastLabel, name, viAll, limits: L, minimums: MIN, report, prompts: programReport ? template?.prompts || [] : [] }
  // The Global Program page (since the redesign): its areas in two groups as the page shows
  // them, Subjects (a comment and next steps) and Also joined (a level only); else the tiers.
  const ownPage = ownLayout(settings, report)
  // Its ratings' heading: English in Class, or How I Learn in Nursery and Kindergarten (their own report's learner skills).
  const skillsTitle = reportTitle(template, template?.earlyYears ? 'skillsEarly' : 'skills', 'en')
  // A function, as tierHint below is defined after it.
  const editorGroups = () => {
    if (!ownPage) return TIERS.map((tier) => ({ key: tier.key, title: reportTitle(template, tier.key, 'en'), hint: tierHint(tier), sections: tiers[tier.key] }))
    // Grouped by teacher (since 19 November 2026): a card for each teacher, then the level-only classes.
    if (template?.byTeacher) {
      const { groups, levelOnly } = teacherGroups(settings, report, sections, teachers)
      return [
        { key: 'teachers', title: reportTitle(template, 'subjects', 'en'), sections: [], teacherGroups: groups,
          hint: `A card for each teacher: a level for each of their classes, then one comment and next steps covering all of them. The comment answers Seth's questions 1 to 3, the next steps question 4. Up to ${L.academic_comment} characters for a teacher with Math, Science or English, ${L.specialist_comment} for the others, and ${L.next_steps} for next steps. The classes come from the Teachers page.` },
        { key: 'also', title: reportTitle(template, 'alsoJoined', 'en'), sections: levelOnly,
          hint: 'A level only: these classes print in one strip with no comment.' },
      ]
    }
    const all = [...tiers.academic, ...tiers.specialist, ...tiers.vocational]
    const has = (s) => writingFor(settings, s.subject_key, report.year_group, report).comment
    return [
      { key: 'subjects', title: reportTitle(template, 'subjects', 'en'), sections: all.filter(has),
        hint: `A level, a comment and next steps for each subject: the comment answers Seth's questions 1 to 3, the next steps question 4 (shown above each box). Up to ${L.academic_comment} characters for the comment on Math, Science and English, ${L.specialist_comment} on the others, and ${L.next_steps} for next steps.` },
      { key: 'also', title: reportTitle(template, 'alsoJoined', 'en'), sections: all.filter((s) => !has(s)),
        hint: 'A level only: these classes print in one strip with no comment.' },
    ]
  }
  // Reports without review scores (Early Years, Years 1 to 3) leave that part out of the hint,
  // and a vocational area with its own comment (Early Years Physical Development) or a fixed
  // description (Movement) is named.
  const tierHint = (tier) => {
    if (programReport) {
      const own = tiers[tier.key].filter((s) => writingFor(settings, s.subject_key, report.year_group, report).comment).length
      return own === tiers[tier.key].length ? `A level and one comment for each area, answering the ${template?.name || 'program'} questions shown above the comment box.`
        : own ? 'A level for each area, and a comment where the area shows a comment box.' : 'A level only: these classes have no comment and no course description on this report.'
    }
    if (tier.key === 'academic' && !reviewScores) return tier.hint.replace(', progress review score', '')
    if (tier.key !== 'vocational') return tier.hint
    const named = (test) => tiers.vocational.map((s) => subjectByKey(settings, s.subject_key, report.year_group)).filter(test).map((sub) => sub.name)
    const own = named((sub) => writingFor(settings, sub.key, report.year_group).comment)
    const fixed = named((sub) => fixedDescription(sub))
    if (own.length && own.length === tiers.vocational.length) return TIERS.find((x) => x.key === 'specialist').hint
    let hint = tier.hint
    if (own.length) hint = `${hint.replace(' No individual comment.', '')} ${own.join(' and ')} ${own.length > 1 ? 'have' : 'has'} an individual comment for each student instead.`
    if (fixed.length) hint += ` ${fixed.join(' and ')} ${fixed.length > 1 ? 'print descriptions' : 'prints a description'} set in Report settings, so ${fixed.length > 1 ? 'they need' : 'it needs'} only a level.`
    return hint
  }

  return (
    <div style={{ '--bar-h': `${barHeight}px` }}>
        <div ref={setBar} className="sticky top-[var(--header-h,0px)] z-30 -mx-4 border-b border-slate-200 bg-[#f5f7fa]/95 px-4 py-2 backdrop-blur">
          <div className="flex flex-wrap items-center gap-2">
            <Link to={listTo} className="btn-ghost" title="Back to the reports" aria-label="Back to the reports"><ArrowLeft size={16} /></Link>
            {photoSrc(student?.photo) ? <img src={photoSrc(student.photo)} alt="" className="h-9 w-9 rounded-full object-cover" /> : null}
            <div className="mr-auto">
              <div className="font-bold leading-tight">{student?.full_name || report.student_name}</div>
              <div className="text-xs text-slate-500">{report.year_group} · {report.period_label} {report.school_year}{programReport && <> · <span className="font-semibold text-teal-700">{template?.name}{stayLine(student) && `, ${stayLine(student)}`}</span></>} · {comp.pct}% complete{partialFrom(student) && <> · <span className="font-semibold text-amber-700" title="Joins after the morning lessons, so this report has no academic learning">Partial day, from {partialFrom(student)}</span></>}</div>
            </div>
            <SaveState state={saveState} />
            {homeroomOk ? (
              <select className="input w-auto" value={report.status} onChange={(e) => patchReport({ status: e.target.value })}>
                <option value="draft">Draft</option><option value="ready">Ready to review</option>{(isHead || published) && <option value="published">Published</option>}{(isHead || report.status === 'sent') && <option value="sent">Sent</option>}
              </select>
            ) : <ReportStatusChip status={report.status} />}
            {hasPast ? (
              <button type="button" className={`btn border border-pra-sky/50 text-pra-navy ${pastShown ? 'bg-sky-100' : 'bg-sky-50 hover:bg-sky-100'}`} aria-expanded={wide ? pastShown : pastSheet} onClick={togglePast} title={pastShown ? 'Close the earlier reports' : 'Read the earlier reports beside this one'}>
                <History size={16} /> Previous reports <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold tabular-nums text-pra-navy ring-1 ring-pra-sky/40">{past.list.length === 1 ? periodName(past.list[0].report, report.school_year) : past.list.length}</span>
              </button>
            ) : past.status === 'ready' ? <span className="text-xs text-slate-500">No earlier report</span>
              : past.status === 'failed' && <span className="text-xs text-amber-700">Earlier reports could not be read. <button type="button" className="font-semibold text-pra-blue hover:underline" onClick={past.retry}>Try again</button></span>}
            {bi && <button className="btn-secondary" onClick={() => setViAll((v) => ({ open: !v?.open }))} title="Open or close every Vietnamese version"><Languages size={16} /> {viAll?.open ? 'Hide' : 'Show'} Tiếng Việt</button>}
            <button className="btn-secondary hidden xl:inline-flex" onClick={() => setPreview((v) => !v)}>{preview ? <EyeOff size={16} /> : <Eye size={16} />} Preview</button>
            <Link to={`/print/report/${id}`} target="_blank" className="btn-primary" title="Open the PDF to print or save" onClick={(e) => openPdf(e, '')}><Printer size={16} /> {bi ? 'English PDF' : 'PDF'}</Link>
            {bi && <Link to={`/print/report/${id}?lang=vi`} target="_blank" className="btn-primary" title="Open the PDF to print or save" onClick={(e) => openPdf(e, 'vi')}><Printer size={16} /> Tiếng Việt PDF</Link>}
          </div>
          {published && !isHead && <div className="mt-1 text-xs font-semibold text-amber-700">This report is {report.status === 'sent' ? 'sent' : 'published'}. Only the head teacher can change it now.</div>}
          {saveState === 'error' && <div className="mt-1 text-xs font-semibold text-red-600">Not saved yet{saveError ? ` (${saveError})` : ''}. What you typed is still here and is tried again every few seconds: keep this page open.</div>}
          {preview && <ReportCheckNotes check={check} lang={shownLang} className="mt-1 hidden xl:block" />}
        </div>

      <div className={`mt-5 grid gap-6 ${preview ? 'xl:grid-cols-[minmax(0,1fr)_auto]' : pastShown ? 'xl:grid-cols-[minmax(0,1fr)_360px]' : ''}`}>
      <div className="min-w-0 space-y-5">
        {(!published || isHead) && <WritingGuide name={name} />}

        {!isHead && !published && (() => {
          const mine = sections.filter((s) => subjectOk(s.subject_key))
          return (
            <div className={`flex flex-wrap items-center gap-2 rounded-xl border px-4 py-2.5 text-sm ${mine.length || homeroomOk ? 'border-sky-200 bg-sky-50 text-sky-900' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
              {mine.length || homeroomOk ? (<>
                <span className="font-semibold">You can edit:</span>
                {mine.map((s) => <a key={s.id} href={`#sec-${s.subject_key}`} onClick={(e) => { e.preventDefault(); document.getElementById(`sec-${s.subject_key}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }) }} className="chip bg-white text-sky-800 ring-1 ring-sky-200 hover:bg-sky-100">{subjectByKey(settings, s.subject_key, report.year_group).name}</a>)}
                {homeroomOk && <span className="chip bg-white text-amber-800 ring-1 ring-amber-200">Homeroom parts</span>}
                <span className="text-xs text-sky-700/80">Other sections are shown for reference.</span>
              </>) : <span><Lock size={14} className="mr-1 inline" />You are not linked to any part of this {report.year_group} report, so it is read-only.</span>}
            </div>
          )
        })()}

        {missing.length > 0 && !published && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
            <span>This report was created before {missing.map((k) => subjectByKey(settings, k).name).join(' and ')} {missing.length === 1 ? 'was' : 'were'} added to {report.year_group}.</span>
            {missing.map((k) => <button key={k} className="btn-secondary text-xs" disabled={!!adding} onClick={() => addArea(k)}><Plus size={14} /> Add {subjectByKey(settings, k).name}</button>)}
          </div>
        )}

        {!homeroomOk && (
          <Card locked title="Homeroom parts" subtitle={`Written by ${reportHomeroom(schedule, report) || 'the homeroom teacher'}. Shown for reference.`}
            actions={<button type="button" className="btn-ghost text-xs" onClick={() => setShowHomeroom((v) => !v)}>{showHomeroom ? <ChevronUp size={14} /> : <ChevronDown size={14} />} {showHomeroom ? 'Hide details' : 'Show details'}</button>}>
            <div className="text-sm"><div className="label">Homeroom teacher comment</div><p className="line-clamp-4 text-slate-600">{report.homeroom_note || <span className="italic text-slate-400">Not written yet</span>}</p></div>
          </Card>
        )}

        {(homeroomOk || showHomeroom) && (
          <div id="sec-homeroom" className="scroll-mt-[calc(var(--header-h,0px)+var(--bar-h,57px)+12px)]">
          <Card title="Overview" locked={!homeroomOk} subtitle="Report details and the comment printed at the top of the page. Homeroom teacher or head.">
            <div className="grid gap-3 sm:grid-cols-4">
              <Field label="Report date"><TextInput type="date" value={report.report_date || ''} onChange={(v) => patchReport({ report_date: v })} disabled={!homeroomOk} /></Field>
              {scheduledHr ? (
                <Field label="Homeroom teacher" hint={fromSchedule}><div className="input flex items-center bg-slate-50 text-slate-700">{scheduledHr}</div></Field>
              ) : (
                <Field label="Homeroom teacher" hint={`No homeroom teacher for ${report.year_group} on the Schedule yet`}><input className="input" list="teacher-names" value={report.homeroom_teacher || ''} onChange={(e) => patchReport({ homeroom_teacher: e.target.value })} disabled={!homeroomOk} /><datalist id="teacher-names">{teacherNames.map((n) => <option key={n} value={n} />)}</datalist></Field>
              )}
              <Field label="Class name" hint="Optional, e.g. Secondary"><TextInput value={report.class_name} onChange={(v) => patchReport({ class_name: v })} disabled={!homeroomOk} /></Field>
              <Field label="Reports" hint={bi ? 'Vietnamese prints as its own page' : undefined}><Select value={report.lang || 'en'} onChange={(v) => patchReport({ lang: v })} disabled={!homeroomOk} options={[{ value: 'en', label: 'English only' }, { value: 'bi', label: 'English and Vietnamese' }]} /></Field>
            </div>
            {homeroomOk && <div className="mt-3"><PastHomeroomLine past={past} schoolYear={report.school_year} /></div>}
            <Field label={`${ownPage ? reportTitle(template, 'homeroom', 'en', { nickname: name.legal || 'the student' }) : 'Homeroom teacher comment'}${optionalHomeroom ? ' (optional)' : ''}`} className="mt-3" right={<Count text={report.homeroom_note} max={L.homeroom_note} min={optionalHomeroom ? 0 : MIN.homeroom_note} />}
              hint={optionalHomeroom && !(report.homeroom_note || '').trim() ? `Optional on ${template?.name || 'this'} reports: left empty, it is left off the page and the student's name takes the row.` : <Wording text={report.homeroom_note} name={name} />}>
              <TextArea {...EN} rows={4} value={report.homeroom_note} onChange={(v) => patchReport({ homeroom_note: v })} disabled={!homeroomOk} placeholder={`How has ${name.legal || 'the student'} settled in and approached learning ${programReport ? 'during their stay' : 'this quarter'}?`} />
            </Field>
            <NoLongerPrinted label="The student's words box" text={report.student_voice || report.student_voice_vi} />
            <NoLongerPrinted label="The experiences list" text={(report.experiences || []).some((e) => (e || '').trim()) ? report.experiences : report.experiences_vi} />
            {bi && (
              <div className="mt-3">
                <ViPanel parts={[[report, 'homeroom_note']]} openAll={viAll}>
                  <ViBox label="Homeroom teacher comment" row={report} field="homeroom_note" onPatch={patchReport} rows={3} max={L.homeroom_note} min={optionalHomeroom ? 0 : MIN.homeroom_note} name={name} disabled={!homeroomOk} />
                </ViPanel>
              </div>
            )}
          </Card>
          </div>
        )}

        {editorGroups().map((grp) => (grp.sections.length > 0 || grp.teacherGroups?.length > 0) && (
          <div key={grp.key}>
            <h2 className="text-lg font-bold">{grp.title}</h2>
            <p className="mb-2 text-xs text-slate-500">{grp.hint}</p>
            <div className="space-y-4">
              {(grp.teacherGroups || []).map((g) => (
                <TeacherCard key={g.id} group={g} settings={settings} levels={levels} bi={bi} isHead={isHead} subjectOk={subjectOk} onPatch={patchSection}
                  yearGroup={report.year_group} name={name} viAll={viAll} limits={L} minimums={MIN} prompts={template?.prompts || []} narrow={narrow} past={past} schoolYear={report.school_year} />
              ))}
              {grp.sections.map((s) => (
                <SubjectCard key={s.id} tier={tierOf(settings, s, report.year_group)} section={s} editable={subjectOk(s.subject_key)} onPatch={(p) => patchSection(s.id, p)}
                  classList={classScores(bundle.cohort, Number(report.period_index), s.subject_key, s)} note={notes[s.subject_key]} onNote={(p) => patchNote(s.subject_key, p)} {...cardProps} />
              ))}
            </div>
          </div>
        ))}

        {(homeroomOk || showHomeroom) && (<>
          <Card title={`${ownPage ? skillsTitle : 'How I learn'}${optionalSkills ? ' (optional)' : ''}`} locked={!homeroomOk}
            subtitle={ownPage ? `${template?.earlyYears && !template?.skillGroupsEarly?.length ? 'The learner skills of the Early Years report' : "Seth's questions 2 and 3"}, rated by the homeroom teacher with the five levels for the whole stay. Optional: with no level given, ${skillsTitle} is left off the page. Click a level again to clear it.`
              : optionalSkills ? `Learner skills, printed as a level beside each skill. Optional on ${template?.name || 'these'} reports: with no level given, How I Learn is left off the page.` : 'Learner skills, printed as a level beside each skill.'}>
            <div className="space-y-4">
              {skillGroupsFor(settings, report).map((g) => (
                <div key={g.key}>
                  <div className="label">{g.name}</div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {g.items.map((it) => (
                      <div key={it.key} className="rounded-xl border border-slate-200 p-3">
                        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700"><Icon name={it.icon} size={15} className="text-pra-navy" /> {it.name}</div>
                        <LevelPicker size="sm" levels={levels} value={report.skills?.[it.key]} disabled={!homeroomOk} onChange={(v) => patchReport({ [skillField(it.key)]: v })} />
                        {lastSkills.get(it.key) && <p className="mt-1.5 text-xs text-slate-500">{periodName(lastSkills.get(it.key).report, report.school_year)}: <b className="font-semibold" style={{ color: lastSkills.get(it.key).level.color }}>{lastSkills.get(it.key).level.name}</b></p>}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Signatures" locked={!homeroomOk} subtitle="Names printed on the signature lines.">
            <div className="grid gap-3 sm:grid-cols-2">
              {(report.signatures || []).map((sg, i) => (
                scheduledHr && isHomeroomSignature(sg)
                  ? <Field key={i} label={sg.role} hint={fromSchedule}><div className="input flex items-center bg-slate-50 text-slate-700">{scheduledHr}</div></Field>
                  : <Field key={i} label={sg.role}><TextInput value={sg.name} disabled={!homeroomOk} onChange={(v) => patchReport({ signatures: report.signatures.map((x, j) => (j === i ? { ...x, name: v } : x)) })} /></Field>
              ))}
            </div>
          </Card>
        </>)}
      </div>

      {preview && (
        <div className="hidden xl:block">
          <div className="sticky top-[calc(var(--header-h,0px)+var(--bar-h)+13px)] max-h-[calc(100vh-var(--header-h,0px)-var(--bar-h)-23px)] overflow-auto rounded-xl border border-slate-300 bg-slate-200 p-3 shadow-inner" style={{ width: 'calc(210mm * 0.62 + 24px)' }}>
            {bi && (
              <div className="seg mb-2" role="group">
                <button type="button" aria-pressed={previewLang === 'en'} onClick={() => setPreviewLang('en')}>English</button>
                <button type="button" aria-pressed={previewLang === 'vi'} onClick={() => setPreviewLang('vi')}>Tiếng Việt</button>
              </div>
            )}
            <ReportPdfPreview bundle={pdfBundle} settings={settings} teachers={teachers} schedule={schedule} lang={shownLang} className="shadow"
              onCheck={(c) => setCheck((cur) => (JSON.stringify(cur) === JSON.stringify(c) ? cur : c))} />
          </div>
        </div>
      )}

      {pastShown && (
        <div>
          <aside aria-label="Previous reports" className="card fade-in sticky top-[calc(var(--header-h,0px)+var(--bar-h)+13px)] flex h-[calc(100vh-var(--header-h,0px)-var(--bar-h)-26px)] flex-col overflow-hidden">
            <PastPanel past={past} schoolYear={report.school_year} onClose={closePast} />
          </aside>
        </div>
      )}
      </div>
      {pastSheet && hasPast && !wide && <PastSheet past={past} schoolYear={report.school_year} name={name.full} onClose={closeSheet} />}
    </div>
  )
}

/**
 * One teacher's part of a Global Program report grouped by teacher (since 19 November 2026): a
 * level for each of their classes, then one comment and next steps for all of them, kept on the
 * group's lead section (teacherGroups in utils.js). Comments written earlier on the group's other
 * classes stay saved and are shown, as they no longer print.
 */
function TeacherCard({ group, settings, levels, bi, isHead, subjectOk, onPatch, yearGroup, name, viAll, limits, minimums, prompts = [], narrow, past, schoolYear }) {
  const lead = group.lead
  const editable = subjectOk(lead.subject_key)
  const sub = (s) => subjectByKey(settings, s.subject_key, yearGroup)
  const names = group.sections.map((s) => sub(s).name)
  const key = group.academic ? 'academic_comment' : 'specialist_comment'
  const max = limits[key]
  const min = minimums[key]
  const nextMax = limits.next_steps || 0
  const commentPrompts = prompts.filter((p) => !nextMax || p.part !== 'next')
  const nextPrompts = nextMax ? prompts.filter((p) => p.part === 'next') : []
  const earlier = group.sections.filter((s) => s.id !== lead.id && [s.comment, s.comment_vi, s.next_focus, s.next_focus_vi].some(filled))
  const who = group.teacher || 'No teacher linked'
  return (
    <div id={`sec-${lead.subject_key}`} className="scroll-mt-[calc(var(--header-h,0px)+var(--bar-h,57px)+12px)]">
      <Card className={`!p-4 ${editable ? '' : 'bg-slate-50/70'}`} locked={!editable}
        title={<span className="flex flex-wrap items-center gap-2"><Users size={18} className="text-pra-navy" /> {who}</span>}
        subtitle={`One comment and next steps for ${names.length > 1 ? `all ${names.length} classes` : 'the class'}: ${names.join(', ')}`}>
        <div className={`grid gap-4 ${narrow ? '' : 'lg:grid-cols-[auto_1fr]'}`}>
          <div className={narrow ? 'grid gap-3 sm:grid-cols-2' : 'space-y-3'}>
            {group.sections.map((s) => {
              const ok = subjectOk(s.subject_key)
              const lvl = levelInfo(settings, s.level)
              return (
                <div key={s.id} id={s.id === lead.id ? undefined : `sec-${s.subject_key}`}>
                  <div className="label flex items-center gap-1.5"><Icon name={sub(s).icon} size={14} className="text-pra-navy" /> {sub(s).name}</div>
                  {ok ? <LevelPicker levels={levels} value={s.level} onChange={(v) => onPatch(s.id, { level: v })} />
                    : lvl ? <span className="chip text-white" style={{ background: lvl.color }}>{lvl.code} · {lvl.name}</span> : <span className="chip bg-slate-100 text-slate-500">Not yet assessed</span>}
                  {ok && <div className="mt-1 text-xs text-slate-500">{lvl ? <>{lvl.name}{lvl.short && <span className="text-slate-400"> · {lvl.short.toLowerCase()}</span>}</> : 'Not yet assessed'}</div>}
                </div>
              )
            })}
          </div>
          <div className="space-y-3">
            {editable ? (<>
              {group.sections.map((s) => <PastLine key={s.id} entry={past.last.get(s.subject_key)} schoolYear={schoolYear} named={group.sections.length > 1} />)}
              {commentPrompts.length > 0 && <PromptList title={`One comment on ${name?.legal || 'the student'} in ${names.length > 1 ? 'these classes' : 'this class'}, answering these questions`} prompts={commentPrompts} />}
              <Field label="Comment" right={<Count text={lead.comment} max={max} min={min} />} hint={<Wording text={lead.comment} name={name} />}>
                <TextArea {...EN} rows={6} value={lead.comment} onChange={(v) => onPatch(lead.id, { comment: v })} placeholder={`${name?.legal || 'The student'} in ${names.join(', ')}: understanding, English, communication and taking part…`} />
              </Field>
              {nextMax > 0 && (<>
                {nextPrompts.length > 0 && <PromptList title="Next steps answer this question" prompts={nextPrompts} start={commentPrompts.length + 1} />}
                <Field label="Next steps" right={<Count text={lead.next_focus} max={nextMax} min={minimums.next_steps} />} hint={<Wording text={lead.next_focus} name={name} />}>
                  <TextArea {...EN} rows={2} value={lead.next_focus || ''} onChange={(v) => onPatch(lead.id, { next_focus: v })} placeholder={`${name?.legal || 'The student'}'s progress over the stay, strengths, and what to work on next…`} />
                </Field>
              </>)}
            </>) : (
              <div className="space-y-1 text-sm">
                {(lead.comment || '').trim() ? <p className="line-clamp-4 text-slate-600">{lead.comment}</p> : <p className="italic text-slate-400">No comment yet</p>}
                {(lead.next_focus || '').trim() && <p className="line-clamp-2 text-slate-600"><b className="font-semibold">Next steps: </b>{lead.next_focus}</p>}
              </div>
            )}
            {earlier.map((s) => <NoLongerPrinted key={s.id} label={`The ${sub(s).name} comment`} text={[s.comment, s.next_focus]} />)}
            {!group.teacher && (
              <p className="text-xs font-semibold text-amber-700">Nobody is linked to {names.join(', ')} for {yearGroup} on the {isHead ? <Link to="/teachers" className="text-pra-blue">Teachers page</Link> : 'Teachers page'}, so {names.length > 1 ? 'these classes share' : 'it has'} a comment of {names.length > 1 ? 'their' : 'its'} own, written by the head. Link a class to its teacher and it joins that teacher&apos;s comment.</p>
            )}
            {bi && editable && (
              <ViPanel openAll={viAll} parts={[[lead, 'comment'], ...(nextMax ? [[lead, 'next_focus']] : [])]}>
                <ViBox label="Comment" row={lead} field="comment" onPatch={(p) => onPatch(lead.id, p)} rows={4} max={max} min={min} name={name} />
                {nextMax > 0 && <ViBox label="Next steps" row={lead} field="next_focus" onPatch={(p) => onPatch(lead.id, p)} rows={2} max={nextMax} min={minimums.next_steps} name={name} />}
              </ViPanel>
            )}
          </div>
        </div>
      </Card>
    </div>
  )
}

/** Beside a score: a percentage over 100 is saved as typed, but it cannot be right. */
function OverHundred({ pct }) {
  const { t } = useT()
  return overHundred(pct) ? <p role="alert" className="flex max-w-[16rem] items-center gap-1 text-xs font-semibold text-amber-700"><AlertTriangle size={13} className="flex-none" /> {t('scoreOver100')}</p> : null
}

function SubjectCard({ tier, section: s, narrow, past, reviewScores, settings, levels, bi, teachers, isHead, editable, onPatch, classList, note, onNote, signName, yearGroup, isLastPeriod, lastLabel, name, viAll, limits, minimums, report, prompts = [] }) {
  const sub = subjectByKey(settings, s.subject_key, yearGroup)
  // The teacher comes from the Teachers page; a typed name is only used while nobody is linked.
  const linkedTeacher = teacherNameFor(teachers, s.subject_key, yearGroup)
  const teacher = sectionTeacher(teachers, s, yearGroup)
  const scored = reviewScores && tier === 'academic' && sub.scored !== false
  // What this area needs: an individual comment, a course description, or both (core areas).
  // A Global Program report has no course descriptions (writingFor with the report).
  const writing = writingFor(settings, s.subject_key, yearGroup, report)
  // Or neither: a description fixed in Report settings (Movement) prints instead, except on a Global Program report.
  const fixed = isProgramReport(settings, report) ? null : fixedDescription(sub)

  if (!editable) {
    const lvl = levelInfo(settings, s.level)
    return (
      <section id={`sec-${s.subject_key}`} className="card flex items-start gap-3 bg-slate-50/70 !px-4 !py-3">
        <Icon name={sub.icon} size={18} className="mt-0.5 flex-none text-slate-400" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-bold text-slate-700">{sub.name}</span>
            <WritingTags writing={writing} compact />
            {lvl ? <span className="chip text-white" style={{ background: lvl.color }}>{lvl.code} · {lvl.name}</span> : <span className="chip bg-slate-100 text-slate-500">Not yet assessed</span>}
            {scored && (isNA(s.score_raw) ? <span className="text-xs text-slate-500">N/A</span> : hasNum(s.score_pct) && <span className="text-xs text-slate-500">{s.score_pct}%</span>)}
            {teacher && <span className="text-xs text-slate-400">{teacher}</span>}
            <Lock size={12} className="ml-auto text-slate-300" />
          </div>
          {writing.description && ((note?.description || '').trim()
            ? <p className="mt-1 line-clamp-2 text-xs text-slate-600"><b className="font-semibold">Course description: </b>{note.description}</p>
            : <p className="mt-1 text-xs italic text-slate-400">No course description yet</p>)}
          {fixed && <p className="mt-1 line-clamp-2 text-xs text-slate-600"><b className="font-semibold">Course description (the same on every report): </b>{fixed.description}</p>}
          {writing.comment && ((s.comment || '').trim()
            ? <p className="mt-1 line-clamp-2 text-xs text-slate-600">{writing.description && <b className="font-semibold">Comment: </b>}{s.comment}</p>
            : <p className="mt-1 text-xs italic text-slate-400">No comment yet</p>)}
        </div>
      </section>
    )
  }

  const rawPatch = (raw, rawKey, pctKey) => {
    // The percentage follows the raw score. One worked out from the score as it was
    // ("40/50") is cleared when the score no longer reads as one, so it never stays beside
    // a corrected score; a percentage typed by hand is left alone.
    const patch = { [rawKey]: raw }
    const pct = pctFromRaw(raw)
    if (pct != null) patch[pctKey] = pct
    else if (isNA(raw) || !String(raw || '').trim() || (hasNum(s[pctKey]) && Number(s[pctKey]) === pctFromRaw(s[rawKey]))) patch[pctKey] = null
    onPatch(patch)
  }
  // A Global Program report: Seth's questions 1 to 3 for the comment, question 4 for the next steps box.
  const nextMax = limits.next_steps || 0
  const commentPrompts = prompts.filter((p) => !nextMax || p.part !== 'next')
  const nextPrompts = nextMax ? prompts.filter((p) => p.part === 'next') : []
  const commentMax = tier === 'academic' ? limits.academic_comment : limits.specialist_comment
  const commentMin = tier === 'academic' ? minimums.academic_comment : minimums.specialist_comment
  const topicsKey = tier === 'academic' ? 'academic_topics' : 'vocational_topics'
  const last = past.last.get(s.subject_key)

  return (
    <div id={`sec-${s.subject_key}`} className="scroll-mt-[calc(var(--header-h,0px)+var(--bar-h,57px)+12px)]">
      <Card className="!p-4" title={<span className="flex flex-wrap items-center gap-2"><Icon name={sub.icon} size={18} className="text-pra-navy" /> {sub.name} <WritingTags writing={writing} className="ml-1" /></span>}
        actions={!teacher && signName ? <button className="btn-ghost text-xs" onClick={() => onPatch({ teacher_name: signName })}>Sign as {signName}</button> : null}>
        <div className={`grid gap-4 ${narrow ? '' : 'lg:grid-cols-[auto_1fr]'}`}>
          <div className={narrow ? 'grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)]' : 'space-y-3'}>
            <div>
              <div className="label">Level this quarter</div>
              <LevelPicker levels={levels} value={s.level} onChange={(v) => onPatch({ level: v })} />
              <div className="mt-1 text-xs text-slate-500">
                {levelInfo(settings, s.level) ? <>{levelInfo(settings, s.level).name}{levelInfo(settings, s.level).short && <span className="text-slate-400"> · {levelInfo(settings, s.level).short.toLowerCase()}</span>}</> : 'Not yet assessed'}
                {s.level_prev != null && !last && <span className="ml-2 text-slate-400">(prev: {levelInfo(settings, s.level_prev)?.name || '—'})</span>}
              </div>
            </div>
            {scored && (
              <div className="space-y-2 rounded-lg bg-slate-50 p-2">
                <div className="label !mb-0">Progress review score</div>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Raw score"><TextInput value={s.score_raw} onChange={(v) => rawPatch(v, 'score_raw', 'score_pct')} placeholder="45/50" /></Field>
                  <Field label="%" hint="Auto from raw"><NumberInput value={s.score_pct} onChange={(v) => onPatch({ score_pct: v })} disabled={isNA(s.score_raw)} min={0} max={100} /></Field>
                </div>
                <OverHundred pct={s.score_pct} />
                <p className="max-w-[16rem] text-xs text-slate-500">
                  {classList.length
                    ? <>Class average <b className="font-semibold text-slate-700">{avg(classList)}%</b>, from {classList.length} score{classList.length === 1 ? '' : 's'} in {yearGroup} so far. It updates by itself as scores are entered.</>
                    : 'The class average appears here once scores are entered.'}
                </p>
                {isLastPeriod ? (
                  <div className="border-t border-slate-200 pt-2">
                    <div className="label !mb-1">Summative (end-of-year assessment)</div>
                    <div className="grid grid-cols-2 gap-2">
                      <Field label="Raw score"><TextInput value={s.summative_raw} onChange={(v) => rawPatch(v, 'summative_raw', 'summative_pct')} placeholder="88/100" /></Field>
                      <Field label="%" hint="Type N/A if not taken"><NumberInput value={s.summative_pct} onChange={(v) => onPatch({ summative_pct: v })} disabled={isNA(s.summative_raw)} min={0} max={100} /></Field>
                    </div>
                    <OverHundred pct={s.summative_pct} />
                  </div>
                ) : <p className="max-w-[16rem] text-[11px] text-slate-400">Type N/A if the student was not reviewed. The summative end-of-year assessment score is entered on the {lastLabel} report.</p>}
              </div>
            )}
          </div>

          <div className="space-y-3">
            {!writing.comment && <PastLine entry={last} schoolYear={report.school_year} />}
            {writing.description && (
              <div className="space-y-2 rounded-lg border border-dashed border-slate-300 p-3">
                <Field label="Course description" right={<Count text={note?.description} max={limits[topicsKey]} min={minimums[topicsKey]} />} hint={<Wording text={note?.description} />}>
                  <TextArea {...EN} rows={tier === 'academic' ? 2 : 3} value={note?.description || ''} onChange={(v) => onNote({ description: v, teacher_name: teacher || note?.teacher_name || '' })} placeholder={`What the ${yearGroup} group covered in ${sub.name} this quarter…`} />
                </Field>
                <p className="flex items-center gap-1 text-xs text-slate-500">
                  <Users size={13} /> Shared by every {yearGroup} report this quarter, so it only needs writing once.
                  {writing.comment ? " It prints above each student's comment." : ` It prints as the course description; there is no individual comment for ${sub.name}.`}
                </p>
              </div>
            )}
            {fixed && (
              <div className="space-y-1 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3">
                <div className="label !mb-0">Course description</div>
                <p className="text-sm text-slate-700">{fixed.description}</p>
                <p className="flex items-center gap-1 text-xs text-slate-500">
                  <Users size={13} /> The same on every {sub.name} report, every quarter, so there is nothing to write: just pick the level.
                  {isHead && <> The wording is in <Link to="/reports/settings" className="font-semibold text-pra-blue">Report settings</Link>.</>}
                </p>
              </div>
            )}
            {writing.comment && commentPrompts.length > 0 && (
              <PromptList title={nextMax ? 'The comment answers these questions' : 'One comment that answers these questions'} prompts={commentPrompts} />
            )}
            {writing.comment && (<>
              <PastLine entry={last} schoolYear={report.school_year} />
              <Field label={nextMax ? 'Comment' : 'Individual comment'} right={<Count text={s.comment} max={commentMax} min={commentMin} />} hint={<Wording text={s.comment} name={name} />}>
                <TextArea {...EN} rows={tier === 'academic' ? 6 : 5} value={s.comment} onChange={(v) => onPatch({ comment: v })} placeholder={prompts.length ? `${name?.legal || 'The student'}: understanding of the subject, English, communication and taking part…` : `${name?.legal ? `${name.legal}'s s` : 'S'}trengths, progress and evidence from this quarter…`} />
              </Field>
              {/* A Global Program subject's next steps (Seth's question 4), in the section's next_focus column; it prints in a green box under the comment. */}
              {nextMax ? (<>
                {nextPrompts.length > 0 && <PromptList title="Next steps answer this question" prompts={nextPrompts} start={commentPrompts.length + 1} />}
                <Field label="Next steps" right={<Count text={s.next_focus} max={nextMax} min={minimums.next_steps} />} hint={<Wording text={s.next_focus} name={name} />}>
                  <TextArea {...EN} rows={2} value={s.next_focus || ''} onChange={(v) => onPatch({ next_focus: v })} placeholder={`${name?.legal || 'The student'}'s progress over the stay, strengths, and what to work on next…`} />
                </Field>
              </>) : <NoLongerPrinted label="Next focus" text={s.next_focus || s.next_focus_vi} />}
            </>)}
            <div className="grid gap-3 sm:max-w-xs">
              {linkedTeacher ? (
                <Field label="Teacher" hint={<>Linked on the {isHead ? <Link to="/teachers" className="font-semibold text-pra-blue">Teachers page</Link> : 'Teachers page'}</>}>
                  <div className="input flex items-center bg-slate-50 text-slate-700">{linkedTeacher}</div>
                </Field>
              ) : (
                <Field label="Teacher" hint={`Nobody is linked to ${sub.name} for ${yearGroup} on the Teachers page yet`}>
                  <TextInput value={s.teacher_name} onChange={(v) => onPatch({ teacher_name: v })} placeholder="Mr. Alex" />
                </Field>
              )}
            </div>
            {bi && (
              <ViPanel openAll={viAll} parts={[
                ...(writing.description ? [[note, 'description']] : []),
                ...(writing.comment ? [[s, 'comment']] : []),
                ...(writing.comment && nextMax ? [[s, 'next_focus']] : []),
              ]}>
                {writing.description && (
                  <ViBox label={<span className="inline-flex items-center gap-1">Course description <Users size={12} className="text-slate-400" /></span>} row={note} field="description" onPatch={onNote} rows={2} max={limits[topicsKey]} min={minimums[topicsKey]} />
                )}
                {writing.comment && <ViBox label={nextMax ? 'Comment' : 'Individual comment'} row={s} field="comment" onPatch={onPatch} rows={4} max={commentMax} min={commentMin} name={name} />}
                {writing.comment && nextMax > 0 && <ViBox label="Next steps" row={s} field="next_focus" onPatch={onPatch} rows={2} max={nextMax} min={minimums.next_steps} name={name} />}
              </ViPanel>
            )}
          </div>
        </div>
      </Card>
    </div>
  )
}
