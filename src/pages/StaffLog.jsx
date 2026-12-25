import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, CheckCheck, Clock, Printer, UserPlus, Pencil, MessageSquare, ArrowRight, Trash2, Shuffle } from 'lucide-react'
import { db, dbMode } from '../lib/db'
import { useData } from '../lib/DataContext'
import { useToast } from '../lib/toast'
import { teacherDay, sameTeacher } from '../lib/schedule'
import { noClassDays } from '../lib/studentDates'
import { dayIndexOf, coverCount } from '../lib/cover'
import {
  useW, today, addDays, isoWeekday, monthKey, addMonths, monthDates, wdShort, longDay, monthTitle, DAY_NAMES,
  timeValue, nowTime, STAFF_STATUSES, STATUS_OF, STATUS_LONG, isAway, lateBy, TITLES, JOBS, jobLabel, staffName, worksOn,
  sortStaff, blankPerson, peopleToAdd, joinRows, comesBack, cleanPerson, markPatch, markExtras, monthTotals, daysText, staffTablesMissing, staffError, SETUP_FILE,
} from '../lib/staffLog'
import StaffPhoto from '../components/staff/StaffPhoto'
import { Avatar, Card, Checkbox, Empty, Field, Modal, PageHeader, Segmented, Spinner, TextInput, TextArea } from '../components/ui'

// The staff log (office): Ms. Hien's timesheet. Day: mark who is in or away
// today, with the times. Month: the month as on her paper sheet (Bảng chấm
// công), with totals and a printout. People: everyone on staff. The teachers, the
// office and anyone on the Schedule join by themselves; she adds the rest.
// Marking a teacher away offers a cover for their lessons (pages/Cover.jsx).

export default function StaffLog() {
  const { L } = useW()
  const [params, setParams] = useSearchParams()
  const view = ['day', 'month', 'people'].includes(params.get('view')) ? params.get('view') : 'day'
  const setParam = (k, v) => setParams((p) => { const n = new URLSearchParams(p); if (v) n.set(k, v); else n.delete(k); return n }, { replace: true })
  const [staff, setStaff] = useState(null)
  const [error, setError] = useState(null)
  const [tick, setTick] = useState(0)
  const reload = useCallback(() => setTick((n) => n + 1), [])
  const { teachers, schedule, loading } = useData()
  const toast = useToast()
  const [joinError, setJoinError] = useState(null)

  useEffect(() => {
    let alive = true
    db.staff.list().then((rows) => { if (alive) { setStaff(sortStaff(rows)); setError(null) } }, (e) => { if (alive) { setStaff([]); setError(e) } })
    return () => { alive = false }
  }, [tick])

  // Everyone The Current knows of is on the staff log without anyone adding them: whoever is missing
  // joins when an office account opens the page. Not while the Teachers page could not be read: the
  // teachers would join from the Schedule, without their logins.
  const joined = useRef('') // who was just put on, so that a second look before the list is read again does nothing
  const toJoin = useMemo(() => (staff && !error && !loading && teachers.length ? peopleToAdd({ teachers, schedule, staff }) : []), [staff, error, loading, teachers, schedule])
  useEffect(() => {
    const who = toJoin.map((p) => p.id).join()
    if (!who || joined.current === who || joinError) return
    joined.current = who
    db.staff.saveMany(joinRows(toJoin)).then(() => {
      const names = toJoin.map(staffName)
      toast(names.length > 4 ? L(`${names.length} people joined the staff log.`, `Đã đưa ${names.length} người vào danh sách chấm công.`) : L(`On the staff log now: ${names.join(', ')}.`, `Đã có trong danh sách chấm công: ${names.join(', ')}.`))
      reload()
    }, (e) => { joined.current = ''; setJoinError(e) })
  }, [toJoin, joinError, reload, toast, L])

  const missing = error && staffTablesMissing(error)
  return (
    <div className="space-y-5">
      <PageHeader title={L('Staff log', 'Chấm công')} subtitle={L('Who is in, away or on leave, day by day, for everyone on staff.', 'Ai đi làm, vắng hay nghỉ phép, theo từng ngày, cho toàn bộ nhân viên.')}>
        <Segmented value={view} onChange={(v) => setParam('view', v === 'day' ? '' : v)}
          options={[{ value: 'day', label: L('Day', 'Ngày') }, { value: 'month', label: L('Month', 'Tháng') }, { value: 'people', label: L('People', 'Nhân viên') }]} />
      </PageHeader>
      {joinError && <p className="text-sm text-red-600">{L('Not everyone could be put on the list.', 'Chưa đưa được đủ mọi người vào danh sách.')} {staffError(joinError, L)} <button type="button" className="font-semibold text-pra-blue hover:underline" onClick={() => setJoinError(null)}>{L('Try again', 'Thử lại')}</button></p>}
      {missing ? (
        <Card title={L('Not set up yet', 'Chưa cài đặt')}>
          <p className="text-sm text-slate-600">{L(`The staff log needs its tables in the database. Bowen runs ${SETUP_FILE} in Supabase > SQL Editor once; then this page works for the office.`, `Chấm công cần bảng dữ liệu riêng. Bowen chạy ${SETUP_FILE} trong Supabase > SQL Editor một lần; sau đó văn phòng dùng được trang này.`)}</p>
        </Card>
      ) : error ? <p className="text-sm text-red-600">{staffError(error, L)}</p>
        : !staff || (!staff.length && toJoin.length > 0 && !joinError) ? <Spinner />
        : view === 'people' ? <PeopleView staff={staff} reload={reload} />
        : !staff.length ? <NoPeople onPeople={() => setParam('view', 'people')} />
        : view === 'month' ? <MonthView staff={staff} month={/^\d{4}-\d{2}$/.test(params.get('month') || '') ? params.get('month') : monthKey(today())} setMonth={(m) => setParam('month', m === monthKey(today()) ? '' : m)} />
        : <DayView staff={staff} date={/^\d{4}-\d{2}-\d{2}$/.test(params.get('date') || '') ? params.get('date') : today()} setDate={(d) => setParam('date', d === today() ? '' : d)} />}
    </div>
  )
}

