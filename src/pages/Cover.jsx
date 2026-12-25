import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Plus, Printer, Copy, Trash2, AlertTriangle, CornerDownRight, X, RefreshCw, CalendarPlus, Check, Shuffle } from 'lucide-react'
import { db } from '../lib/db'
import { useData } from '../lib/DataContext'
import { useAuth } from '../lib/AuthContext'
import { useToast } from '../lib/toast'
import { sameContent, sameTeacher, teacherDay } from '../lib/schedule'
import { noClassDays } from '../lib/studentDates'
import {
  dayIndexOf, slotsFor, mergeSlots, pruneKnocks, sortSlots, coverPeople, awayOn, choicesAt, coverIssues, handOnSlots, coverCount,
  slotTitle, coverHeading, copyCovers, cleanCover, canEditCovers, partOfDay, badPart, coverConflict, outOfDate, coverMarks,
} from '../lib/cover'
import { useW, today, addDays, longDay, shortDay, staffName, isAway, markPatch, timeValue, STAFF_STATUSES, staffTablesMissing, staffError, SETUP_FILE } from '../lib/staffLog'
import { Card, Empty, Field, Modal, PageHeader, Spinner, TextInput } from '../components/ui'
import { useLeaveGuard } from '../lib/useLeaveGuard'

// Cover for an absent teacher. Pick the day and who is away: their lessons,
// homeroom and duties that day come from the Schedule, and each one gets
// someone to cover it. The choices show who is free then; picking someone who
// teaches at that time offers to hand their lesson on too. Everyone on staff
// sees the covers here and on Home; the office and the head make them.

const NONE = '__none'
const OTHER = '__other'
const keyOf = (c) => c.id || c.draftId

