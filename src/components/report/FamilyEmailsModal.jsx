import { useEffect, useMemo, useState } from 'react'
import { useToast } from '../../lib/toast'
import { Mail, ExternalLink, AlertTriangle, Check, ChevronDown, ChevronRight } from 'lucide-react'
import { Modal, Checkbox, TextInput, Spinner } from '../ui'
import { useData } from '../../lib/DataContext'
import { useAuth } from '../../lib/AuthContext'
import { db, dbMode } from '../../lib/db'
import { fmtDate, isPublished } from '../../lib/report/utils'
import { reportFilename } from '../../lib/report/reportPdf'
import { familyPlan, familyEmail, draftFamily, pdfLangs, REPORT_CC } from '../../lib/report/familyEmails'
import { gmailConfigured, getToken, prepareGmail, draftLink, SENDER } from '../../lib/gmail'

const LANG = { en: 'English', vi: 'Tiếng Việt', bi: 'Both' }
const IN = { en: 'English', vi: 'Tiếng Việt', bi: 'English and Tiếng Việt' }

// Reports > Family emails (Super Admin): one Gmail draft per family in admin@'s Drafts, each
// child's report attached as chosen under Send in, Mr. Seth in copy. Nothing is sent.
export default function FamilyEmailsModal({ open, onClose, period, schoolYear }) {
  // While drafts are being made the window stays open: closed half way, the work went on unseen,
  // and opening it again to finish made some families a second draft.
  const [busy, setBusy] = useState(false)
  return (
    <Modal open={open} onClose={busy ? undefined : onClose} wide title={`${period} report emails to families`}
      subtitle="One Gmail draft per family in admin@’s Drafts, each child’s report attached in the language chosen under Send in. Nothing is sent: read each draft in Gmail and send it from there.">
      {open && <FamilyEmails period={period} schoolYear={schoolYear} onClose={onClose} busy={busy} setBusy={setBusy} />}
    </Modal>
  )
}