function NoPeople({ onPeople }) {
  const { L } = useW()
  return (
    <Empty text={L('Nobody is on the staff log yet.', 'Chưa có nhân viên nào trong danh sách chấm công.')}>
      <div className="mt-3"><button type="button" className="btn-primary" onClick={onPeople}><UserPlus size={16} /> {L('Add the people', 'Thêm nhân viên')}</button></div>
    </Empty>
  )
}

// ---------------- Day ----------------

/** Marks for one range of dates, by staff id and date: { 'id|date': mark }. */
function useMarks(from, to) {
  const [state, setState] = useState({ key: '', marks: null, error: null })
  const key = `${from}|${to}`
  useEffect(() => {
    let alive = true
    db.staff.days.between(from, to).then(
      (rows) => alive && setState({ key, marks: Object.fromEntries(rows.map((m) => [`${m.staff_id}|${m.on_date}`, m])), error: null }),
      (e) => alive && setState({ key, marks: {}, error: e }),
    )
    return () => { alive = false }
  }, [from, to, key])
  const marks = state.key === key ? state.marks : null
  const put = useCallback((m) => setState((s) => ({ ...s, marks: { ...s.marks, [`${m.staff_id}|${m.on_date}`]: m } })), [])
  const drop = useCallback((staffId, date) => setState((s) => { const next = { ...s.marks }; delete next[`${staffId}|${date}`]; return { ...s, marks: next } }), [])
  return { marks, error: state.key === key ? state.error : null, put, drop }
}

/** Saving (only what was changed: lib/staffLog.js markPatch) and clearing a mark (asking first when it has a time or a note), with the toast on failure. Each says whether it worked. */
function useMarker({ put, drop }) {
  const toast = useToast()
  const { L } = useW()
  const save = async (p, date, current, patch) => {
    // A new mark with only a time or a note is In: the database's own default, which the offline store does not have.
    const row = { ...(dbMode === 'local' && !current && { status: 'in' }), ...markPatch(p.id, date, patch) }
    try { const [saved] = await db.staff.days.mark([row]); put(saved || { status: 'in', ...current, ...row }); return true } catch (e) { toast.error(staffError(e, L)); return false }
  }
  const clear = async (p, date, current) => {
    if (!current?.id) return true
    try {
      // The mark as it is now: a colleague may have added a time or a note since this page loaded.
      const now = (await db.staff.days.between(date, date)).find((m) => m.staff_id === p.id)
      const extras = markExtras(now, L)
      if (extras && !confirm(L(`Take the mark off for ${staffName(p)}? This goes with it: ${extras}.`, `Bỏ chấm công của ${staffName(p)}? Phần này cũng sẽ mất: ${extras}.`))) { put(now); return false }
      if (now) await db.staff.days.clear(now.id)
      drop(p.id, date)
      return true
    } catch (e) { toast.error(staffError(e, L)); return false }
  }
  return { save, clear }
}

