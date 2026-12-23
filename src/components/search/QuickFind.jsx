import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, ArrowRight, ClipboardList, Clock, Copy, FileSignature, FileText, LoaderCircle, Phone, Search, Sprout, UserRound, X } from 'lucide-react'
import { db } from '../../lib/db'
import { useT } from '../../lib/i18n'
import { useData } from '../../lib/DataContext'
import { useAuth } from '../../lib/AuthContext'
import { useToast } from '../../lib/toast'
import { photoSrc } from '../../lib/report/photo'
import { contactsOf } from '../../lib/studentRecords'
import { parentEmails } from '../../lib/onboarding'
import { stageOf } from '../../lib/leads'
import { fmt } from '../../lib/money'
import { bareNumber, buildIndex, phonesIn, quickFind, recentStudents, rememberStudent, standing } from '../../lib/quickFind'
import { Avatar, ReportStatusChip, StatusChip } from '../ui'

// Quick find (Ctrl+K, or the box at the top of the menu): type part of a name, an ID, a parent's name,
// address or number, or the name of a page. The rules of what matches are in lib/quickFind.js.
// Teachers find students and pages; leads, forms, invoices and the copy buttons are for the office.

const TONES = {
  green: 'text-green-700', sky: 'text-sky-700', amber: 'text-amber-700', teal: 'text-teal-700', slate: 'text-slate-500',
}
const DOTS = { green: 'bg-green-500', sky: 'bg-sky-500', amber: 'bg-amber-500', teal: 'bg-teal-500', slate: 'bg-slate-400' }

function Standing({ s, today }) {
  const { t, lang } = useT()
  const st = standing(s, lang, today)
  return <span className={`inline-flex flex-none items-center gap-1.5 whitespace-nowrap text-xs font-semibold ${TONES[st.tone]}`}><span className={`h-1.5 w-1.5 rounded-full ${DOTS[st.tone]}`} />{t(st.key, st.vars)}</span>
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true } catch { return false }
}

const WHY = { parent: 'qfWhyParent', phone: 'qfWhyPhone', email: 'qfWhyEmail', family: 'qfWhyFamily', firstName: 'qfWhyFirst' }

/** One line of the list. The mouse and the arrow keys move the same highlight. */
function Row({ hit, id, on, onPick, onPoint }) {
  const { t, lang } = useT()
  const { e, why } = hit
  const icon = (Icon) => <span className={`flex h-9 w-9 flex-none items-center justify-center rounded-full ${on ? 'bg-white text-pra-blue' : 'bg-slate-100 text-slate-500'}`}><Icon size={17} /></span>
  let face, name, line, end = null
  if (e.kind === 'student') {
    const { s } = e
    face = <Avatar src={photoSrc(s.photo)} name={s.full_name} size={36} />
    name = <>{s.full_name}{s.nickname && s.nickname !== s.full_name && <span className="font-normal text-slate-500"> “{s.nickname}”</span>}</>
    line = [s.level, s.student_code].filter(Boolean).join(' · ')
    end = <Standing s={s} />
  } else if (e.kind === 'page') {
    face = icon(e.icon || FileText)
    name = e.label
  } else if (e.kind === 'lead') {
    const stage = stageOf(e.l.stage)
    face = icon(Sprout)
    name = e.l.family || '—'
    line = e.l.children || ''
    end = <span className="flex-none text-xs font-semibold text-slate-500">{lang === 'vi' ? stage.vi : stage.en}</span>
  } else {
    face = icon(FileSignature)
    name = e.f.student_name || '—'
    line = e.f.applying_for || ''
    end = <span className={`flex-none text-xs font-semibold ${e.f.checked_at ? 'text-slate-500' : 'text-amber-700'}`}>{t(e.f.checked_at ? 'enNoStudent' : 'enToCheck')}</span>
  }
  return (
    <li id={id} role="option" aria-selected={on} onClick={onPick} onMouseMove={onPoint}
      className={`flex cursor-pointer scroll-my-2 items-center gap-3 rounded-xl px-3 py-2 ${on ? 'bg-pra-blue/10' : ''}`}>
      {face}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-slate-800">{name}</span>
        {(line || why) && <span className="block truncate text-xs text-slate-500">{line}{line && why ? ' · ' : ''}{why && <span className="text-slate-700">{t(WHY[why.kind], { text: why.text })}</span>}</span>}
      </span>
      {end}
    </li>
  )
}

function Action({ icon: Icon, children, ...rest }) {
  return (
    <button type="button" className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm font-semibold text-slate-700 hover:bg-white hover:text-pra-blue" {...rest}>
      <Icon size={16} className="flex-none text-slate-400" /><span className="min-w-0 truncate">{children}</span>
    </button>
  )
}

