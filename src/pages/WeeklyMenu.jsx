import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalendarClock, ChevronLeft, ChevronRight, Eye, MailCheck } from 'lucide-react'
import { useAuth } from '../lib/AuthContext'
import { useData } from '../lib/DataContext'
import { useToast } from '../lib/toast'
import { addDays, isIso, todayHoiAn } from '../lib/newsletter/dates'
import { academicCalendar } from '../lib/newsletter/calendarFeed'
import { dishesToText, emptyMenu, isClosed, menuChecks, menuLabels, mondayOf, nextMenuWeek, textToDishes } from '../lib/menu/week'
import { menuEmail } from '../lib/menu/email'
import { askToRead, attachFile, cancelAsk, claudeBusy, getMenu, saveBoxes, settle, startMenu, startReading, toConfirm } from '../lib/menu/data'
import { menuJob, scheduleMenu, sendMenuTest } from '../lib/mail'
import { useL } from '../components/newsletter/bits'
import { ClaudePanel, JobCard, KitchenFile, PreviewModal, ScheduleModal, TestModal } from '../components/menu/MenuBits'
import MenuGrid from '../components/menu/MenuGrid'
import { PageHeader, SaveState, Spinner } from '../components/ui'

/**
 * The week's lunch menu (24 December 2026): attach the kitchen's PDF, Claude fills in English and
 * Vietnamese and lists what does not match, a person corrects it, and any office account schedules
 * it to the families with meals. ?week=<a date in it> opens a week, ?id=<menu> one from its email.
 */
export default function WeeklyMenu() {
  const [params, setParams] = useSearchParams()
  const { loading, calendar } = useData()
  const [events, setEvents] = useState(null)
  const [error, setError] = useState('')
  const week = isIso(params.get('week')) ? mondayOf(params.get('week')) : ''
  const id = params.get('id')

  useEffect(() => { academicCalendar().then(setEvents) }, [])
  // An address with a menu's id (from the Emails page) becomes one with its week.
  useEffect(() => {
    if (!id || week) return
    getMenu({ id }).then((m) => setParams(m ? { week: m.monday } : {}, { replace: true })).catch((e) => setError(e.message))
  }, [id, week, setParams])

  if (error) return <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
  // The quarter and week come from the calendar, so nothing is drawn (or started) before it is here.
  if (loading || !calendar || !events || (id && !week)) return <Spinner />
  const monday = week || nextMenuWeek(todayHoiAn(), events)
  return <Week key={monday} monday={monday} events={events} onWeek={(m) => setParams({ week: m })} />
}

const boxKey = (lang, meal, day) => `${lang}.${meal}.${day}`