function DayView({ staff, date, setDate }) {
  const { L, lang } = useW()
  const toast = useToast()
  const { schedule, calendar } = useData()
  const { marks, error, put, drop } = useMarks(date, date)
  const { save, clear } = useMarker({ put, drop })
  const [covers, setCovers] = useState([])
  const [showOthers, setShowOthers] = useState(false)
  useEffect(() => {
    let alive = true
    db.covers.between(date, date).then((list) => alive && setCovers(list || []), () => alive && setCovers([]))
    return () => { alive = false }
  }, [date])

  const active = staff.filter((p) => p.active !== false)
  const markOf = (p) => marks?.[`${p.id}|${date}`] || null
  const working = active.filter((p) => worksOn(p, date) || markOf(p))
  const others = active.filter((p) => !working.includes(p))
  const closed = noClassDays(calendar).has(date)
  const weekend = isoWeekday(date) > 5
  const counts = STAFF_STATUSES.map((st) => ({ st, n: working.filter((p) => markOf(p)?.status === st.key).length })).filter((x) => x.n)
  const unmarked = working.filter((p) => !markOf(p))
  const day = dayIndexOf(date)
  const lessonsOf = (p) => (schedule && day >= 0 ? teacherDay(schedule, staffName(p), day).length : 0)
  const coverOf = (p) => covers.find((c) => sameTeacher(c.absent, staffName(p))) || null

  const everyoneIn = async () => {
    if (!unmarked.length) return
    try {
      // The day is read again first: someone marked sick on another computer since this page loaded stays sick.
      const now = await db.staff.days.between(date, date)
      now.forEach(put)
      const left = unmarked.filter((p) => !now.some((m) => m.staff_id === p.id))
      if (!left.length) return
      const saved = await db.staff.days.mark(left.map((p) => markPatch(p.id, date, { status: 'in' })))
      saved.forEach(put)
    } catch (e) { toast.error(staffError(e, L)) }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-secondary px-2" onClick={() => setDate(addDays(date, -1))} aria-label={L('Day before', 'Hôm trước')}><ChevronLeft size={16} /></button>
        <input type="date" className="input w-auto" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
        <button type="button" className="btn-secondary px-2" onClick={() => setDate(addDays(date, 1))} aria-label={L('Day after', 'Hôm sau')}><ChevronRight size={16} /></button>
        {date !== today() && <button type="button" className="btn-ghost text-xs" onClick={() => setDate(today())}>{L('Today', 'Hôm nay')}</button>}
        <span className="ml-1 font-bold text-slate-800">{longDay(date, lang)}</span>
        {(closed || weekend) && <span className="chip bg-slate-100 text-slate-600">{weekend ? L('Weekend', 'Cuối tuần') : L('No classes (closed day)', 'Không có lớp (ngày nghỉ)')}</span>}
        <div className="flex-1" />
        <button type="button" className="btn-green !py-1.5 text-xs" disabled={!marks || !unmarked.length} onClick={everyoneIn}><CheckCheck size={15} /> {L('Mark everyone else in', 'Đánh dấu những người còn lại đi làm')}</button>
      </div>

      {error && <p className="text-sm text-red-600">{staffError(error, L)}</p>}

      <Card title={L('Working today', 'Làm việc hôm nay')} subtitle={marks ? `${working.length - unmarked.length}/${working.length} ${L('marked', 'đã chấm')}` : ''}
        actions={counts.length > 0 && <div className="flex flex-wrap gap-1">{counts.map(({ st, n }) => <span key={st.key} className={`chip ${st.soft}`}>{L(st.en, st.vi)} · {n}</span>)}</div>}>
        {!marks ? <Spinner /> : !working.length ? <p className="text-sm text-slate-500">{L('Nobody usually works on this day. Open "Not working today" below to mark someone.', 'Hôm nay không ai có lịch làm. Mở "Không làm hôm nay" bên dưới để chấm cho ai đó.')}</p> : (
          <ul className="-mx-5 divide-y divide-slate-100">
            {working.map((p) => <DayRow key={p.id} p={p} date={date} mark={markOf(p)} save={save} clear={clear} lessons={lessonsOf(p)} cover={coverOf(p)} />)}
          </ul>
        )}
      </Card>

      {others.length > 0 && marks && (
        <div>
          <button type="button" className="btn-ghost text-sm" onClick={() => setShowOthers((v) => !v)}>
            {showOthers ? <ChevronLeft size={15} className="-rotate-90" /> : <ChevronRight size={15} />} {L('Not working today', 'Không làm hôm nay')} ({others.length})
          </button>
          {showOthers && (
            <Card className="mt-2">
              <ul className="-mx-5 divide-y divide-slate-100">
                {others.map((p) => <DayRow key={p.id} p={p} date={date} mark={markOf(p)} save={save} clear={clear} lessons={lessonsOf(p)} cover={coverOf(p)} />)}
              </ul>
            </Card>
          )}
        </div>
      )}
      <p className="text-xs text-slate-400">{L('Tap a mark again to take it off. Times are optional: type them, or tap the clock for the time now.', 'Bấm lại vào mục đã chọn để bỏ. Giờ không bắt buộc: nhập giờ, hoặc bấm đồng hồ để lấy giờ hiện tại.')}</p>
    </div>
  )
}