/** The highlighted student: who it is, and the things people open next. */
function StudentPane({ s, office, forms, go }) {
  const { t } = useT()
  const toast = useToast()
  const { students, families } = useData()
  const [open, setOpen] = useState('') // '' | 'reports' | 'invoices'
  const [list, setList] = useState(null)
  const wanted = useRef('')
  const fam = families.find((f) => f.id === s.family_id) || null
  const emails = office ? parentEmails(s, fam, students) : []
  const contacts = office ? contactsOf(fam || { email: s.parents_email, phone: s.parent_phone }, students.filter((k) => fam && k.family_id === fam.id)) : []
  const phones = [...new Set(contacts.flatMap((c) => phonesIn(c.phone)))]
  const form = (forms || []).find((f) => f.student_id === s.id)

  const show = (kind) => {
    if (open === kind) { setOpen(''); wanted.current = ''; return }
    setOpen(kind)
    setList(null)
    wanted.current = kind
    const read = kind === 'reports'
      ? db.reports.list({ student_id: s.id }).then((rs) => rs.sort((a, b) => String(b.school_year).localeCompare(String(a.school_year)) || (b.period_index || 0) - (a.period_index || 0)))
      : db.invoices.list().then((all) => all.filter((i) => (i.student_ids || []).includes(s.id)).sort((a, b) => String(b.issue_date || '').localeCompare(String(a.issue_date || ''))))
    read.then((rows) => { if (wanted.current === kind) setList(rows) }, () => { if (wanted.current === kind) setList('failed') })
  }
  const copy = async (text, done) => { if (await copyText(text)) toast(done); else toast.error(t('qfCopyFailed')) }

  const rows = (kind) => open === kind && (
    <div className="mb-1 ml-5 border-l-2 border-slate-200 pl-2">
      {list === 'failed' ? <p className="px-2 py-1 text-xs font-semibold text-red-600">{t('errorLoad')}</p>
        : !list ? <p className="flex items-center gap-1.5 px-2 py-1 text-xs text-slate-500"><LoaderCircle size={13} className="animate-spin" />{t('loading')}</p>
          : !list.length ? <p className="px-2 py-1 text-xs text-slate-500">{t(kind === 'reports' ? 'qfNoReports' : 'qfNoInvoices')}</p>
            : list.slice(0, 6).map((x) => (
              <button key={x.id} type="button" onClick={() => go(`/${kind}/${x.id}`)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-white">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-slate-700">{kind === 'reports' ? x.period_label : x.number}</span>
                  <span className="block truncate text-slate-500">{kind === 'reports' ? x.school_year : `${x.period_label || ''} · ${fmt(x.total)}`}</span>
                </span>
                {kind === 'reports' ? <ReportStatusChip status={x.status} /> : <StatusChip status={x.status} t={t} />}
              </button>
            ))}
    </div>
  )

  return (
    <div>
      <div className="mb-3 hidden flex-col items-center text-center sm:flex">
        <Avatar src={photoSrc(s.photo)} name={s.full_name} size={76} />
        <div className="mt-2 font-bold leading-tight text-slate-800">{s.full_name}</div>
        <div className="mt-0.5 text-xs text-slate-500">{[s.level, s.student_code].filter(Boolean).join(' · ')}</div>
        <div className="mt-1"><Standing s={s} /></div>
      </div>
      <div className="mb-1 truncate px-2.5 text-xs font-semibold text-slate-500 sm:hidden">{s.nickname || s.full_name}</div>
      <Action icon={UserRound} onClick={() => go(`/students?student=${s.id}`, s.id)}>{t('qfOpenRecord')}</Action>
      <Action icon={ClipboardList} aria-expanded={open === 'reports'} onClick={() => show('reports')}>{t('reports')}</Action>
      {rows('reports')}
      {office && <Action icon={FileText} aria-expanded={open === 'invoices'} onClick={() => show('invoices')}>{t('invoices')}</Action>}
      {office && rows('invoices')}
      {office && form && <Action icon={FileSignature} onClick={() => go(`/enrollments?form=${form.id}`)}>{t('qfForm')}</Action>}
      {emails.length > 0 && <Action icon={Copy} title={emails.join(', ')} onClick={() => copy(emails.join(', '), t('obEmailsCopied'))}>{t(emails.length > 1 ? 'qfCopyEmails' : 'qfCopyEmail')}</Action>}
      {phones.map((p) => <Action key={p} icon={Phone} title={t('qfCopyPhone')} aria-label={`${t('qfCopyPhone')}: ${p}`} onClick={() => copy(bareNumber(p), t('qfPhoneCopied', { phone: bareNumber(p) }))}>{p}</Action>)}
    </div>
  )
}

function OtherPane({ hit, onPick }) {
  const { t } = useT()
  const { e } = hit
  const lines = e.kind === 'lead' ? [e.l.children, e.l.email, e.l.phone, e.l.next_step] : e.kind === 'form' ? [e.f.applying_for, e.f.parent_name, e.f.parent_email, e.f.parent_phone] : []
  return (
    <div className="px-1 pt-1">
      <div className="font-bold text-slate-800">{e.kind === 'page' ? e.label : e.kind === 'lead' ? e.l.family : e.f.student_name}</div>
      {lines.filter(Boolean).map((x, i) => <div key={i} className="mt-1 break-words text-xs text-slate-600">{x}</div>)}
      <button type="button" className="btn-secondary mt-3 w-full justify-center !py-1.5" onClick={onPick}>{t(e.kind === 'page' ? 'qfOpenPage' : e.kind === 'lead' ? 'qfOpenLead' : 'qfOpenForm')} <ArrowRight size={14} /></button>
    </div>
  )
}

/** `pages` = the menu pages this person may open, [{ to, label, names, icon }]. `onGo(to)` moves there, or returns false to stay. */
export default function QuickFind({ pages, onClose, onGo }) {
  const { t } = useT()
  const { students, families, loading, error } = useData()
  const { isOffice } = useAuth()
  const [q, setQ] = useState('')
  const [at, setAt] = useState(0)
  const [office, setOffice] = useState({ leads: null, forms: null, failed: [] })
  const box = useRef(null)
  const input = useRef(null)
  const opener = useRef(null)

  useEffect(() => {
    if (!box.current?.contains(document.activeElement)) opener.current = document.activeElement
    input.current?.focus()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = overflow }
  }, [])
  // Leads and enrollment forms are read when the box opens, not with every page.
  useEffect(() => {
    if (!isOffice) return undefined
    let on = true
    Promise.allSettled([db.leads.list(), db.enrollments.list()]).then(([l, f]) => on && setOffice({
      leads: l.value || null, forms: f.value || null,
      failed: [l.status === 'rejected' && 'leadsNav', f.status === 'rejected' && 'enrollNav'].filter(Boolean),
    }))
    return () => { on = false }
  }, [isOffice])

  const index = useMemo(() => buildIndex({ students, families, leads: office.leads || [], forms: office.forms || [] }), [students, families, office.leads, office.forms])
  const typed = q.trim()
  const groups = useMemo(() => {
    if (typed) return quickFind(index, pages, typed)
    const byId = new Map(index.students.map((e) => [e.id, e]))
    const items = recentStudents().map((id) => byId.get(id)).filter(Boolean).map((e) => ({ e, why: null }))
    return items.length ? [{ id: 'recent', items, more: 0 }] : []
  }, [index, pages, typed])
  const flat = groups.flatMap((g) => g.items)
  const now = Math.min(at, flat.length - 1)
  const hit = flat[now] || null
  const optionId = (i) => `qf-${i}`

  useEffect(() => { document.getElementById(`qf-${now}`)?.scrollIntoView({ block: 'nearest' }) }, [now, groups])

  const close = () => { onClose(); opener.current?.focus?.() }
  const go = (to, studentId) => {
    if (onGo(to) === false) return
    if (studentId) rememberStudent(studentId)
    onClose()
  }
  const pick = ({ e }) => go(e.kind === 'student' ? `/students?student=${e.id}` : e.kind === 'lead' ? `/leads?lead=${e.id}` : e.kind === 'form' ? `/enrollments?form=${e.id}` : e.to, e.kind === 'student' ? e.id : null)

  const onKeyDown = (ev) => {
    // Kept here: a student window open behind the box also listens for Escape.
    ev.stopPropagation()
    if (ev.nativeEvent.isComposing) return // choosing a Vietnamese letter
    const inBox = ev.target === input.current
    if (ev.key === 'Escape') { ev.preventDefault(); close() }
    else if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); close() }
    else if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault()
      input.current?.focus()
      if (flat.length) setAt((now + (ev.key === 'ArrowDown' ? 1 : -1) + flat.length) % flat.length)
    } else if (ev.key === 'Enter' && inBox) { ev.preventDefault(); if (hit) pick(hit) }
    else if (ev.key === 'Tab') {
      const stops = [...box.current.querySelectorAll('input, button')].filter((b) => !b.disabled && b.offsetParent !== null)
      const i = stops.indexOf(document.activeElement) + (ev.shiftKey ? -1 : 1)
      ev.preventDefault()
      stops[(i + stops.length) % stops.length]?.focus()
    }
  }

  let n = -1
  return createPortal(
    <div className="no-print fade-in fixed inset-0 z-[70] flex items-start justify-center bg-slate-900/40 sm:p-6 sm:pt-[10vh]" onMouseDown={(ev) => { if (ev.target === ev.currentTarget) close() }} onKeyDown={onKeyDown}>
      {/* tabIndex: a click on an empty part keeps the keyboard here, so Escape closes this box and not the window behind it. */}
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t('qfTitle')} data-quick-find
        className="modal-in flex outline-none h-dvh w-full flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[76vh] sm:max-w-3xl sm:rounded-2xl">
        <div className="flex flex-none items-center gap-3 border-b border-slate-200 px-4 sm:px-5">
          <Search size={20} className="flex-none text-pra-blue" />
          <input ref={input} type="text" role="combobox" aria-expanded={flat.length > 0} aria-controls="qf-list" aria-autocomplete="list" aria-activedescendant={hit ? optionId(now) : undefined}
            aria-label={t('qfTitle')} placeholder={t(isOffice ? 'qfPlaceholderOffice' : 'qfPlaceholder')} value={q} autoComplete="off" spellCheck={false}
            onChange={(ev) => { setQ(ev.target.value); setAt(0) }}
            className="h-14 min-w-0 flex-1 border-0 bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-400 focus-visible:outline-none" />
          <button type="button" onClick={close} aria-label={t('close')} className="flex h-9 w-9 flex-none items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={18} /></button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
          <div className="min-h-0 min-w-0 flex-1 overflow-y-auto p-2 sm:min-h-[22rem]">
            <ul id="qf-list" role="listbox" aria-label={t('qfTitle')}>
              {groups.map((g) => (
                <li key={g.id} role="presentation" className="mb-1">
                  <div id={`qf-g-${g.id}`} className="flex items-center gap-1.5 px-3 pb-1 pt-2 text-xs font-semibold text-slate-500">{g.id === 'recent' && <Clock size={12} />}{t(`qfGroup_${g.id}`)}</div>
                  <ul role="group" aria-labelledby={`qf-g-${g.id}`}>
                    {g.items.map((h) => { const i = ++n; return <Row key={`${h.e.kind}-${h.e.id}`} hit={h} id={optionId(i)} on={i === now} onPick={() => pick(h)} onPoint={() => { if (i !== now) setAt(i) }} /> })}
                  </ul>
                  {g.more > 0 && <div className="px-3 py-1 text-xs text-slate-500">{t('qfMore', { n: g.more })}</div>}
                </li>
              ))}
            </ul>
            {!flat.length && (
              <div className="px-6 py-12 text-center text-sm text-slate-500" role="status">
                {error ? <span className="font-semibold text-red-600">{t('errorLoad')}</span> : loading ? t('loading') : typed ? t('qfNone', { q: typed }) : t(isOffice ? 'qfHintOffice' : 'qfHint')}
              </div>
            )}
            {office.failed.length > 0 && <p className="mx-3 my-2 flex items-center gap-1.5 text-xs font-semibold text-red-600"><AlertTriangle size={13} />{t('qfFailed', { what: office.failed.map((k) => t(k)).join(', ') })}</p>}
          </div>
          {hit && (
            <div className="max-h-[38vh] flex-none overflow-y-auto border-t border-slate-200 bg-slate-50 p-3 sm:max-h-none sm:w-64 sm:border-l sm:border-t-0 sm:p-4">
              {hit.e.kind === 'student' ? <StudentPane key={hit.e.id} s={hit.e.s} office={isOffice} forms={office.forms} go={go} /> : <OtherPane hit={hit} onPick={() => pick(hit)} />}
            </div>
          )}
        </div>
        <div className="hidden flex-none items-center gap-4 border-t border-slate-200 px-5 py-2 text-xs text-slate-500 sm:flex">
          {[['↑ ↓', 'qfKeyMove'], ['Enter', 'qfKeyOpen'], ['Tab', 'qfKeyMore'], ['Esc', 'qfKeyClose']].map(([k, label]) => <span key={k}><kbd className="rounded border border-slate-300 bg-slate-50 px-1.5 py-0.5 font-sans text-[11px] font-semibold text-slate-600">{k}</kbd> {t(label)}</span>)}
        </div>
      </div>
    </div>,
    document.body,
  )
}