function FamilyEmails({ period, schoolYear, onClose, busy, setBusy }) {
  const toast = useToast()
  const { students, families, teachers, schedule, reportSettings: settings } = useData()
  const { me } = useAuth()
  const [reports, setReports] = useState([])
  const [sections, setSections] = useState([])
  const [notes, setNotes] = useState([])
  const [sends, setSends] = useState(null)
  const [failed, setFailed] = useState('')
  const [picked, setPicked] = useState(null) // family keys; null until the plan is first made
  const [cc, setCc] = useState(REPORT_CC)
  const [preview, setPreview] = useState('')
  const [progress, setProgress] = useState('')
  const [results, setResults] = useState(null)

  // The reports, their parts and Send in as they are now: the list behind this window may be hours old.
  // Returns the families' plan made from them.
  const reload = () => db.reports.list({ school_year: schoolYear, period_label: period }).then(async (now) => {
    const ids = now.map((r) => r.id)
    const [rows, parts, texts] = await Promise.all([db.reportSend.list(ids), ids.length ? db.sections.list({ report_id: ids }) : [], db.courseNotes.list({ school_year: schoolYear, period_label: period })])
    setReports(now); setSections(parts); setNotes(texts); setSends(rows)
    return familyPlan({ reports: now, students, families, sends: rows, settings, sections: parts, notes: texts, teachers })
  })
  // The first time, every family that is ready and has no draft yet is ticked.
  useEffect(() => {
    prepareGmail()
    reload().then((plan) => setPicked(new Set(plan.filter((p) => !p.problems.length && !p.drafted).map((p) => p.key)))).catch((e) => setFailed(e.message || String(e)))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- once, when the window opens

  const plans = useMemo(() => (sends ? familyPlan({ reports, students, families, sends, settings, sections, notes, teachers }) : []), [sends, reports, students, families, settings, sections, notes, teachers])
  // The draft columns come with supabase/updates-2026-10-23-report-drafts.sql (offline, rows hold any field).
  const draftsReady = dbMode === 'local' || !sends?.length || 'draft_id' in sends[0]

  if (failed) return <div className="text-sm text-red-600">The reports could not be read: {failed}</div>
  if (!sends || !picked) return <Spinner />

  const chosen = plans.filter((p) => picked.has(p.key) && !p.problems.length)
  const ready = plans.filter((p) => !p.problems.length)
  const unpublished = chosen.flatMap((p) => p.kids).filter((k) => !isPublished(k.report)).length
  const toggle = (key, on) => setPicked((s) => { const n = new Set(s); if (on) n.add(key); else n.delete(key); return n })

  const run = async (test) => {
    if (!gmailConfigured) { toast.error('Google is not connected on this copy of The Current (VITE_GOOGLE_CLIENT_ID is missing).'); return }
    const list = test ? chosen.slice(0, 1) : chosen
    if (!list.length) return
    if (!test && !confirm(`Make ${list.length} draft${list.length === 1 ? '' : 's'} in ${SENDER}’s Drafts${cc.trim() ? `, with ${cc.trim()} in copy` : ''}? Nothing is sent.`)) return
    setBusy(true); setResults(null)
    let plansNow
    try {
      await getToken()
      // Someone may have changed Send in or a report since this window opened: each family is made as it is now.
      plansNow = await reload()
    } catch (e) { toast.error(e.message); setBusy(false); return }
    const out = []
    const notDone = new Set(list.map((p) => p.key))
    for (const [i, was] of list.entries()) {
      const plan = plansNow.find((p) => p.key === was.key)
      if (!plan) { notDone.delete(was.key); continue } // its reports have been deleted
      const at = `${i + 1} of ${list.length}: ${plan.name}`
      setProgress(at)
      try {
        const d = await draftFamily(plan, {
          settings, teachers, schedule, period, year: schoolYear, cc: cc.trim(), testTo: test ? me?.email || '' : '',
          onStep: (s) => setProgress(`${at}, ${s}`),
        })
        let note = ''
        if (!test) {
          try { await db.reportSend.noteDraft(plan.kids.map((k) => k.send.id), { id: d.id, messageId: d.messageId, by: me?.email }) }
          catch { note = 'The draft is in Gmail, but The Current could not note it (run supabase/updates-2026-10-23-report-drafts.sql).' }
        }
        out.push({ name: plan.name, ok: true, link: d.link, replaced: d.replaced, files: d.files, note })
        notDone.delete(plan.key)
      } catch (e) {
        const stop = /sign-in|Google|Gmail: 40[13]/.test(e.message || '') // no point trying the rest without access
        const left = list.length - i - 1
        out.push({ name: plan.name, ok: false, error: `${e.message || String(e)}${stop && left ? ` The ${left} famil${left === 1 ? 'y' : 'ies'} after this one ${left === 1 ? 'was' : 'were'} not tried.` : ''}` })
        if (stop) { setResults([...out]); break }
      }
      setResults([...out])
    }
    setProgress(''); setBusy(false)
    // The families still without their draft stay ticked, to try again.
    if (!test) { setPicked(notDone); reload().catch((e) => setFailed(e.message || String(e))) }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-72"><span className="label">Copy (Cc)</span><TextInput value={cc} onChange={setCc} /></div>
        <div className="pb-2 text-sm text-slate-600">
          {plans.length} famil{plans.length === 1 ? 'y' : 'ies'} · {ready.length} ready · {plans.length - ready.length} need something first · {plans.filter((p) => p.drafted).length} drafted already
        </div>
      </div>
      {!draftsReady && (
        <div className="flex gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800"><AlertTriangle size={16} className="mt-0.5 flex-none" />
          Run supabase/updates-2026-10-23-report-drafts.sql in Supabase first, so The Current remembers which families have a draft. A test draft works without it.</div>
      )}

      <div className="max-h-[52vh] overflow-auto rounded-xl border border-slate-200">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <tr><th className="w-8 py-2 pl-3" /><th className="py-2 pr-3">Family</th><th className="py-2 pr-3">Children and Send in</th><th className="py-2 pr-3">To</th><th className="py-2 pr-3">Email in</th><th className="py-2 pr-3">Status</th></tr>
          </thead>
          <tbody>
            {plans.map((p) => {
              const open = preview === p.key
              const mail = !p.problems.length ? familyEmail(p, period, schoolYear, settings) : null
              return [
                <tr key={p.key} className="border-t border-slate-100 align-top">
                  <td className="py-2 pl-3"><Checkbox checked={picked.has(p.key)} disabled={busy || !!p.problems.length} onChange={(on) => toggle(p.key, on)} /></td>
                  <td className="py-2 pr-3">
                    <button type="button" className="flex items-start gap-1 text-left font-semibold text-slate-800 hover:text-pra-blue disabled:text-slate-800" disabled={!mail} onClick={() => setPreview(open ? '' : p.key)} title={mail ? 'Show the email' : undefined}>
                      {mail ? (open ? <ChevronDown size={14} className="mt-0.5 flex-none" /> : <ChevronRight size={14} className="mt-0.5 flex-none" />) : <span className="w-3.5" />}{p.name}
                    </button>
                  </td>
                  <td className="py-2 pr-3">
                    {p.kids.map((k) => (
                      <div key={k.report.id} className="whitespace-nowrap">{k.name} <span className="text-xs text-slate-400">{k.report.year_group}</span>{' '}
                        {k.send?.lang ? <span className="chip bg-sky-50 text-sky-800">{LANG[k.send.lang]}</span> : <span className="chip bg-amber-100 text-amber-800">not chosen</span>}
                      </div>
                    ))}
                  </td>
                  <td className="max-w-[16rem] break-words py-2 pr-3 text-xs text-slate-600">{p.to.length ? p.to.join(', ') : <span className="text-red-600">none</span>}</td>
                  <td className="whitespace-nowrap py-2 pr-3 text-xs">{p.lang ? IN[p.lang] : '—'}</td>
                  <td className="py-2 pr-3 text-xs">
                    {p.problems.length ? <span className="text-amber-700">{p.problems.join(' ')}</span>
                      : p.drafted && !p.drafted.partial ? (
                        <span className={p.stale ? 'text-amber-700' : 'text-green-700'}>
                          Drafted {fmtDate(p.drafted.at, { day: 'numeric', month: 'short' })}{p.drafted.by ? ` (${p.drafted.by.split('@')[0]})` : ''}
                          {p.drafted.messageId && <> · <a className="font-semibold underline" href={draftLink(p.drafted.messageId)} target="_blank" rel="noreferrer">open</a></>}
                          {p.stale && '. The report, its status or Send in changed since: make it again.'}
                        </span>
                      ) : p.drafted?.partial ? <span className="text-amber-700">Only some of the children are in a draft: make it again.</span>
                        : <span className="text-slate-500">Ready</span>}
                  </td>
                </tr>,
                open && mail && (
                  <tr key={`${p.key}-mail`} className="bg-slate-50/70">
                    <td />
                    <td colSpan={5} className="py-3 pr-4">
                      <div className="text-xs font-semibold text-slate-500">Subject</div>
                      <div className="mb-2 text-sm font-semibold text-slate-800">{mail.subject}</div>
                      <div className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-700">{mail.text}</div>
                      <div className="mt-2 text-xs text-slate-500">Attached: {p.kids.flatMap((k) => pdfLangs(k.send.lang).map((l) => reportFilename({ report: k.report, student: k.student }, l))).join(' · ')}</div>
                    </td>
                  </tr>
                ),
              ]
            })}
          </tbody>
        </table>
      </div>

      {unpublished > 0 && !busy && <div className="text-xs text-amber-700">{unpublished} of the reports in the ticked families {unpublished === 1 ? 'is' : 'are'} not published yet.</div>}
      {progress && <div className="flex items-center gap-2 text-sm text-slate-600"><span className="h-3.5 w-3.5 flex-none animate-spin rounded-full border-2 border-slate-200 border-t-pra-blue" /> Making draft {progress}…</div>}
      {results && (
        <div className="space-y-1 rounded-lg bg-slate-50 p-3 text-sm">
          {results.map((r, i) => (
            <div key={i} className={r.ok ? 'text-slate-700' : 'text-red-600'}>
              {r.ok ? <Check size={14} className="mr-1 inline text-green-600" /> : <AlertTriangle size={14} className="mr-1 inline" />}
              <b>{r.name}</b>: {r.ok ? <>{r.replaced ? 'draft replaced' : 'draft saved'} ({r.files.length} PDF{r.files.length === 1 ? '' : 's'}) · <a className="font-semibold text-pra-blue underline" href={r.link} target="_blank" rel="noreferrer">open <ExternalLink size={12} className="inline" /></a>{r.note && <span className="text-amber-700"> {r.note}</span>}</> : r.error}
            </div>
          ))}
          <a className="inline-block pt-1 text-xs font-semibold text-pra-blue underline" href={draftLink()} target="_blank" rel="noreferrer">All drafts in Gmail</a>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
        <span className="mr-auto text-xs text-slate-500">The first time, Google asks you to sign in as {SENDER}.</span>
        <button className="btn-secondary" onClick={onClose} disabled={busy}>Close</button>
        <button className="btn-secondary" disabled={busy || !chosen.length || !me?.email} onClick={() => run(true)} title={`The first ticked family’s email, to ${me?.email || 'you'} only, with no copy`}>
          <Mail size={16} /> Test draft to me
        </button>
        <button className="btn-primary" disabled={busy || !chosen.length || !draftsReady} onClick={() => run(false)}>
          <Mail size={16} /> {busy ? 'Working…' : `Make ${chosen.length} draft${chosen.length === 1 ? '' : 's'}`}
        </button>
      </div>
    </div>
  )
}