function DayRow({ p, date, mark, save, clear, lessons, cover }) {
  const { L, lang } = useW()
  const [noteOpen, setNoteOpen] = useState(false)
  const [draft, setDraft] = useState({})
  const st = STATUS_OF[mark?.status]
  const late = lateBy(p, mark)
  const val = (k) => (k in draft ? draft[k] : k === 'note' ? mark?.note || '' : timeValue(mark?.[k]))
  const commit = async (k) => {
    if (!(k in draft)) return
    const v = draft[k]
    setDraft((d) => { const n = { ...d }; delete n[k]; return n })
    if ((k === 'note' ? mark?.note || '' : timeValue(mark?.[k])) === v) return
    // What was typed comes back when it could not be saved.
    if (!(await save(p, date, mark, { [k]: v }))) setDraft((d) => ({ [k]: v, ...d }))
  }
  const stamp = (k) => save(p, date, mark, { [k]: nowTime() })
  const showNote = noteOpen || !!mark?.note
  const needCover = isAway(mark?.status) && lessons > 0
  const cc = cover ? coverCount(cover) : null
  return (
    <li className={`px-5 py-3 ${st ? st.stripe : ''}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Avatar src={p.photo || null} name={p.name} size={38} />
        <div className="min-w-0 flex-1 basis-40">
          <div className="truncate font-semibold text-slate-800">{staffName(p)}</div>
          <div className="truncate text-xs text-slate-500">
            {[jobLabel(p.job, lang), p.usual_in && `${timeValue(p.usual_in)}–${timeValue(p.usual_out) || '…'}`].filter(Boolean).join(' · ')}
            {late > 0 && <span className="ml-1.5 font-semibold text-amber-700">{L(`late ${late} min`, `trễ ${late} phút`)}</span>}
          </div>
        </div>
        <div className="grid basis-full grid-cols-4 gap-1 sm:flex sm:basis-auto sm:flex-wrap" role="group" aria-label={staffName(p)}>
          {STAFF_STATUSES.map((s) => {
            const on = mark?.status === s.key
            return (
              <button key={s.key} type="button" aria-pressed={on} title={on ? L('Tap to take the mark off', 'Bấm để bỏ') : L(STATUS_LONG[s.key][0], STATUS_LONG[s.key][1])}
                onClick={() => (on ? clear(p, date, mark) : save(p, date, mark, { status: s.key }))}
                className={`h-10 touch-manipulation rounded-lg border px-1.5 text-xs font-bold transition active:scale-95 sm:h-8 sm:min-w-[3.6rem] ${on ? s.on : 'border-slate-200 bg-white text-slate-500 hover:border-slate-400'}`}>
                {L(s.en, s.vi)}
              </button>
            )
          })}
        </div>
        <div className="flex items-center gap-1.5">
          {['time_in', 'time_out'].map((k) => (
            <div key={k} className="flex items-center">
              <input type="time" className="input w-[6.6rem] !px-2 !py-1 text-xs" aria-label={k === 'time_in' ? L('Time in', 'Giờ đến') : L('Time out', 'Giờ về')} title={k === 'time_in' ? L('Time in', 'Giờ đến') : L('Time out', 'Giờ về')}
                value={val(k)} onChange={(e) => setDraft((d) => ({ ...d, [k]: e.target.value }))} onBlur={() => commit(k)} />
              <button type="button" className="grid h-8 w-7 place-items-center rounded text-slate-400 hover:text-pra-blue" onClick={() => stamp(k)} title={L('The time now', 'Giờ hiện tại')} aria-label={L('The time now', 'Giờ hiện tại')}><Clock size={14} /></button>
            </div>
          ))}
          <button type="button" aria-pressed={showNote} className={`relative grid h-8 w-8 place-items-center rounded-lg ${showNote ? 'text-pra-blue' : 'text-slate-400 hover:text-slate-600'}`} onClick={() => setNoteOpen((v) => !v)} title={L('Note', 'Ghi chú')} aria-label={L('Note', 'Ghi chú')}>
            <MessageSquare size={16} />
            {mark?.note && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-pra-blue" />}
          </button>
        </div>
      </div>
      {showNote && (
        <input className="input mt-2 text-sm sm:ml-[50px] sm:w-[calc(100%-50px)]" placeholder={L('Note (why away, came back at…)', 'Ghi chú (lý do vắng, quay lại lúc…)')} value={val('note')}
          onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))} onBlur={() => commit('note')} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      )}
      {(needCover || cover) && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs sm:ml-[50px]">
          <Shuffle size={14} className="text-amber-600" />
          {cover
            ? <Link to={`/cover?date=${date}`} className={`font-semibold hover:underline ${cc.done < cc.total ? 'text-amber-700' : 'text-green-700'}`}>{L(`Cover: ${cc.done} of ${cc.total} covered`, `Dạy thay: đã có ${cc.done}/${cc.total}`)} <ArrowRight size={12} className="inline" /></Link>
            : <Link to={`/cover?date=${date}&absent=${encodeURIComponent(staffName(p))}`} className="font-semibold text-amber-700 hover:underline">{L(`${lessons} on the Schedule today: make a cover`, `${lessons} tiết/việc trên thời khóa biểu hôm nay: sắp xếp dạy thay`)} <ArrowRight size={12} className="inline" /></Link>}
        </div>
      )}
    </li>
  )
}

// ---------------- Month ----------------

function MonthView({ staff, month, setMonth }) {
  const { L, lang } = useW()
  const { calendar } = useData()
  const dates = useMemo(() => monthDates(month), [month])
  const { marks, error, put, drop } = useMarks(dates[0], dates.at(-1))
  const { save, clear } = useMarker({ put, drop })
  const [open, setOpen] = useState(null) // { p, date }
  const closed = useMemo(() => noClassDays(calendar), [calendar])
  // Everyone still working here, and anyone who has left but has marks this month.
  const people = staff.filter((p) => p.active !== false || dates.some((d) => marks?.[`${p.id}|${d}`]))
  const markOf = (p, d) => marks?.[`${p.id}|${d}`] || null
  const thisMonth = monthKey(today())

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-secondary px-2" onClick={() => setMonth(addMonths(month, -1))} aria-label={L('Month before', 'Tháng trước')}><ChevronLeft size={16} /></button>
        <span className="min-w-[9rem] text-center font-bold text-slate-800">{monthTitle(month, lang)}</span>
        <button type="button" className="btn-secondary px-2" onClick={() => setMonth(addMonths(month, 1))} aria-label={L('Month after', 'Tháng sau')}><ChevronRight size={16} /></button>
        {month !== thisMonth && <button type="button" className="btn-ghost text-xs" onClick={() => setMonth(thisMonth)}>{L('This month', 'Tháng này')}</button>}
        <div className="flex-1" />
        <Link to={`/print/staff-log?month=${month}`} className="btn-secondary"><Printer size={16} /> {L('Print / PDF', 'In / PDF')}</Link>
      </div>
      {error && <p className="text-sm text-red-600">{staffError(error, L)}</p>}
      {!marks ? <Spinner /> : (
        <div className="card overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 min-w-[9rem] bg-white px-3 py-2 text-left font-semibold text-slate-500">{L('Name', 'Họ tên')}</th>
                {dates.map((d) => {
                  const wk = isoWeekday(d) > 5
                  return (
                    <th key={d} className={`min-w-[2rem] px-0.5 py-1 text-center font-semibold ${wk ? 'bg-slate-100 text-slate-400' : closed.has(d) ? 'bg-slate-50 text-slate-400' : 'text-slate-500'} ${d === today() ? 'text-pra-blue' : ''}`}>
                      <div className="text-[10px] uppercase">{wdShort(d, lang)}</div>
                      <div className="text-[13px] text-slate-700">{Number(d.slice(8))}</div>
                    </th>
                  )
                })}
                {[['worked', L('Days', 'Công')], ['late', L('Late', 'Trễ')], ['leave', 'P'], ['sick', 'Ô'], ['unpaid', 'KL'], ['absent', 'V']].map(([k, label]) => (
                  <th key={k} className="border-l border-slate-200 px-2 py-1 text-right font-semibold text-slate-500" title={k in STATUS_LONG ? L(STATUS_LONG[k][0], STATUS_LONG[k][1]) : ''}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {people.map((p) => {
                const own = dates.map((d) => markOf(p, d)).filter(Boolean)
                const tot = monthTotals(p, own)
                return (
                  <tr key={p.id} className="border-t border-slate-100">
                    <td className="sticky left-0 z-10 bg-white px-3 py-1.5">
                      <div className="truncate font-semibold text-slate-800">{staffName(p)}</div>
                      <div className="truncate text-[11px] text-slate-400">{jobLabel(p.job, lang)}{p.active === false ? ` · ${L('left', 'đã nghỉ việc')}` : ''}</div>
                    </td>
                    {dates.map((d) => {
                      const m = markOf(p, d)
                      const s = STATUS_OF[m?.status]
                      const late = lateBy(p, m) > 0
                      const tint = isoWeekday(d) > 5 ? 'bg-slate-100/70' : closed.has(d) ? 'bg-slate-50' : !m && worksOn(p, d) && d < today() ? 'bg-amber-50/50' : ''
                      const tip = [longDay(d, lang), s && L(STATUS_LONG[s.key][0], STATUS_LONG[s.key][1]), m?.time_in && `${L('In', 'Đến')} ${timeValue(m.time_in)}`, m?.time_out && `${L('Out', 'Về')} ${timeValue(m.time_out)}`, late && L(`late ${lateBy(p, m)} min`, `trễ ${lateBy(p, m)} phút`), m?.note].filter(Boolean).join(' · ')
                      return (
                        <td key={d} className={`p-0 text-center ${tint}`}>
                          <button type="button" className={`relative h-9 w-full font-bold hover:bg-sky-50 ${s ? s.cell : 'text-slate-300'}`} title={tip} onClick={() => setOpen({ p, date: d })}>
                            {s ? s.code : '·'}
                            {late && <span className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-amber-500" />}
                            {m?.note && <span className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-pra-blue" />}
                          </button>
                        </td>
                      )
                    })}
                    <td className="border-l border-slate-200 px-2 text-right font-bold tabular-nums text-slate-800">{daysText(tot.worked, lang)}</td>
                    {['late', 'leave', 'sick', 'unpaid', 'absent'].map((k) => <td key={k} className={`px-2 text-right tabular-nums ${tot[k] ? 'font-semibold text-slate-700' : 'text-slate-300'}`}>{tot[k]}</td>)}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <Legend />
      {open && (
        <MarkModal p={open.p} date={open.date} mark={markOf(open.p, open.date)} onClose={() => setOpen(null)}
          save={(patch) => save(open.p, open.date, markOf(open.p, open.date), patch)}
          clear={async () => { if (await clear(open.p, open.date, markOf(open.p, open.date))) setOpen(null) }} />
      )}
    </div>
  )
}

function Legend() {
  const { L } = useW()
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
      {STAFF_STATUSES.map((s) => <span key={s.key}><b className={s.cell}>{s.code}</b> {L(STATUS_LONG[s.key][0], STATUS_LONG[s.key][1])}</span>)}
      <span><span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-amber-500 align-middle" />{L('late', 'đi trễ')}</span>
      <span><span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-pra-blue align-middle" />{L('note', 'có ghi chú')}</span>
      <span><span className="mr-1 inline-block h-3 w-3 rounded-sm bg-amber-50 align-middle ring-1 ring-amber-100" />{L('a working day not marked yet', 'ngày làm việc chưa chấm')}</span>
    </div>
  )
}

/** One person's day, from a cell of the month. */
function MarkModal({ p, date, mark, onClose, save, clear }) {
  const { L, lang } = useW()
  const [was] = useState({ status: mark?.status || 'in', time_in: timeValue(mark?.time_in), time_out: timeValue(mark?.time_out), note: mark?.note || '' })
  const [f, setF] = useState(was)
  const [busy, setBusy] = useState(false)
  // Only what was changed is saved, and the window stays open when it could not be.
  const go = async () => {
    const patch = Object.fromEntries(Object.entries(f).filter(([k, v]) => v !== was[k] || (k === 'status' && !mark)))
    setBusy(true)
    const ok = !Object.keys(patch).length || await save(patch)
    setBusy(false)
    if (ok) onClose()
  }
  return (
    <Modal open onClose={onClose} title={staffName(p)} subtitle={longDay(date, lang)}
      footer={<>
        {mark && <button type="button" className="btn-danger mr-auto" disabled={busy} onClick={clear}><Trash2 size={15} /> {L('Take the mark off', 'Bỏ chấm')}</button>}
        <button type="button" className="btn-secondary" onClick={onClose}>{L('Cancel', 'Hủy')}</button>
        <button type="button" className="btn-primary" disabled={busy} onClick={go}>{L('Save', 'Lưu')}</button>
      </>}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {STAFF_STATUSES.map((s) => (
            <button key={s.key} type="button" aria-pressed={f.status === s.key} onClick={() => setF({ ...f, status: s.key })}
              className={`h-10 rounded-lg border px-2 text-sm font-bold ${f.status === s.key ? s.on : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'}`}>
              <span className="mr-1 opacity-70">{s.code}</span> {L(s.en, s.vi)}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={L('Time in', 'Giờ đến')}><input type="time" className="input" value={f.time_in} onChange={(e) => setF({ ...f, time_in: e.target.value })} /></Field>
          <Field label={L('Time out', 'Giờ về')}><input type="time" className="input" value={f.time_out} onChange={(e) => setF({ ...f, time_out: e.target.value })} /></Field>
        </div>
        <Field label={L('Note', 'Ghi chú')}><TextInput value={f.note} onChange={(v) => setF({ ...f, note: v })} /></Field>
      </div>
    </Modal>
  )
}

// ---------------- People ----------------

function PeopleView({ staff, reload }) {
  const { L, lang } = useW()
  const { teachers, schedule } = useData()
  const [edit, setEdit] = useState(null)
  // The Birthday box waits for its column (supabase/updates-2026-12-23-birthday.sql).
  const birthdays = dbMode === 'local' || staff.some((p) => 'birthday' in p)
  // Photos wait for theirs (supabase/updates-2026-12-23-staff-photo.sql).
  const photos = dbMode === 'local' || staff.some((p) => 'photo' in p)
  const toast = useToast()
  const setPhoto = async (p, photo) => {
    try { await db.staff.patch(p.id, { photo }); toast(L(`Photo saved for ${staffName(p)}.`, `Đã lưu ảnh của ${staffName(p)}.`)); reload() } catch (e) { toast.error(staffError(e, L)) }
  }
  const days = (p) => (p.work_days?.length ? p.work_days : [1, 2, 3, 4, 5]).map((d) => DAY_NAMES[lang === 'vi' ? 'vi' : 'en'][d - 1]).join(' ')
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-primary" onClick={() => setEdit(blankPerson())}><UserPlus size={16} /> {L('Add a person', 'Thêm nhân viên')}</button>
        <p className="text-sm text-slate-500">{L('Teachers and the office are here by themselves. Add anyone else: the kitchen, cleaning, security.', 'Giáo viên và văn phòng tự có trong danh sách. Hãy thêm những người khác: nhà bếp, tạp vụ, bảo vệ.')}</p>
      </div>
      {!staff.length ? <Empty text={L('Nobody yet.', 'Chưa có ai.')} /> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-slate-200">
              <th className="th pl-5">{L('Name', 'Họ tên')}</th><th className="th">{L('Job', 'Công việc')}</th><th className="th">{L('Usual hours', 'Giờ làm thường lệ')}</th><th className="th">{L('Works on', 'Ngày làm')}</th><th className="th">{L('Login', 'Tài khoản')}</th><th className="th" />
            </tr></thead>
            <tbody>
              {staff.map((p) => (
                <tr key={p.id} className={`border-b border-slate-100 ${p.active === false ? 'text-slate-400' : ''}`}>
                  <td className="td pl-5 font-semibold">
                    <span className="flex items-center gap-3">
                      <StaffPhoto person={p} size={40} onPhoto={photos ? (photo) => setPhoto(p, photo) : null} />
                      <span className="min-w-0">{staffName(p)}{p.active === false && <span className="ml-2 chip bg-slate-100 text-slate-500">{L('left', 'đã nghỉ việc')}</span>}</span>
                    </span>
                  </td>
                  <td className="td">{jobLabel(p.job, lang) || <span className="text-amber-700">{L('not set', 'chưa ghi')}</span>}</td>
                  <td className="td tabular-nums">{p.usual_in ? `${timeValue(p.usual_in)}–${timeValue(p.usual_out) || '…'}` : ''}</td>
                  <td className="td text-xs">{days(p)}</td>
                  <td className="td text-xs text-slate-500">{p.email || ''}</td>
                  <td className="td text-right"><button type="button" className="btn-ghost px-2" onClick={() => setEdit(p)} aria-label={L('Change', 'Sửa')}><Pencil size={15} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {dbMode === 'local' && <p className="text-xs text-slate-400">{L('Offline mode: the list is kept in this browser only.', 'Chế độ ngoại tuyến: danh sách chỉ lưu trong trình duyệt này.')}</p>}
      {edit && <PersonModal person={edit} keeps={!!edit.id && comesBack(edit, { teachers, schedule, staff })} birthdays={birthdays} photos={photos} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload() }} />}
    </div>
  )
}

/** `keeps`: a teacher, the office or someone on the Schedule, whom The Current would put back: marked as left, never deleted. */
function PersonModal({ person, keeps = false, birthdays = false, photos = false, onClose, onSaved }) {
  const { L, lang } = useW()
  const toast = useToast()
  const [f, setF] = useState({ ...blankPerson(), ...person, usual_in: timeValue(person.usual_in), usual_out: timeValue(person.usual_out) })
  const [busy, setBusy] = useState(false)
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }))
  const toggleDay = (d) => setF((x) => ({ ...x, work_days: x.work_days.includes(d) ? x.work_days.filter((y) => y !== d) : [...x.work_days, d] }))
  const save = async () => {
    if (!String(f.name || '').trim()) { toast.error(L('Type the name.', 'Hãy nhập họ tên.')); return }
    setBusy(true)
    try {
      // Someone already on the list: only what was changed here, so a photo or birthday a colleague added meanwhile stays.
      const next = cleanPerson(f)
      const before = cleanPerson({ ...blankPerson(), ...person, usual_in: timeValue(person.usual_in), usual_out: timeValue(person.usual_out) })
      const changed = Object.fromEntries(Object.entries(next).filter(([k, v]) => k !== 'id' && JSON.stringify(v ?? null) !== JSON.stringify(before[k] ?? null)))
      if (!person.id) await db.staff.save(next)
      else if (Object.keys(changed).length) await db.staff.patch(person.id, changed)
      toast(L('Saved.', 'Đã lưu.')); onSaved()
    } catch (e) { toast.error(staffError(e, L)); setBusy(false) }
  }
  const remove = async () => {
    if (!confirm(L(`Delete ${staffName(f)} and every day marked for them? To keep their days, untick "Still working here" instead.`, `Xóa ${staffName(f)} và mọi ngày đã chấm của người này? Muốn giữ lại các ngày đã chấm, hãy bỏ chọn "Vẫn đang làm việc" thay vì xóa.`))) return
    setBusy(true)
    try { await db.staff.remove(f.id); onSaved() } catch (e) { toast.error(staffError(e, L)); setBusy(false) }
  }
  return (
    <Modal open onClose={onClose} title={person.id ? staffName(person) : L('Add a person', 'Thêm nhân viên')}
      footer={<>
        {person.id && !keeps && <button type="button" className="btn-danger mr-auto" disabled={busy} onClick={remove}><Trash2 size={15} /> {L('Delete', 'Xóa')}</button>}
        <button type="button" className="btn-secondary" onClick={onClose}>{L('Cancel', 'Hủy')}</button>
        <button type="button" className="btn-primary" disabled={busy} onClick={save}>{L('Save', 'Lưu')}</button>
      </>}>
      <div className="space-y-4">
        {photos && (
          <div className="flex items-center gap-2">
            <StaffPhoto person={f} size={72} label onPhoto={set('photo')} />
            {f.photo && <button type="button" className="btn-ghost !py-1.5 text-xs" onClick={() => set('photo')(null)}>{L('Remove', 'Xóa ảnh')}</button>}
          </div>
        )}
        <div className="grid grid-cols-[6rem_1fr] gap-3">
          <Field label={L('Title', 'Danh xưng')}>
            <select className="input" value={f.title || ''} onChange={(e) => set('title')(e.target.value)}>
              {TITLES.map((x) => <option key={x} value={x}>{x || L('(none)', '(không)')}</option>)}
            </select>
          </Field>
          <Field label={L('Name', 'Tên')} hint={L('As people say it: "Vi", "Thắm V". With the title it should match the Schedule.', 'Tên thường gọi: "Vi", "Thắm V". Cùng với danh xưng, tên nên khớp với thời khóa biểu.')}><TextInput value={f.name} onChange={set('name')} autoFocus={!person.id} /></Field>
        </div>
        <Field label={L('Job', 'Công việc')}>
          <input className="input" list="staff-jobs" value={f.job || ''} onChange={(e) => set('job')(e.target.value)} placeholder={L('Teacher, Teaching assistant, Kitchen…', 'Giáo viên, Trợ giảng, Nhà bếp…')} />
          <datalist id="staff-jobs">{JOBS.map(([en, vi]) => <option key={en} value={lang === 'vi' ? vi : en} />)}</datalist>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={L('Usual start', 'Giờ bắt đầu')}><input type="time" className="input" value={f.usual_in} onChange={(e) => set('usual_in')(e.target.value)} /></Field>
          <Field label={L('Usual finish', 'Giờ kết thúc')}><input type="time" className="input" value={f.usual_out} onChange={(e) => set('usual_out')(e.target.value)} /></Field>
        </div>
        <Field label={L('Works on', 'Ngày làm việc')} hint={L('A time in after the usual start counts as late.', 'Giờ đến sau giờ bắt đầu được tính là đi trễ.')}>
          <div className="flex flex-wrap gap-1">
            {[1, 2, 3, 4, 5, 6, 7].map((d) => (
              <button key={d} type="button" aria-pressed={f.work_days.includes(d)} onClick={() => toggleDay(d)}
                className={`h-9 min-w-[3rem] rounded-lg border px-2 text-sm font-semibold ${f.work_days.includes(d) ? 'border-slate-800 bg-slate-800 text-white' : 'border-slate-200 bg-white text-slate-500'}`}>
                {DAY_NAMES[lang === 'vi' ? 'vi' : 'en'][d - 1]}
              </button>
            ))}
          </div>
        </Field>
        <div className={birthdays ? 'grid gap-3 sm:grid-cols-[1fr_11rem]' : ''}>
          <Field label={L('Login email (if they have one)', 'Email đăng nhập (nếu có)')}><TextInput value={f.email || ''} onChange={set('email')} type="email" /></Field>
          {birthdays && <Field label={L('Birthday', 'Ngày sinh')}><TextInput type="date" value={f.birthday || ''} onChange={set('birthday')} /></Field>}
        </div>
        <Field label={L('Note', 'Ghi chú')}><TextArea rows={2} value={f.note || ''} onChange={set('note')} /></Field>
        <div>
          <Checkbox checked={f.active !== false} onChange={(v) => set('active')(v)} label={L('Still working here', 'Vẫn đang làm việc')} />
          {person.id && <p className="mt-1 text-xs text-slate-500">{L('Untick it when someone leaves. Their days are kept.', 'Bỏ chọn khi nhân viên nghỉ việc. Các ngày đã chấm vẫn được giữ.')}</p>}
        </div>
      </div>
    </Modal>
  )
}
