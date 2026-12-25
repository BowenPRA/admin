import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { PlusCircle, Download, Trash2, FilePen, Printer } from 'lucide-react'
import { useToast } from '../lib/toast'
import { gmailConfigured, draftLink, getToken, prepareGmail } from '../lib/gmail'
import { draftInvoice, logDraft, lastDraft, invoiceRecipients } from '../lib/invoiceDraft'
import { db } from '../lib/db'
import { useT } from '../lib/i18n'
import { useData } from '../lib/DataContext'
import { fmt, todayISO } from '../lib/money'
import { dayText } from '../lib/studentDates'
import { INVOICE_STATUSES, owed, periodText, statusFields } from '../lib/invoiceStatus'
import { Card, StatusSelect, Empty, Spinner, SearchInput, StatusChip } from '../components/ui'
import { searchText } from '../lib/leads'
import useOnReturn from '../components/leads/useOnReturn'
import { exportWorkbook } from '../lib/exportExcel'
import { useListAddress } from '../lib/listAddress'

const FILTERS = ['all', ...INVOICE_STATUSES, 'overdue']
const inFilter = (i, status, today) => status === 'all' || (status === 'overdue' ? owed(i, today).late : i.status === status)

export default function Invoices() {
  const { t, lang } = useT()
  const navigate = useNavigate()
  const { students, families, fees, calendar } = useData()
  const toast = useToast()
  const [rendering, setRendering] = useState(null) // { progress } while making drafts
  const [invoices, setInvoices] = useState(null)
  const [params] = useSearchParams()
  const [q, setQ] = useState(() => params.get('q') || '')
  const [status, setStatus] = useState(() => (FILTERS.includes(params.get('status')) ? params.get('status') : 'all')) // Home opens the overdue ones
  const listState = useListAddress({ q: q.trim(), status: status === 'all' ? '' : status })
  const [selected, setSelected] = useState(() => new Set())
  const [busy, setBusy] = useState(false)
  const [unread, setUnread] = useState(false) // the list could not be read
  useOnReturn(() => db.invoices.list().then((list) => { setInvoices(list); setUnread(false) }).catch(() => {}))

  // A list that could not be read says so: on its own it would look like there are no invoices.
  useEffect(() => { db.invoices.list().then(setInvoices).catch((e) => { setInvoices([]); setUnread(true); toast.error(e.message || String(e)) }); prepareGmail() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const removeOne = async (i) => {
    if (!confirm(`${i.number} · ${i.student_names}\n\n${t('confirmDeleteInvoice')}`)) return
    setBusy(true)
    try { await db.invoices.remove(i.id); setInvoices((xs) => xs.filter((x) => x.id !== i.id)); setSelected((s) => { const n = new Set(s); n.delete(i.id); return n }) }
    catch (e) { toast.error(e.message || String(e)) } finally { setBusy(false) }
  }
  // Only the rows on screen: a tick left on a row the filter now hides is not acted on.
  const removeSelected = async () => {
    const ids = picked.map((r) => r.id)
    if (!ids.length || !confirm(`${ids.length} × ${t('invoices').toLowerCase()}\n\n${t('confirmDeleteInvoice')}`)) return
    setBusy(true)
    const gone = new Set()
    try { for (const id of ids) { await db.invoices.remove(id); gone.add(id) } }
    catch (e) { toast.error(e.message || String(e)) }
    finally {
      setInvoices((xs) => xs.filter((x) => !gone.has(x.id)))
      setSelected((s) => new Set([...s].filter((id) => !gone.has(id))))
      setBusy(false)
    }
  }
  const toggle = (id) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })

  // The status is saved the moment it is picked; only the status fields are written.
  const [savingStatus, setSavingStatus] = useState(() => new Set())
  const writeStatus = async (inv, status) => {
    // As it is now, not as it was when this list was read: a colleague may have recorded a payment since.
    const now = await freshOf(inv)
    if (now.status !== inv.status) throw new Error(t('ibStatusMoved', { number: now.number, status: t(now.status) }))
    show(await db.invoices.patch(inv.id, statusFields(now, status, invoiceRecipients(now, families, students))))
  }
  const show = (row) => setInvoices((xs) => xs.map((x) => (x.id === row.id ? row : x)))
  const freshOf = async (inv) => {
    const now = await db.invoices.get(inv.id)
    if (!now) throw new Error(t('invoiceMissing'))
    show(now)
    return now
  }
  const changeStatus = async (inv, status) => {
    if (status === inv.status || (status === 'void' && !confirm(`${inv.number} · ${inv.student_names}\n\n${t('confirmVoid')}`))) return
    setSavingStatus((s) => new Set(s).add(inv.id))
    try { await writeStatus(inv, status) }
    catch (e) { toast.error(e.message || String(e)) }
    finally { setSavingStatus((s) => { const n = new Set(s); n.delete(inv.id); return n }) }
  }
  const changeSelected = async (status) => {
    const list = picked.filter((r) => r.status !== status)
    if (!list.length || (status === 'void' && !confirm(t('confirmVoidMany', { n: list.length })))) return
    setBusy(true)
    let done = 0
    try { for (const inv of list) { await writeStatus(inv, status); done++ } }
    catch (e) { toast.error(e.message || String(e)) }
    finally { setBusy(false) }
    if (done) toast(t('statusChanged', { n: done, status: t(status) }))
  }

  const rows = useMemo(() => {
    if (!invoices) return []
    const needle = searchText(q).trim()
    const fullName = new Map(students.map((s) => [s.id, s.full_name]))
    return invoices
      .filter((i) => inFilter(i, status, todayISO()))
      .filter((i) => !needle || searchText([i.number, i.student_names, ...(i.student_ids || []).map((id) => fullName.get(id)), i.family_name, i.period_label, periodText(i, lang)].filter(Boolean).join(' ')).includes(needle))
      .sort((a, b) => (b.number || '').localeCompare(a.number || ''))
  }, [invoices, q, status, students, lang])
  const picked = rows.filter((r) => selected.has(r.id))

  // Selected invoices → one Gmail draft each, PDF attached.
  const draftSelected = async () => {
    const list = picked.filter((r) => r.status !== 'void')
    if (!list.length) return
    if (!gmailConfigured) { toast.info(t('gmailNotConfigured')); return }
    let made = 0
    const failed = []
    setBusy(true)
    try {
      await getToken()
      for (const row of list) {
        setRendering({ progress: `${made + failed.length + 1}/${list.length}` })
        try {
          const inv = await freshOf(row)
          if (inv.status === 'void') throw new Error(t('void'))
          const d = await draftInvoice({ inv, fees, to: invoiceRecipients(inv, families, students) })
          made++ // it is in Gmail now, whether or not the note of it can be saved
          await logDraft(inv, d).then(show, (e) => toast.error(`${inv.number}: ${e.message}`))
        } catch (e) {
          failed.push(`${row.number}: ${e.message}`)
          if (/sign-in|Google|401|403/.test(e.message)) break // no point trying the rest without access
        }
      }
    } catch (e) { failed.push(e.message) } finally { setRendering(null); setBusy(false) }
    if (made) toast(<span>{t('draftsMade', { n: made })} · <a className="font-semibold text-pra-blue underline" href={draftLink()} target="_blank" rel="noreferrer">{t('openInGmail')}</a></span>)
    if (failed.length) toast.error(failed.join('\n'))
  }

  const doExport = async () => {
    try { await exportWorkbook({ invoices: invoices || [], payments: await db.payments.list(), students, families, calendar }) }
    catch (e) { toast.error(e.message || String(e)) }
  }

  if (!invoices) return <Spinner />

  // What the rows on screen add up to. Void invoices are left out, as they are everywhere else.
  const live = rows.filter((r) => r.status !== 'void')
  const sum = (key) => live.reduce((n, r) => n + (Number(r[key]) || 0), 0)
  const today = todayISO()
  const th = 'px-1.5 py-2 font-semibold'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-black text-slate-800">{t('invoices')}</h1>
        <div className="flex-1" />
        <SearchInput className="w-full max-w-xs" placeholder={t('search')} value={q} onChange={setQ} />
        <button className="btn-secondary" onClick={doExport} disabled={unread}><Download size={16} /> {t('export')}</button>
        <Link className="btn-secondary" to="/print/fees"><Printer size={16} /> {t('printSummary')}</Link>
        <button className="btn-green" onClick={() => navigate('/invoices/new')}><PlusCircle size={16} /> {t('newInvoice')}</button>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex flex-wrap gap-1">
          {FILTERS.filter((s) => s !== 'overdue' || status === s || invoices.some((i) => owed(i, today).late)).map((s) => (
            <button key={s} onClick={() => setStatus(s)} className={`rounded-full px-3 py-1 text-xs font-bold ${status === s ? 'bg-slate-800 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-400'}`}>{t(s)} <span className="opacity-60">{invoices.filter((i) => inFilter(i, s, today)).length}</span></button>
          ))}
        </div>
        {rows.length > 0 && <span className="ml-auto text-xs text-slate-500" title={t('ibListSumVoid')}>{t('ibListSum', { n: rows.length, total: fmt(sum('total')), paid: fmt(sum('paid')), balance: fmt(sum('total') - sum('paid')) })}</span>}
      </div>
      {picked.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2">
          <span className="mr-1 text-sm font-semibold text-slate-700">{t('ibSelected', { n: picked.length })}</span>
          <select className="input w-auto font-semibold" value="" disabled={busy} aria-label={t('setStatus')} onChange={(e) => { if (e.target.value) changeSelected(e.target.value) }}>
            <option value="">{t('setStatus')} ({picked.length})</option>
            {INVOICE_STATUSES.map((s) => <option key={s} value={s}>{t(s)}</option>)}
          </select>
          <button className="btn-green" onClick={draftSelected} disabled={busy} title={gmailConfigured ? '' : t('gmailNotConfigured')}><FilePen size={16} /> {rendering ? `${t('makingDraft')} ${rendering.progress}` : `${t('gmailDrafts')} (${picked.length})`}</button>
          <button className="btn-danger ml-auto" onClick={removeSelected} disabled={busy}><Trash2 size={16} /> {t('deleteSelected')} ({picked.length})</button>
        </div>
      )}
      <Card>
        {rows.length === 0 ? (
          unread ? <Empty text={t('errorLoad')}><div className="mt-3"><button className="btn-secondary" onClick={() => window.location.reload()}>{t('reload')}</button></div></Empty>
            : invoices.length === 0
            ? <Empty text={t('ibNoInvoices')}><div className="mt-3"><button className="btn-green" onClick={() => navigate('/invoices/new')}><PlusCircle size={16} /> {t('newInvoice')}</button></div></Empty>
            : <Empty text={t('ibNoInvoiceMatch')}><div className="mt-3"><button className="btn-secondary" onClick={() => { setQ(''); setStatus('all') }}>{t('ibShowAll')}</button></div></Empty>
        ) : (<>
          {/* Phones: who, what for, how much is still owed and the status. Ticking several and changing a status are on a wider screen or the invoice. */}
          <ul className="-my-2 divide-y divide-slate-100 sm:hidden">
            {rows.map((i) => {
              const { bal, late } = owed(i, today)
              return (
                <li key={i.id}>
                  <Link to={`/invoices/${i.id}`} state={listState} className={`flex items-start gap-3 py-2.5 ${i.status === 'void' ? 'opacity-60' : ''}`}>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 font-semibold text-slate-800">{i.student_names || i.family_name || '—'}</span>
                      <span className="block text-xs text-slate-500">{[i.number, periodText(i, lang)].filter(Boolean).join(' · ')}</span>
                    </span>
                    <span className="flex-none text-right">
                      <span className={`block text-sm font-semibold tabular-nums ${bal > 0 && i.status !== 'void' ? 'text-amber-700' : 'text-slate-600'}`}>{fmt(bal > 0 ? bal : i.total)}</span>
                      <span className="mt-0.5 flex items-center justify-end gap-1">{late && <span className="chip bg-red-100 px-1.5 text-[10px] text-red-700">{t('ibOverdue')}</span>}<StatusChip status={i.status} t={t} /></span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs uppercase text-slate-500">
                <th className="w-6 py-2"><input type="checkbox" aria-label={t('ibTickAll')} checked={rows.length > 0 && rows.every((r) => selected.has(r.id))} onChange={(e) => setSelected(e.target.checked ? new Set(rows.map((r) => r.id)) : new Set())} /></th>
                <th className={th}>{t('number')}</th><th className={th}>{t('student')}</th><th className={th}>{t('family')}</th><th className={th}>{t('period')}</th><th className={th}>{t('issued')}</th><th className={th}>{t('due')}</th><th className={`${th} text-right`}>{t('total')}</th><th className={`${th} text-right`}>{t('paidAmt')}</th><th className={`${th} text-right`}>{t('balance')}</th><th className={th}>{t('status')}</th><th></th></tr></thead>
              <tbody>
                {rows.map((i) => {
                  const { bal, paid, late } = owed(i, today)
                  return (
                    <tr key={i.id} className={`border-t border-slate-100 hover:bg-slate-50 cursor-pointer ${selected.has(i.id) ? 'bg-sky-50' : ''} ${i.status === 'void' ? 'text-slate-400' : ''}`} onClick={() => navigate(`/invoices/${i.id}`, { state: listState })}>
                      <td onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={i.number} checked={selected.has(i.id)} onChange={() => toggle(i.id)} /></td>
                      <td className="whitespace-nowrap px-1.5 py-2"><Link className="font-semibold text-pra-blue" to={`/invoices/${i.id}`} state={listState} onClick={(e) => e.stopPropagation()}>{i.number}</Link> <span className="text-[10px] uppercase text-slate-400">{i.lang}</span>{i.sent_at && <span className="ml-1 text-[10px] text-green-700" title={`${t('sentAt')}: ${new Date(i.sent_at).toLocaleString()}${i.sent_to ? ` → ${i.sent_to}` : ''}`}>✉</span>}{!i.sent_at && lastDraft(i) && <FilePen size={11} className="ml-1 inline text-slate-400" aria-label={t('draftSavedAt')} />}</td>
                      <td className="px-1.5">{i.student_names}</td>
                      <td className="max-w-[10rem] truncate px-1.5 text-slate-500" title={i.family_name}>{i.family_name}</td>
                      <td className="whitespace-nowrap px-1.5">{periodText(i, lang)}</td>
                      <td className="whitespace-nowrap px-1.5 text-slate-500">{dayText(i.issue_date, lang)}</td>
                      <td className={`whitespace-nowrap px-1.5 ${late ? 'font-semibold text-red-700' : ''}`}>{dayText(i.due_date, lang)}{late && <span className="chip ml-1.5 bg-red-100 px-1.5 text-[10px] text-red-700">{t('ibOverdue')}</span>}</td>
                      <td className="px-1.5 text-right tabular-nums">{fmt(i.total)}</td>
                      <td className={`px-1.5 text-right tabular-nums ${paid > 0 ? 'text-green-700' : 'text-slate-300'}`}>{paid > 0 ? fmt(paid) : '—'}</td>
                      <td className={`px-1.5 text-right tabular-nums font-semibold ${i.status === 'void' ? '' : bal > 0 ? 'text-amber-700' : 'text-slate-400'}`}>{i.status === 'void' ? '—' : fmt(bal)}</td>
                      <td className="px-1.5" onClick={(e) => e.stopPropagation()}><StatusSelect status={i.status} statuses={INVOICE_STATUSES} t={t} disabled={busy || savingStatus.has(i.id)} onChange={(s) => changeStatus(i, s)} /></td>
                      <td className="text-right" onClick={(e) => e.stopPropagation()}><button className="btn-ghost p-1.5 text-slate-400 hover:text-red-600" title={t('delete')} aria-label={t('delete')} disabled={busy} onClick={() => removeOne(i)}><Trash2 size={15} /></button></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>)}
      </Card>
    </div>
  )
}
