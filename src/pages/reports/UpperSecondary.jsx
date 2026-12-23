import { useEffect, useMemo, useRef, useState } from 'react'
import { FileText, Upload, ExternalLink, Trash2, Loader2, RefreshCw } from 'lucide-react'
import { useData } from '../../lib/DataContext'
import { useAuth } from '../../lib/AuthContext'
import { db } from '../../lib/db'
import { currentPeriod, fmtDate } from '../../lib/report/utils'
import { photoSrc } from '../../lib/report/photo'
import { isEnrolled } from '../../lib/studentRecords'
import { uploadTranscript, openTranscript, removeTranscript, transcriptError, studentForFile, SETUP_HINT } from '../../lib/transcripts'
import { Empty, Spinner, SaveState } from '../../components/ui'
import ReportsTabs from '../../components/report/ReportsTabs'

// Reports > Upper Secondary. These students follow their own online courses, so The
// Current makes no progress report for them. Each quarter their family gets three
// things instead, kept here per student: the homeroom comment (Mr. David), the
// academic comment (Mr. Bowen) and the student's Acellus transcript (a PDF).
// The students are the enrolled students whose level is Upper Secondary (or Year 9,
// which counts as Upper Secondary in 2026-2027: see src/lib/fees.js), plus anyone who
// already has a row for the quarter.
const US_LEVELS = ['Upper Secondary', 'Year 9']
const HOMEROOM_BY = 'Mr. David'
const ACADEMIC_BY = 'Mr. Bowen'
const kb = (n) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`)

export default function UpperSecondary() {
  const { reportSettings, loading } = useData()
  if (loading || !reportSettings) return <Spinner />
  return <UpperSecondaryList settings={reportSettings} />
}

function UpperSecondaryList({ settings }) {
  const { students } = useData()
  const { isHead, isOffice, canHomeroom } = useAuth()
  const year = settings.schoolYear
  const periods = settings.periods || []
  const [rows, setRows] = useState(null) // every row of the school year
  const [failed, setFailed] = useState('')
  const [period, setPeriod] = useState('')
  const [edits, setEdits] = useState({}) // student id -> { homeroom_comment?, academic_comment? } not saved yet
  const [saving, setSaving] = useState({}) // student id -> 'saving' | 'saved' | 'error'
  const [filing, setFiling] = useState('') // student id whose PDF is uploading; 'many' for the bulk upload
  const [note, setNote] = useState(null) // { tone, text } after the bulk upload
  const many = useRef(null)
  const typed = useRef(null) // what is on screen now, for saving it when the page is left

  const canHome = canHomeroom('Upper Secondary')
  const canAcad = isHead
  const canFile = isHead || isOffice || canHome

  useEffect(() => {
    let alive = true
    db.upperSecondary.list({ school_year: year }).then((rs) => {
      if (!alive) return
      setRows(rs)
      // Open on the quarter now, or on the latest one that has anything in it when this one is still empty.
      const now = currentPeriod(settings)?.label || periods[0]?.label || ''
      const filled = [...periods].reverse().find((p) => rs.some((r) => r.period_label === p.label))?.label
      setPeriod((cur) => cur || (rs.some((r) => r.period_label === now) || !filled ? now : filled))
    }).catch((e) => { if (alive) { setFailed(transcriptError(e)); setRows([]); setPeriod((cur) => cur || currentPeriod(settings)?.label || '') } })
    return () => { alive = false }
  }, [year]) // eslint-disable-line react-hooks/exhaustive-deps

  // Unsaved comments: ask before the tab is closed, and before a link inside The Current is
  // followed (the sidebar, the Reports tabs). The app's router cannot hold a page change, so the
  // click is caught on its way down, before the link itself sees it.
  const dirty = Object.values(edits).some((e) => Object.keys(e).length)
  useEffect(() => {
    if (!dirty) return
    const warn = (e) => { e.preventDefault(); e.returnValue = '' }
    const leaving = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = e.target.closest?.('a[href]')
      if (!a || a.target === '_blank' || !a.getAttribute('href').startsWith('#/') || a.getAttribute('href') === window.location.hash) return
      if (confirm('Some comments are not saved. Leave this page and lose them?')) { typed.current = null; return }
      e.preventDefault()
      e.stopPropagation()
    }
    window.addEventListener('beforeunload', warn)
    document.addEventListener('click', leaving, true)
    return () => { window.removeEventListener('beforeunload', warn); document.removeEventListener('click', leaving, true) }
  }, [dirty])

  const rowOf = useMemo(() => new Map((rows || []).filter((r) => r.period_label === period).map((r) => [r.student_id, r])), [rows, period])
  const list = useMemo(() => students
    .filter((s) => (isEnrolled(s) && US_LEVELS.includes(s.level)) || rowOf.has(s.id))
    .sort((a, b) => (a.full_name || '').localeCompare(b.full_name || '')), [students, rowOf])

  // The browser's own Back button cannot be held, and used to lose the comments without a word:
  // they are saved instead, unless someone has just chosen to lose them (`typed` is then empty).
  useEffect(() => { typed.current = { edits, rowOf, period } })
  useEffect(() => () => {
    for (const [id, fields] of Object.entries(typed.current?.edits || {})) {
      if (!Object.keys(fields).length) continue
      const row = typed.current.rowOf.get(id) || { student_id: id, school_year: year, period_label: typed.current.period }
      db.upperSecondary.save(row, fields).catch((e) => alert(`An Upper Secondary comment could not be saved: ${transcriptError(e)}`))
    }
  }, [year])

  const valueOf = (s, key) => (key in (edits[s.id] || {}) ? edits[s.id][key] : rowOf.get(s.id)?.[key] || '')
  const edit = (s, key, text) => setEdits((m) => {
    const mine = { ...(m[s.id] || {}) }
    if (text === (rowOf.get(s.id)?.[key] || '')) delete mine[key]; else mine[key] = text
    return { ...m, [s.id]: mine }
  })
  const keep = (saved) => setRows((rs) => [...rs.filter((r) => r.id !== saved.id), saved])
  const blank = (s) => ({ student_id: s.id, school_year: year, period_label: period })

  const save = async (s) => {
    const fields = edits[s.id] || {}
    if (!Object.keys(fields).length) return
    setSaving((m) => ({ ...m, [s.id]: 'saving' }))
    try {
      keep(await db.upperSecondary.save(rowOf.get(s.id) || blank(s), fields))
      // Only what was saved is cleared: another quarter may have been opened, and typed in, meanwhile.
      setEdits((m) => ({ ...m, [s.id]: Object.fromEntries(Object.entries(m[s.id] || {}).filter(([k, v]) => fields[k] !== v)) }))
      setSaving((m) => ({ ...m, [s.id]: 'saved' }))
    } catch (e) {
      setSaving((m) => ({ ...m, [s.id]: 'error' }))
      alert(transcriptError(e))
    }
  }

  // A new PDF goes in first; the old one is deleted only once the row points at the new one.
  const putFile = async (s, file) => {
    const row = rowOf.get(s.id)
    const entry = await uploadTranscript(row || blank(s), file)
    const saved = await db.upperSecondary.save(row || blank(s), { transcript: entry }).catch(async (e) => { await removeTranscript(entry).catch(() => {}); throw e })
    keep(saved)
    if (row?.transcript) await removeTranscript(row.transcript).catch(() => {})
  }
  const addFile = async (s, file) => {
    if (!file) return
    if (rowOf.get(s.id)?.transcript && !confirm(`Replace ${s.full_name}'s transcript with "${file.name}"?`)) return
    setFiling(s.id)
    try { await putFile(s, file) } catch (e) { alert(transcriptError(e)) } finally { setFiling('') }
  }
  const dropFile = async (s) => {
    const row = rowOf.get(s.id)
    if (!row?.transcript || !confirm(`Take "${row.transcript.name}" off ${s.full_name}'s ${period}?`)) return
    setFiling(s.id)
    try { keep(await db.upperSecondary.save(row, { transcript: null })); await removeTranscript(row.transcript).catch(() => {}) }
    catch (e) { alert(transcriptError(e)) } finally { setFiling('') }
  }
  // Several PDFs at once: each goes to the student whose name is in its file name.
  const addMany = async (files) => {
    const pairs = files.map((f) => ({ f, s: studentForFile(f.name, list) }))
    const matched = pairs.filter((p) => p.s)
    const unmatched = pairs.filter((p) => !p.s).map((p) => p.f.name)
    const twice = matched.filter((p, i) => matched.findIndex((q) => q.s.id === p.s.id) !== i)
    if (twice.length) { setNote({ tone: 'red', text: `Two files are for ${twice[0].s.full_name}. Add them one at a time on the student's card.` }); return }
    const replacing = matched.filter((p) => rowOf.get(p.s.id)?.transcript)
    if (replacing.length && !confirm(`${replacing.map((p) => p.s.full_name).join(', ')} already ${replacing.length === 1 ? 'has a transcript' : 'have transcripts'} for ${period}. Replace ${replacing.length === 1 ? 'it' : 'them'}?`)) return
    setFiling('many')
    const failedOnes = []
    for (const p of matched) {
      try { await putFile(p.s, p.f) } catch (e) { failedOnes.push(`${p.f.name}: ${transcriptError(e)}`) }
    }
    setFiling('')
    const done = matched.length - failedOnes.length
    setNote({
      tone: unmatched.length || failedOnes.length ? 'amber' : 'green',
      text: [
        `${done} transcript${done === 1 ? '' : 's'} added${done ? `: ${matched.filter((p) => !failedOnes.some((x) => x.startsWith(p.f.name))).map((p) => p.s.full_name).join(', ')}` : ''}.`,
        unmatched.length && `No student's name in ${unmatched.map((n) => `"${n}"`).join(', ')}: add ${unmatched.length === 1 ? 'it' : 'each'} on the student's card.`,
        failedOnes.length && `Not added: ${failedOnes.join('; ')}`,
      ].filter(Boolean).join(' '),
    })
  }

  const switchPeriod = (label) => {
    if (label === period) return
    if (dirty && !confirm('Some comments are not saved. Switch quarter and lose them?')) return
    setEdits({}); setSaving({}); setNote(null); setPeriod(label)
  }

  const here = list.map((s) => rowOf.get(s.id)).filter(Boolean)
  const count = (key) => here.filter((r) => (key === 'transcript' ? r.transcript : r[key]?.trim())).length
  const tile = (label, n) => (
    <div className="card px-4 py-3">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`mt-0.5 text-2xl font-black tabular-nums ${list.length && n === list.length ? 'text-green-700' : 'text-slate-800'}`}>{n}<span className="text-base font-bold text-slate-400"> / {list.length}</span></div>
    </div>
  )
  const tones = { green: 'border-green-200 bg-green-50 text-green-800', amber: 'border-amber-200 bg-amber-50 text-amber-900', red: 'border-red-200 bg-red-50 text-red-700' }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-pra-blue">{year}</div>
          <h1 className="text-2xl font-black tracking-tight text-slate-800">Upper Secondary</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">These students follow their own online courses and get no progress report. Each quarter their family gets the homeroom comment from {HOMEROOM_BY}, the academic comment from {ACADEMIC_BY} and the student's Acellus transcript.</p>
        </div>
        <ReportsTabs />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="seg" role="group" aria-label="Period">
          {periods.map((p) => <button key={p.label} type="button" aria-pressed={p.label === period} onClick={() => switchPeriod(p.label)}>{p.label}</button>)}
        </div>
        {canFile && !failed && (
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-xs text-slate-500 sm:inline">PDFs named with the student's name go to the right card.</span>
            <button type="button" className="btn-secondary" disabled={!!filing || !list.length} onClick={() => many.current?.click()}>
              {filing === 'many' ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />} Upload transcripts
            </button>
            <input ref={many} type="file" accept="application/pdf,.pdf" multiple hidden onChange={(e) => { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) addMany(fs) }} />
          </div>
        )}
      </div>

      {failed && <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{failed.startsWith(SETUP_HINT) ? SETUP_HINT : `The Upper Secondary page could not be loaded: ${failed}`}</div>}
      {note && <div className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${tones[note.tone]}`}><span>{note.text}</span><button type="button" className="text-xs font-semibold underline" onClick={() => setNote(null)}>Close</button></div>}

      {!rows ? <Spinner /> : !list.length ? (
        <Empty text="No Upper Secondary students. Enrolled students whose level is Upper Secondary or Year 9 appear here." />
      ) : (<>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="card px-4 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Students</div>
            <div className="mt-0.5 text-2xl font-black tabular-nums text-slate-800">{list.length}</div>
          </div>
          {tile('Homeroom comments', count('homeroom_comment'))}
          {tile('Academic comments', count('academic_comment'))}
          {tile('Transcripts', count('transcript'))}
        </div>

        <div className="space-y-4">
          {list.map((s) => {
            const row = rowOf.get(s.id)
            const photo = photoSrc(s.photo)
            const changed = Object.keys(edits[s.id] || {}).length > 0
            const state = changed ? (saving[s.id] === 'error' ? 'error' : saving[s.id] === 'saving' ? 'saving' : null) : saving[s.id] === 'saved' ? 'saved' : null
            const part = (key, label, by, can) => {
              const text = valueOf(s, key)
              return (
                <label className="block">
                  <span className="mb-1 flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-700">{label} <span className="font-semibold text-slate-400">· {by}</span></span>
                    <span className="text-xs tabular-nums text-slate-400">{text.trim().length} characters</span>
                  </span>
                  <textarea className="input min-h-[9rem] disabled:bg-slate-50 disabled:text-slate-600" rows={7} value={text} disabled={!can || saving[s.id] === 'saving'}
                    placeholder={can ? `${label} for ${period}` : 'Not written yet'} onChange={(e) => edit(s, key, e.target.value)} />
                </label>
              )
            }
            return (
              <section key={s.id} className="card p-5"
                onDragOver={(e) => { if (canFile && e.dataTransfer.types.includes('Files')) e.preventDefault() }}
                onDrop={(e) => { if (!canFile) return; e.preventDefault(); addFile(s, e.dataTransfer.files[0]) }}>
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  {photo ? <img src={photo} alt="" className="h-10 w-10 flex-none rounded-full object-cover" /> : <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-500">{(s.nickname || s.full_name || '?')[0]}</span>}
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-base font-bold text-slate-800">{s.full_name}</h2>
                    <div className="truncate text-xs text-slate-400">{[s.nickname && `“${s.nickname}”`, s.level, row?.updated_at && `last saved ${fmtDate(row.updated_at)}${row.updated_by ? ` by ${row.updated_by.split('@')[0]}` : ''}`].filter(Boolean).join(' · ')}</div>
                  </div>
                  <SaveState state={state} />
                  {(canHome || canAcad) && <button type="button" className="btn-primary !py-1.5 text-sm" disabled={!changed || saving[s.id] === 'saving'} onClick={() => save(s)}>Save</button>}
                </div>
                <div className="grid gap-4 lg:grid-cols-2">
                  {part('homeroom_comment', 'Homeroom comment', HOMEROOM_BY, canHome)}
                  {part('academic_comment', 'Academic comment', ACADEMIC_BY, canAcad)}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-slate-300 px-4 py-3">
                  <FileText size={18} className={row?.transcript ? 'text-pra-blue' : 'text-slate-300'} />
                  <span className="text-sm font-bold text-slate-700">Acellus transcript</span>
                  {row?.transcript ? (
                    <>
                      <button type="button" className="inline-flex min-w-0 items-center gap-1 truncate text-sm font-semibold text-pra-blue hover:underline" title="Open the PDF"
                        onClick={() => openTranscript(row.transcript).catch((e) => alert(transcriptError(e)))}>{row.transcript.name} <ExternalLink size={13} className="flex-none" /></button>
                      <span className="text-xs text-slate-400">{kb(row.transcript.size || 0)} · added {fmtDate(row.transcript.added_at)}</span>
                    </>
                  ) : <span className="text-sm text-slate-400">{canFile ? 'Not added yet. Drop the PDF on this card, or choose it.' : 'Not added yet.'}</span>}
                  {canFile && (
                    <span className="ml-auto flex items-center gap-1.5">
                      {filing === s.id && <Loader2 size={16} className="animate-spin text-slate-400" />}
                      <label className={`btn-secondary !py-1 text-xs ${filing ? 'pointer-events-none opacity-50' : 'cursor-pointer'}`}>
                        {row?.transcript ? <><RefreshCw size={14} /> Replace</> : <><Upload size={14} /> Choose PDF</>}
                        <input type="file" accept="application/pdf,.pdf" hidden onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; addFile(s, f) }} />
                      </label>
                      {row?.transcript && <button type="button" className="btn-ghost !py-1 text-xs text-red-600" disabled={!!filing} onClick={() => dropFile(s)} title="Take the PDF off"><Trash2 size={14} /></button>}
                    </span>
                  )}
                </div>
              </section>
            )
          })}
        </div>
      </>)}
    </div>
  )
}