function Week({ monday, events, onWeek }) {
  const { L, lang } = useL()
  const { me } = useAuth()
  const { calendar } = useData()
  const toast = useToast()
  const [blank] = useState(() => emptyMenu(monday, { calendar, events }))
  const [saved, setSaved] = useState(undefined) // undefined: loading; null: nobody has started this week
  const [job, setJob] = useState(null)
  const [error, setError] = useState('')
  const [typed, setTyped] = useState({}) // boxes changed here and not saved yet: { 'vi.lunch.2': text }
  const [save, setSave] = useState('idle')
  const [busy, setBusy] = useState('')
  const [started, setStarted] = useState(null)
  const [win, setWin] = useState('')
  const typedNow = useRef({})
  const chain = useRef(Promise.resolve())
  const timer = useRef(null)
  const row = useRef(null)

  const take = useCallback((m) => { row.current = m; setSaved(m) }, [])
  const read = useCallback(async () => { const m = await getMenu({ monday }); return [m, m ? await menuJob(m.id) : null] }, [monday])
  const show = useCallback(([m, j]) => {
    setError('') // read at last: the message of an earlier failed read goes
    // An answer that was on its way while a box was being saved is older than what is on screen.
    if (!row.current || !m || m.updated_at >= row.current.updated_at) take(m)
    setJob(j)
  }, [take])
  useEffect(() => {
    let on = true
    read().then((r) => { if (on) show(r) }).catch((e) => { if (on) { setError(e.message); setSaved(null) } })
    return () => { on = false }
  }, [read, show])

  const menu = saved || blank
  const reading = claudeBusy(saved)
  const locked = reading || (!!job && ['ready', 'sending', 'sent'].includes(job.status))

  // While Claude reads, look every five seconds; otherwise once a minute (a colleague, the mailer).
  const look = useEffectEvent(() => { if (!document.hidden) read().then(show).catch(() => {}) })
  useEffect(() => { const t = setInterval(look, reading ? 5000 : 60000); return () => clearInterval(t) }, [reading])

  // ---------------- saving ----------------
  const ensure = async () => row.current || (take(await startMenu(blank, calendar.schoolYear)), row.current)
  /** Saves what has been typed, after any save still on its way. Resolves to the menu as saved. */
  const flush = () => {
    clearTimeout(timer.current)
    chain.current = chain.current.catch(() => null).then(async () => {
      const sending = { ...typedNow.current }
      const base = row.current || blank
      const edits = Object.entries(sending).map(([k, v]) => { const [l, meal, day] = k.split('.'); return { lang: l, meal, day: Number(day), dishes: textToDishes(v) } })
        .filter((e) => dishesToText(e.dishes) !== dishesToText(base[e.lang][e.meal][e.day]))
      if (edits.length) {
        setSave('saving')
        try { const m = await ensure(); take(await saveBoxes(m.id, edits)) } catch (e) { setSave('error'); toast.error(e.message); throw e }
        setSave('synced')
      }
      // A box typed in again meanwhile keeps its newer words for the next save.
      for (const [k, v] of Object.entries(sending)) if (typedNow.current[k] === v) delete typedNow.current[k]
      setTyped({ ...typedNow.current })
      return row.current
    })
    return chain.current
  }
  const onText = (l, meal, day, v) => {
    typedNow.current = { ...typedNow.current, [boxKey(l, meal, day)]: v }
    setTyped(typedNow.current)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => { flushQuietly() }, 4000)
  }
  const flushQuietly = () => flush().catch(() => null)
  const leaving = useEffectEvent(() => { if (Object.keys(typedNow.current).length) flushQuietly() })
  useEffect(() => {
    // A save begun while the tab closes is usually cut off, so the browser asks first when something is not saved.
    const ask = (e) => { if (Object.keys(typedNow.current).length) { leaving(); e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('beforeunload', ask)
    window.addEventListener('pagehide', leaving)
    return () => { window.removeEventListener('beforeunload', ask); window.removeEventListener('pagehide', leaving); leaving() }
  }, [])

  const text = (l, meal, day) => typed[boxKey(l, meal, day)] ?? dishesToText(menu[l][meal][day])
  /** The menu as it is on the screen, unsaved boxes included. */
  const shown = Object.entries(typed).reduce((m, [k, v]) => { const [l, meal, day] = k.split('.'); m[l][meal][day] = textToDishes(v); return m }, structuredClone(menu))

  // ---------------- the buttons ----------------
  const run = async (name, fn) => { setBusy(name); try { return await fn() } catch (e) { toast.error(e.message); return null } finally { setBusy('') } }
  const attach = (file) => run('file', async () => { await flush(); take(await attachFile(await ensure(), file)) })
  const written = shown.en.lunch.some((d, i) => d.length && !isClosed(shown, i)) || shown.vi.lunch.some((d, i) => d.length && !isClosed(shown, i))
  const ask = () => {
    if (written && !confirm(L('Claude fills in every box from the kitchen\'s file, over what is written now. Go on?', 'Claude sẽ điền lại mọi ô theo file của nhà bếp, thay cho phần đang có. Tiếp tục?'))) return
    run('ask', async () => {
      await flush()
      const m = await askToRead(row.current)
      take(m)
      setStarted(null)
      setStarted(await startReading(m))
    })
  }
  const send = (fn) => run('send', async () => { const m = await flush(); return fn(m, menuEmail(m, { schoolYear: m.school_year })) })
  const schedule = async (sendAt) => {
    const j = await send((m, mail) => scheduleMenu({ menuId: m.id, sendAt, mail, me }))
    if (j) { setJob(j); setWin(''); toast(L('The menu is scheduled.', 'Đã hẹn giờ gửi thực đơn.')) }
  }
  const test = async (to) => {
    const q = await send((m, mail) => sendMenuTest({ menuId: m.id, mail, to, me }))
    if (q) { setWin(''); toast(L(`The test is on its way to ${q.to_addr}.`, `Email gửi thử đang đến ${q.to_addr}.`)) }
  }

  const checks = menuChecks(shown)
  const lines = toConfirm(saved).filter((c) => !c.settled).map((c) => ({ ...c, level: 'look' }))
  // An empty week is not a list of faults: what is missing shows once somebody has started, and Claude's
  // own line about a box says more than a count of its dishes.
  const about = new Set(toConfirm(saved).map((c) => `${c.meal}-${c.day}`))
  const flags = locked ? [] : [...lines, ...checks.filter((c) => (c.level === 'stop' ? written : !about.has(`${c.meal}-${c.day}`)))]
  const labels = menuLabels(shown)

  return (
    <div className="space-y-4">
      <PageHeader title={L('Weekly menu', 'Thực đơn tuần')} subtitle={L('The lunch menu families with meals at PRA get by email, in English and Vietnamese. Attach the kitchen\'s menu, ask Claude to read it, check it, then schedule it.', 'Thực đơn gửi qua email cho các gia đình có con ăn tại PRA, bằng tiếng Anh và tiếng Việt. Đính kèm thực đơn của nhà bếp, nhờ Claude đọc, kiểm tra lại, rồi hẹn giờ gửi.')}>
        <button type="button" className="btn-secondary" disabled={!written} onClick={() => setWin('preview')}><Eye size={16} />{L('Preview', 'Xem trước')}</button>
        <button type="button" className="btn-secondary" disabled={!written || reading || !!busy} onClick={() => setWin('test')}><MailCheck size={16} />{L('Send a test…', 'Gửi thử…')}</button>
        <button type="button" className="btn-primary" disabled={!written || locked || !!busy} onClick={() => setWin('schedule')}><CalendarClock size={16} />{L('Schedule…', 'Hẹn giờ gửi…')}</button>
      </PageHeader>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-secondary px-2" aria-label={L('The week before', 'Tuần trước')} onClick={() => onWeek(addDays(monday, -7))}><ChevronLeft size={18} /></button>
        <div className="min-w-52 text-center"><div className="font-bold text-slate-800">{L(labels.dates_en, labels.dates_vi)}</div><div className="text-xs text-slate-500">{L(`Quarter ${menu.quarter}, Week ${menu.week}`, `Quý ${menu.quarter}, Tuần ${menu.week}`)}</div></div>
        <button type="button" className="btn-secondary px-2" aria-label={L('The week after', 'Tuần sau')} onClick={() => onWeek(addDays(monday, 7))}><ChevronRight size={18} /></button>
        <span className="ml-auto"><SaveState state={save} /></span>
      </div>
      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {saved === undefined ? <Spinner /> : !error && (
        <>
          <JobCard job={job} me={me} L={L} toast={toast} onJob={(j) => setJob(j.status === 'cancelled' ? null : { ...job, ...j })} onAgain={() => setWin('schedule')} />
          <KitchenFile menu={saved} busy={busy} locked={locked} onFile={attach} onAsk={ask} L={L} toast={toast} />
          <ClaudePanel menu={saved} started={started} locked={locked} L={L} onAsk={ask}
            onCancel={() => run('cancel', async () => take(await cancelAsk(row.current)))}
            onSettle={(i, on) => run('settle', async () => take(await settle(row.current, i, on)))} />
          <MenuGrid menu={shown} text={text} onText={onText} onBlur={flushQuietly} flags={flags} disabled={locked || busy === 'ask'} L={L} lang={lang} />
          <p className="text-xs text-slate-500">{L('One dish on each line, in the same order in both languages. On a day PRA is closed, leave the snacks empty and say why in the lunch box.', 'Mỗi dòng một món, cùng thứ tự ở cả hai ngôn ngữ. Ngày trung tâm nghỉ, để trống bữa phụ và ghi lý do vào ô bữa trưa.')}</p>
        </>
      )}
      {win === 'preview' && <PreviewModal mail={menuEmail(shown, { schoolYear: calendar.schoolYear })} onClose={() => setWin('')} L={L} />}
      {win === 'test' && <TestModal me={me} onSend={test} onClose={() => setWin('')} L={L} />}
      {win === 'schedule' && <ScheduleModal menu={saved ? { ...shown, claude: saved.claude } : shown} checks={checks} onSchedule={schedule} onClose={() => setWin('')} L={L} />}
    </div>
  )
}