export default function Cover() {
  const { L, lang } = useW()
  const { schedule, calendar } = useData()
  const closedDays = useMemo(() => noClassDays(calendar), [calendar])
  const auth = useAuth()
  const canEdit = canEditCovers(auth)
  const [params, setParams] = useSearchParams()
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get('date') || '') ? params.get('date') : today()
  const setDate = (d) => setParams((p) => { const n = new URLSearchParams(p); n.delete('absent'); if (d === today()) n.delete('date'); else n.set('date', d); return n }, { replace: true })

  // Covers from a month ago to two months ahead, and the chosen day's if it is outside that.
  const from = date < addDays(today(), -31) ? date : addDays(today(), -31)
  const to = date > addDays(today(), 62) ? date : addDays(today(), 62)
  const [loaded, setLoaded] = useState({ key: '', covers: null, error: null })
  const [tick, setTick] = useState(0)
  const key = `${from}|${to}`
  useEffect(() => {
    let alive = true
    db.covers.between(from, to).then((list) => alive && setLoaded({ key, covers: list || [], error: null }), (e) => alive && setLoaded((l) => (l.key === key && !l.error ? l : { key, covers: [], error: e })))
    return () => { alive = false }
  }, [from, to, key, tick])
  // While they are read again after a save (or if that fails), the ones on screen stay.
  const covers = loaded.key === key ? loaded.covers : null
  const reload = () => setTick((n) => n + 1)

  // The office's staff list and that day's marks (the head and the office only; others get none).
  const [staff, setStaff] = useState([])
  useEffect(() => {
    if (!canEdit) return undefined
    let alive = true
    db.staff.list().then((rows) => alive && setStaff(rows || []), () => alive && setStaff([]))
    return () => { alive = false }
  }, [canEdit])
  const [day, setDay] = useState({ date: '', marks: [], bookings: [], logReady: false, bookingsReady: false })
  useEffect(() => {
    let alive = true
    Promise.all([
      canEdit ? db.staff.days.between(date, date).then((m) => ({ m, ok: true }), () => ({ m: [], ok: false })) : Promise.resolve({ m: [], ok: false }),
      db.roomBookings.between(date, date).then((b) => b || [], () => null),
    ]).then(([{ m, ok }, bookings]) => alive && setDay({ date, marks: m || [], bookings: bookings || [], logReady: ok, bookingsReady: !!bookings }))
    return () => { alive = false }
  }, [date, canEdit, tick])
  const dayData = day.date === date ? day : { marks: [], bookings: [], logReady: false, bookingsReady: false }

  // New covers not saved yet, by date.
  const [drafts, setDrafts] = useState([])
  // Changes not saved yet, by cover. Kept here so that saving one cover, or looking at another day, does not
  // lose the changes on another, and so that each cover knows who has just been chosen on the others.
  const [edits, setEdits] = useState({})
  const setEdit = (k, c) => setEdits((all) => { const next = { ...all }; const v = typeof c === 'function' ? c(all[k]) : c; if (v) next[k] = v; else delete next[k]; return next })
  useLeaveGuard(drafts.length > 0 || Object.keys(edits).length > 0, L('Some cover here is not saved. Leave this page and lose it?', 'Có lịch dạy thay chưa lưu. Rời trang này và bỏ các thay đổi?'))
  const [picking, setPicking] = useState(false)
  const absentParam = params.get('absent') || ''
  const [handled, setHandled] = useState('')
  const people = useMemo(() => coverPeople(schedule, staff), [schedule, staff])

  const ofDate = (covers || []).filter((c) => c.on_date === date)
  const draftsOfDate = drafts.filter((c) => c.on_date === date)
  const startCover = async (absent, d = date, base = null) => {
    const has = (list) => list.some((c) => c.on_date === d && sameTeacher(c.absent, absent))
    if (has(covers || []) || has(drafts)) return
    const [from_time, to_time] = [base?.from_time || '', base?.to_time || '']
    // That day's room bookings, which may not be loaded: another day's, or the page has just opened.
    const bookings = day.date === d ? day.bookings : (await db.roomBookings.between(d, d).catch(() => [])) || []
    const fresh = slotsFor(schedule, absent, d, { bookings, from_time, to_time })
    const slots = base ? mergeSlots(fresh, base.slots, { schedule, date: d, bookings }).slots : fresh
    setDrafts((list) => (has(list) ? list : [...list, { draftId: `${d}|${absent}|${Date.now()}`, on_date: d, absent, from_time, to_time, note: base?.note || '', slots }]))
  }
  // From the staff log's link: "make a cover" for someone marked away.
  if (canEdit && absentParam && covers && schedule && handled !== `${date}|${absentParam}`) {
    setHandled(`${date}|${absentParam}`)
    startCover(absentParam)
  }

  const upcoming = (covers || []).filter((c) => c.on_date >= today()).sort((a, b) => a.on_date.localeCompare(b.on_date))
  const dayCovers = [...ofDate, ...draftsOfDate]
  const missing = loaded.error && staffTablesMissing(loaded.error)
  const toast = useToast()
  // What is copied and printed is what was saved.
  const dayUnsaved = dayCovers.some((c) => !c.id || edits[keyOf(c)])
  const unsaved = () => {
    if (!dayUnsaved) return false
    toast.error(L('Save the changes first: they are not in the copy or on the printout yet.', 'Hãy lưu thay đổi trước: bản sao chép và bản in chưa có những thay đổi này.'))
    return true
  }
  const saved = (c, sent, row) => {
    setLoaded((l) => ({ ...l, covers: [...(l.covers || []).filter((x) => x.id !== row.id), row] }))
    // Anything changed while it was saving stays, as a change to the saved cover.
    setEdits((all) => { const next = { ...all }; const later = next[keyOf(c)]; delete next[keyOf(c)]; if (later && later !== sent) next[row.id] = { ...later, id: row.id, updated_at: row.updated_at }; return next })
    if (c.draftId) setDrafts((l) => l.filter((x) => x.draftId !== c.draftId))
    reload()
  }
  const removed = (c) => {
    if (c.id) { setLoaded((l) => ({ ...l, covers: (l.covers || []).filter((x) => x.id !== c.id) })); reload() } else setDrafts((l) => l.filter((x) => x.draftId !== c.draftId))
    setEdit(keyOf(c), null)
  }
  const copy = async () => {
    if (unsaved()) return
    try { await copyCovers(ofDate, L, lang); toast(L('Copied. Paste it into an email or a chat.', 'Đã sao chép. Dán vào email hoặc tin nhắn.')) } catch { toast.error(L('The browser did not allow copying.', 'Trình duyệt không cho sao chép.')) }
  }

  return (
    <div className="space-y-5">
      <PageHeader title={L('Cover', 'Dạy thay')} subtitle={L('When a teacher is away: who covers each lesson, homeroom and duty that day.', 'Khi giáo viên vắng: ai dạy thay từng tiết, giờ sinh hoạt và ca trực trong ngày.')} />

      {missing ? (
        <Card title={L('Not set up yet', 'Chưa cài đặt')}><p className="text-sm text-slate-600">{L(`Cover needs its table in the database: Bowen runs ${SETUP_FILE} in Supabase > SQL Editor once.`, `Dạy thay cần bảng dữ liệu riêng: Bowen chạy ${SETUP_FILE} trong Supabase > SQL Editor một lần.`)}</p></Card>
      ) : loaded.error ? <p className="text-sm text-red-600">{staffError(loaded.error, L)}</p> : !covers ? <Spinner /> : (
        <div className="grid gap-5 xl:grid-cols-[16rem_minmax(0,1fr)]">
          <aside className="space-y-2">
            <h2 className="label">{L('Coming up', 'Sắp tới')}</h2>
            {!upcoming.length ? <p className="text-sm text-slate-400">{L('No cover coming up.', 'Chưa có lịch dạy thay nào sắp tới.')}</p> : (
              <ul className="space-y-1.5">
                {upcoming.map((c) => {
                  const n = coverCount(c)
                  return (
                    <li key={c.id}>
                      <button type="button" onClick={() => setDate(c.on_date)} className={`card flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:border-pra-blue ${c.on_date === date ? 'border-pra-blue ring-1 ring-pra-blue' : ''}`}>
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs font-semibold text-slate-500">{shortDay(c.on_date, lang)}</span>
                          <span className="block truncate font-semibold text-slate-800">{c.absent}</span>
                        </span>
                        <span className={`chip ${n.done < n.total ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'}`}>{n.done}/{n.total}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </aside>

          <section className="min-w-0 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className="btn-secondary px-2" onClick={() => setDate(addDays(date, -1))} aria-label={L('Day before', 'Hôm trước')}><ChevronLeft size={16} /></button>
              <input type="date" className="input w-auto" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
              <button type="button" className="btn-secondary px-2" onClick={() => setDate(addDays(date, 1))} aria-label={L('Day after', 'Hôm sau')}><ChevronRight size={16} /></button>
              {date !== today() && <button type="button" className="btn-ghost text-xs" onClick={() => setDate(today())}>{L('Today', 'Hôm nay')}</button>}
              {date !== addDays(today(), 1) && <button type="button" className="btn-ghost text-xs" onClick={() => setDate(addDays(today(), 1))}>{L('Tomorrow', 'Ngày mai')}</button>}
              <span className="ml-1 font-bold text-slate-800">{longDay(date, lang)}</span>
              <div className="flex-1" />
              {ofDate.length > 0 && <button type="button" className="btn-secondary" onClick={copy}><Copy size={15} /> {L('Copy for email', 'Sao chép để gửi email')}</button>}
              {ofDate.length > 0 && <Link to={`/print/cover?date=${date}`} className="btn-secondary" data-asks-itself={dayUnsaved ? '' : undefined} onClick={(e) => { if (unsaved()) e.preventDefault() }}><Printer size={15} /> {L('Print', 'In')}</Link>}
            </div>

            {dayIndexOf(date) < 0 && <p className="text-sm text-slate-500">{L('A weekend day: nothing on the Schedule.', 'Cuối tuần: thời khóa biểu không có tiết nào.')}</p>}
            {dayIndexOf(date) >= 0 && closedDays.has(date) && <p className="text-sm text-amber-700">{L('No classes on this day (closed on the academic calendar).', 'Ngày này không có lớp (ngày nghỉ theo lịch năm học).')}</p>}

            {dayCovers.map((c) => (canEdit
              ? <CoverEditor key={keyOf(c)} cover={c} edit={edits[keyOf(c)] || null} onEdit={(next) => setEdit(keyOf(c), next)} schedule={schedule} closedDays={closedDays} people={people}
                  others={dayCovers.filter((x) => x !== c).map((x) => edits[keyOf(x)] || x)} staff={staff} marks={dayData.marks} logReady={dayData.logReady} bookings={dayData.bookings} bookingsReady={dayData.bookingsReady}
                  onSaved={(sent, row) => saved(c, sent, row)} onRemoved={() => removed(c)} onReload={reload}
                  onCopyTo={(d, now) => { startCover(c.absent, d, now); setDate(d) }} />
              : <CoverView key={c.id} cover={c} me={auth.me} />))}

            {!dayCovers.length && <Empty text={L('Nobody is away on this day.', 'Không ai vắng trong ngày này.')} />}

            {canEdit && dayIndexOf(date) >= 0 && (picking
              ? <AbsentPicker date={date} schedule={schedule} people={people} taken={dayCovers.map((c) => c.absent)} away={awayOn(date, { staff, marks: dayData.marks })}
                  onPick={(name) => { setPicking(false); startCover(name) }} onCancel={() => setPicking(false)} />
              : <button type="button" className="btn-primary" onClick={() => setPicking(true)}><Plus size={16} /> {dayCovers.length ? L('Someone else is away this day…', 'Thêm người vắng khác trong ngày…') : L('Someone is away this day…', 'Có người vắng trong ngày này…')}</button>)}
          </section>
        </div>
      )}
    </div>
  )
}

/** Who is away: the people on the Schedule, those with lessons that day first, or a name typed in. */
function AbsentPicker({ date, schedule, people, taken, away, onPick, onCancel }) {
  const { L } = useW()
  const [other, setOther] = useState('')
  const day = dayIndexOf(date)
  const count = (n) => (schedule && day >= 0 ? teacherDay(schedule, n, day).length : 0)
  const list = people.filter((n) => !taken.some((t) => sameTeacher(t, n))).map((n) => ({ n, c: count(n), log: away.find((a) => sameTeacher(a.name, n)) }))
    .sort((a, b) => (b.log ? 1 : 0) - (a.log ? 1 : 0) || (b.c > 0) - (a.c > 0) || a.n.localeCompare(b.n))
  return (
    <Card title={L('Who is away?', 'Ai vắng?')} actions={<button type="button" className="btn-ghost px-2" onClick={onCancel} aria-label={L('Cancel', 'Hủy')}><X size={16} /></button>}>
      <div className="flex flex-wrap gap-1.5">
        {list.map(({ n, c, log }) => (
          <button key={n} type="button" onClick={() => onPick(n)} className={`rounded-lg border px-3 py-1.5 text-sm font-semibold hover:border-pra-blue ${log ? 'border-amber-300 bg-amber-50 text-amber-900' : c ? 'border-slate-300 bg-white text-slate-800' : 'border-slate-200 bg-white text-slate-400'}`}
            title={log ? L('Marked away on the staff log', 'Đã chấm vắng trong chấm công') : ''}>
            {n} <span className="text-xs font-normal opacity-70">{c ? `· ${c}` : ''}</span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-400">{L('The number is what they have on the Schedule that day. Amber: marked away on the staff log.', 'Con số là số tiết/việc của người đó trên thời khóa biểu trong ngày. Màu vàng: đã chấm vắng trong chấm công.')}</p>
      <div className="mt-3 flex gap-2">
        <input className="input max-w-xs" placeholder={L('Or type a name, e.g. Ms. Vi', 'Hoặc nhập tên, ví dụ Ms. Vi')} value={other} onChange={(e) => setOther(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && other.trim() && onPick(other.trim())} />
        <button type="button" className="btn-secondary" disabled={!other.trim()} onClick={() => onPick(other.trim())}>{L('Use this name', 'Dùng tên này')}</button>
      </div>
    </Card>
  )
}

/** The office's and the head's view of one cover: pick who covers each slot, save. `edit` is the cover with its changes, or null. */
function CoverEditor({ cover, edit, onEdit, schedule, closedDays, people, others, staff, marks, logReady, bookings, bookingsReady, onSaved, onRemoved, onReload, onCopyTo }) {
  const { L, lang } = useW()
  const toast = useToast()
  const { refresh } = useData()
  const c = useMemo(() => edit || { ...cover, from_time: timeValue(cover.from_time), to_time: timeValue(cover.to_time), slots: sortSlots(cover.slots || []) }, [cover, edit])
  const dirty = !cover.id || !!edit
  const [busy, setBusy] = useState(false)
  const [copyOpen, setCopyOpen] = useState(false)
  const person = staff.find((p) => sameTeacher(staffName(p), c.absent)) || null
  const logMark = person ? marks.find((m) => m.staff_id === person.id) || null : null
  const offered = coverMarks(c)
  const markAs = offered.some((s) => s.key === c.markAs) ? c.markAs : '' // the staff log mark to set on saving
  const change = onEdit
  const setSlot = (id, patch) => change({ ...c, slots: pruneKnocks(c.slots.map((s) => (s.id === id ? { ...s, ...patch } : s))) })
  const away = awayOn(c.on_date, { covers: others, staff, marks })
  const issues = coverIssues(schedule, c, { others, away })
  const n = coverCount(c)
  // Not until that day's bookings are read: a lesson one of them moves would look changed.
  const changed = useMemo(() => bookingsReady && outOfDate(c, schedule, { bookings, today: today() }), [c, schedule, bookings, bookingsReady])

  const pickCover = (slot, value) => {
    const name = value === NONE || value === OTHER ? '' : value
    // Lessons handed on by someone no longer covering this slot go (pruneKnocks).
    setSlot(slot.id, { cover: name, none: value === NONE, other: value === OTHER })
  }
  const handOn = (slot, items) => {
    const add = handOnSlots(schedule, slot, items, { date: c.on_date, bookings }).filter((k) => !c.slots.some((s) => s.id === k.id))
    change({ ...c, slots: sortSlots([...c.slots, ...add]) })
  }
  const setPart = (patch) => {
    const next = { ...c, ...patch }
    // Not while the end is before the start: every lesson, with who covers it, would come off.
    if (badPart(next)) { change(next); return }
    const { slots, dropped } = mergeSlots(slotsFor(schedule, c.absent, c.on_date, { bookings, from_time: next.from_time, to_time: next.to_time }), c.slots)
    if (dropped.length) toast(L(`${dropped.length} with a cover chosen are outside these times and were taken off.`, `${dropped.length} mục đã có người dạy thay nằm ngoài khung giờ này nên đã được bỏ ra.`))
    change({ ...next, slots })
  }
  const badTimes = () => toast.error(L('The part of the day must end after it starts.', 'Giờ kết thúc phải sau giờ bắt đầu.'))
  const fromSchedule = async () => {
    if (badPart(c)) { badTimes(); return }
    setBusy(true)
    try {
      // As they are now, not as this page loaded them: a colleague may have changed the timetable or booked a room since.
      const [now, booked] = await Promise.all([db.getSchedule(), db.roomBookings.between(c.on_date, c.on_date).catch(() => bookings)])
      const again = (x) => mergeSlots(slotsFor(now, x.absent, x.on_date, { bookings: booked || [], from_time: x.from_time, to_time: x.to_time }), x.slots, { schedule: now, date: x.on_date, bookings: booked || [] })
      const { dropped } = again(c)
      onEdit((cur) => ({ ...(cur || c), slots: again(cur || c).slots }))
      if (!sameContent(now, schedule)) refresh(true)
      if (!sameContent(booked, bookings)) onReload()
      toast(dropped.length ? L(`Made again from the Schedule. ${dropped.length} no longer on it were taken off.`, `Đã lấy lại từ thời khóa biểu. ${dropped.length} mục không còn trên đó đã được bỏ ra.`) : L('Made again from the Schedule.', 'Đã lấy lại từ thời khóa biểu.'))
    } catch (e) { toast.error(staffError(e, L)) }
    setBusy(false)
  }

  /** Whether to save although someone else has changed, deleted or already made this cover. */
  const saveOver = ({ why, row }) => {
    const who = (row?.updated_by || '').split('@')[0]
    const by = who ? L(` (${who})`, ` (${who})`) : ''
    return confirm(why === 'changed' ? L(`Someone else${by} changed this cover while you had it open. Save yours in place of theirs?`, `Người khác${by} đã sửa lịch dạy thay này trong lúc bạn đang mở. Lưu bản của bạn thay cho bản đó?`)
      : why === 'deleted' ? L('Someone else deleted this cover while you had it open. Save it again?', 'Người khác đã xóa lịch dạy thay này trong lúc bạn đang mở. Lưu lại?')
        : L(`There is already a cover for ${c.absent} on this day${by}. Save yours in its place?`, `Ngày này đã có lịch dạy thay cho ${c.absent}${by}. Lưu bản của bạn thay cho bản đó?`))
  }
  const save = async () => {
    if (badPart(c)) { badTimes(); return }
    setBusy(true)
    try {
      const other = coverConflict(c, await db.covers.between(c.on_date, c.on_date))
      if (other && !saveOver(other)) { onReload(); setBusy(false); return }
      const row = await db.covers.save(cleanCover({ ...c, id: other?.row?.id || c.id, slots: c.slots.map((s) => { const r = { ...s }; delete r.other; return r }) }))
      if (markAs && person && logReady && !(logMark && isAway(logMark.status))) {
        await db.staff.days.mark([markPatch(person.id, c.on_date, { status: markAs })]).catch((e) => toast.error(staffError(e, L)))
      }
      toast(L('Cover saved. Everyone on staff can see it, and those covering see it on Home.', 'Đã lưu. Mọi nhân viên đều xem được, và người dạy thay thấy trên Trang chủ.'))
      onSaved(c, row)
    } catch (e) { toast.error(staffError(e, L)) }
    setBusy(false)
  }
  const remove = async () => {
    if (!c.id) { onRemoved(); return }
    if (!confirm(L(`Delete the cover for ${c.absent} on ${longDay(c.on_date, lang)}?`, `Xóa lịch dạy thay cho ${c.absent} ngày ${longDay(c.on_date, lang)}?`))) return
    try { await db.covers.remove(c.id); onRemoved() } catch (e) { toast.error(staffError(e, L)) }
  }

  return (
    <Card className={dirty ? 'ring-2 ring-amber-200' : ''}
      title={<span className="flex items-center gap-2"><Shuffle size={16} className="text-amber-600" />{L(`${c.absent} away`, `${c.absent} vắng`)}</span>}
      subtitle={c.id ? '' : L('Not saved yet', 'Chưa lưu')}
      actions={<span className={`chip ${n.done < n.total ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'}`}>{L(`${n.done} of ${n.total} covered`, `Đã có ${n.done}/${n.total}`)}</span>}>
      {changed && (
        <p className="mb-4 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          <AlertTriangle size={16} className="mt-0.5 flex-none" />
          {L('This cover no longer matches the Schedule: a lesson, a class or a room has changed. Press "From the Schedule again" below, check who covers what, then save.', 'Lịch dạy thay này không còn khớp với thời khóa biểu: có tiết, lớp hoặc phòng đã đổi. Bấm "Lấy lại từ thời khóa biểu" bên dưới, kiểm tra người dạy thay rồi lưu.')}
        </p>
      )}
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Field label={L('Away', 'Vắng')}>
          <div className="flex items-center gap-1.5">
            <select className="input w-auto" value={partOfDay(c) ? 'part' : 'all'} onChange={(e) => setPart(e.target.value === 'all' ? { from_time: '', to_time: '' } : { from_time: c.from_time || '08:00', to_time: c.to_time || '12:25' })}>
              <option value="all">{L('All day', 'Cả ngày')}</option>
              <option value="part">{L('Part of the day', 'Một phần ngày')}</option>
            </select>
            {partOfDay(c) && <>
              {/* Read when the box is left: half a time ("1" of "15:15") would take off every lesson and who covers it. */}
              <input type="time" key={`from-${c.from_time}`} className="input w-[6.5rem]" defaultValue={c.from_time} onBlur={(e) => e.target.value !== c.from_time && setPart({ from_time: e.target.value })} aria-label={L('From', 'Từ')} />
              <span className="text-slate-400">–</span>
              <input type="time" key={`to-${c.to_time}`} className={`input w-[6.5rem] ${badPart(c) ? '!border-red-400' : ''}`} defaultValue={c.to_time} onBlur={(e) => e.target.value !== c.to_time && setPart({ to_time: e.target.value })} aria-label={L('To', 'Đến')} />
            </>}
          </div>
        </Field>
        <Field label={L('Note for the people covering (everyone on staff sees it)', 'Ghi chú cho người dạy thay (mọi nhân viên đều xem được)')} className="min-w-[16rem] flex-1">
          <TextInput value={c.note || ''} onChange={(v) => change({ ...c, note: v })} placeholder={L('e.g. Mr. David will send the lesson plans.', 'Ví dụ: Mr. David sẽ gửi giáo án.')} />
        </Field>
      </div>

      {!c.slots.length ? (
        <p className="text-sm text-slate-500">{L(`${c.absent} has nothing on the Schedule ${partOfDay(c) ? 'at these times' : 'this day'}. Nothing to cover.`, `${c.absent} không có tiết/việc nào trên thời khóa biểu ${partOfDay(c) ? 'trong khung giờ này' : 'trong ngày'}. Không cần dạy thay.`)}</p>
      ) : (
        <ul className="-mx-5 divide-y divide-slate-100 border-y border-slate-100">
          {c.slots.map((s) => (
            <SlotRow key={s.id} slot={s} cover={c} schedule={schedule} people={people} others={others} away={away} issue={issues[s.id] || {}}
              onPick={(v) => pickCover(s, v)} onType={(v) => setSlot(s.id, { cover: v, other: true })} onNote={(v) => setSlot(s.id, { note: v })}
              onHandOn={(items) => handOn(s, items)} onRemove={() => change({ ...c, slots: pruneKnocks(c.slots.filter((k) => k.id !== s.id)) })} />
          ))}
        </ul>
      )}

      {logReady && !(logMark && isAway(logMark.status)) && (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          {person ? <>
            <span className="text-slate-600">{L('On saving, mark on the staff log as', 'Khi lưu, chấm công là')}</span>
            <select className="input w-auto !py-1" value={markAs} onChange={(e) => change({ ...c, markAs: e.target.value })}>
              <option value="">{L('— not now —', '— chưa chấm —')}</option>
              {offered.map((s) => <option key={s.key} value={s.key}>{L(s.en, s.vi)}</option>)}
            </select>
          </> : <span className="text-xs text-slate-400">{L(`${c.absent} is not on the staff log, so nothing is marked there.`, `${c.absent} không có trong danh sách chấm công nên không chấm.`)}</span>}
        </div>
      )}
      {logMark && (isAway(logMark.status) || logMark.status === 'half') && <p className="mt-3 text-xs text-slate-500">{L('Staff log', 'Chấm công')}: {L(STAFF_STATUSES.find((s) => s.key === logMark.status)?.en, STAFF_STATUSES.find((s) => s.key === logMark.status)?.vi)}</p>}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" className="btn-primary" disabled={busy || !dirty} onClick={save}><Check size={16} /> {L('Save', 'Lưu')}</button>
        {c.id && <button type="button" className="btn-secondary" onClick={() => setCopyOpen(true)}><CalendarPlus size={15} /> {L('Also away another day…', 'Vắng thêm ngày khác…')}</button>}
        {c.id && dirty && <button type="button" className="btn-ghost text-xs" disabled={busy} onClick={() => onEdit(null)}>{L('Undo the changes', 'Bỏ các thay đổi')}</button>}
        <button type="button" className="btn-ghost text-xs" disabled={busy} onClick={fromSchedule} title={L('Take the lessons from the Schedule again, keeping who covers what', 'Lấy lại các tiết từ thời khóa biểu, giữ người dạy thay đã chọn')}><RefreshCw size={14} /> {L('From the Schedule again', 'Lấy lại từ thời khóa biểu')}</button>
        <div className="flex-1" />
        <button type="button" className="btn-danger" onClick={remove}><Trash2 size={15} /> {c.id ? L('Delete', 'Xóa') : L('Discard', 'Bỏ')}</button>
      </div>
      {copyOpen && <CopyToModal cover={c} closedDays={closedDays} onClose={() => setCopyOpen(false)} onPick={(d) => { setCopyOpen(false); onCopyTo(d, c) }} />}
    </Card>
  )
}

function SlotRow({ slot: s, cover, schedule, people, others, away, issue, onPick, onType, onNote, onHandOn, onRemove }) {
  const { L } = useW()
  const choices = useMemo(() => choicesAt(schedule, people, { date: cover.on_date, slot: s, cover, others, away }), [schedule, people, cover, s, others, away])
  const typed = !!s.cover && !people.some((n) => n === s.cover)
  const value = s.none ? NONE : s.other || typed ? OTHER : s.cover || ''
  const what = (x) => [x.s?.replace(/^Duty:\s*/i, L('Duty: ', 'Trực: ')), (x.classes || []).join(', ')].filter(Boolean).join(' · ')
  const label = (x) => {
    if (x.away) return `${x.name} · ${L('away', 'vắng')}`
    if (x.busy.length) return `${x.name} · ${what(x.busy[0])}`
    if (x.covering.length) return `${x.name} · ${L('covering', 'đang dạy thay')} ${x.covering[0].what}`
    return `${x.name}${x.load ? ` · ${L(`${x.load} cover${x.load > 1 ? 's' : ''} today`, `đã dạy thay ${x.load}`)}` : ''}`
  }
  const free = choices.filter((x) => x.free)
  const busy = choices.filter((x) => !x.free && !x.away)
  const gone = choices.filter((x) => x.away)
  return (
    <li className={`px-5 py-2.5 ${s.knock ? 'bg-slate-50/70' : ''}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="w-[5.6rem] flex-none text-xs font-semibold tabular-nums text-slate-500">{s.time}</span>
        <div className="min-w-0 flex-1 basis-48">
          <div className="flex items-center gap-1 font-semibold text-slate-800">
            {s.knock && <CornerDownRight size={14} className="flex-none text-slate-400" />}
            <span className="truncate">{slotTitle(s, L)}</span>
          </div>
          <div className="truncate text-xs text-slate-500">{[(s.classes || []).join(', '), s.room, s.knock && L(`${s.usual}'s lesson, handed on`, `tiết của ${s.usual}, nhờ người khác`)].filter(Boolean).join(' · ')}</div>
        </div>
        <div className="flex w-full items-center gap-1.5 sm:w-[19rem] sm:flex-none">
          <select className={`input !py-1.5 ${issue.open ? 'border-amber-300 bg-amber-50' : ''}`} value={value} onChange={(e) => onPick(e.target.value)} aria-label={L('Covered by', 'Người dạy thay')}>
            <option value="">{L('— Nobody yet —', '— Chưa có ai —')}</option>
            {free.length > 0 && <optgroup label={L('Free then', 'Rảnh giờ này')}>{free.map((x) => <option key={x.name} value={x.name}>{label(x)}</option>)}</optgroup>}
            {busy.length > 0 && <optgroup label={L('Teaching or covering then', 'Đang dạy hoặc dạy thay giờ này')}>{busy.map((x) => <option key={x.name} value={x.name}>{label(x)}</option>)}</optgroup>}
            {gone.length > 0 && <optgroup label={L('Away', 'Vắng')}>{gone.map((x) => <option key={x.name} value={x.name}>{label(x)}</option>)}</optgroup>}
            <optgroup label={L('Other', 'Khác')}>
              <option value={NONE}>{L('No cover needed', 'Không cần dạy thay')}</option>
              <option value={OTHER}>{L('Someone else (type a name)…', 'Người khác (nhập tên)…')}</option>
            </optgroup>
          </select>
          {s.knock && <button type="button" className="btn-ghost px-1.5" onClick={onRemove} title={L('Take this off', 'Bỏ dòng này')} aria-label={L('Take this off', 'Bỏ dòng này')}><X size={15} /></button>}
        </div>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-2 sm:pl-[6.35rem]">
        {value === OTHER && <input className="input max-w-[14rem] !py-1 text-sm" placeholder={L('Name', 'Tên')} value={s.cover || ''} onChange={(e) => onType(e.target.value)} autoFocus={!s.cover} />}
        <input className="input max-w-md flex-1 !py-1 text-xs" placeholder={value === NONE ? L('Why (e.g. joins Year 7)', 'Lý do (ví dụ học chung với Year 7)') : L('Note for this lesson (optional)', 'Ghi chú cho tiết này (không bắt buộc)')} value={s.note || ''} onChange={(e) => onNote(e.target.value)} />
      </div>
      {(issue.busy?.length > 0 || issue.covering?.length > 0 || issue.away) && (
        <div className="mt-1.5 space-y-1 text-xs sm:pl-[6.35rem]">
          {issue.away && <p className="flex items-center gap-1 font-semibold text-red-700"><AlertTriangle size={13} /> {L(`${s.cover} is away then.`, `${s.cover} vắng giờ này.`)}</p>}
          {issue.covering?.map((k) => <p key={k.id} className="flex items-center gap-1 font-semibold text-red-700"><AlertTriangle size={13} /> {L(`${s.cover} is also covering ${k.what} (${k.time}) for ${k.absent}.`, `${s.cover} cũng đang dạy thay ${k.what} (${k.time}) cho ${k.absent}.`)}</p>)}
          {issue.busy?.length > 0 && (
            <p className="flex flex-wrap items-center gap-1.5 text-amber-800">
              <AlertTriangle size={13} />
              <span>{L(`${s.cover} has ${issue.busy.map(what).join('; ')} then.`, `${s.cover} có ${issue.busy.map(what).join('; ')} giờ này.`)}</span>
              <button type="button" className="font-semibold text-pra-blue hover:underline" onClick={() => onHandOn(issue.busy)}>{L('Find someone for that too', 'Tìm người dạy thay tiết đó')}</button>
            </p>
          )}
        </div>
      )}
    </li>
  )
}

function CopyToModal({ cover, closedDays, onClose, onPick }) {
  const { L, lang } = useW()
  // The next class day: a weekday the academic calendar does not close.
  const [d, setD] = useState(() => { let x = addDays(cover.on_date, 1); for (let i = 0; i < 60 && (dayIndexOf(x) < 0 || closedDays.has(x)); i++) x = addDays(x, 1); return x })
  return (
    <Modal open onClose={onClose} title={L(`${cover.absent} is away another day`, `${cover.absent} vắng thêm ngày khác`)}
      subtitle={L('A new cover for that day, from the Schedule, with the same people where the lessons are the same.', 'Tạo lịch dạy thay mới cho ngày đó từ thời khóa biểu, giữ người dạy thay ở những tiết giống nhau.')}
      footer={<>
        <button type="button" className="btn-secondary" onClick={onClose}>{L('Cancel', 'Hủy')}</button>
        <button type="button" className="btn-primary" disabled={!d || dayIndexOf(d) < 0} onClick={() => onPick(d)}>{L('Make it', 'Tạo')}</button>
      </>}>
      <Field label={L('Date', 'Ngày')} hint={d && dayIndexOf(d) < 0 ? L('A weekend day: pick a weekday.', 'Cuối tuần: hãy chọn ngày trong tuần.') : d && closedDays.has(d) ? L(`${longDay(d, lang)}: no classes (closed day).`, `${longDay(d, lang)}: không có lớp (ngày nghỉ).`) : d ? longDay(d, lang) : ''}>
        <input type="date" className="input" value={d} onChange={(e) => setD(e.target.value)} />
      </Field>
    </Modal>
  )
}

/** A teacher's view: the cover as it stands, their own rows picked out. */
function CoverView({ cover: c, me }) {
  const { L, lang } = useW()
  const n = coverCount(c)
  const mine = (s) => !!me?.name && s.cover && sameTeacher(s.cover, me.name)
  return (
    <Card title={<span className="flex items-center gap-2"><Shuffle size={16} className="text-amber-600" />{L(`${c.absent} away`, `${c.absent} vắng`)}</span>}
      subtitle={coverHeading(c, L, lang)}
      actions={<span className={`chip ${n.done < n.total ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'}`}>{L(`${n.done} of ${n.total} covered`, `Đã có ${n.done}/${n.total}`)}</span>}>
      {c.note && <p className="mb-3 rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-900">{c.note}</p>}
      <ul className="-mx-5 divide-y divide-slate-100 border-y border-slate-100">
        {sortSlots(c.slots || []).map((s) => (
          <li key={s.id} className={`flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-2 ${mine(s) ? 'bg-green-50' : s.knock ? 'bg-slate-50/70' : ''}`}>
            <span className="w-[5.6rem] flex-none text-xs font-semibold tabular-nums text-slate-500">{s.time}</span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1 font-semibold text-slate-800">{s.knock && <CornerDownRight size={14} className="text-slate-400" />}{slotTitle(s, L)}</span>
              <span className="block truncate text-xs text-slate-500">{[(s.classes || []).join(', '), s.room, s.knock && L(`for ${s.usual}`, `thay ${s.usual}`)].filter(Boolean).join(' · ')}</span>
            </span>
            <span className={`text-sm font-semibold ${s.none ? 'text-slate-500' : s.cover ? (mine(s) ? 'text-green-800' : 'text-slate-800') : 'text-amber-700'}`}>
              {s.none ? L('No cover needed', 'Không cần dạy thay') : s.cover ? (mine(s) ? L(`You (${s.cover})`, `Bạn (${s.cover})`) : s.cover) : L('Not covered yet', 'Chưa có người')}
            </span>
            {s.note && <span className="basis-full pl-[6.35rem] text-xs text-slate-500">{s.note}</span>}
          </li>
        ))}
      </ul>
    </Card>
  )
}
