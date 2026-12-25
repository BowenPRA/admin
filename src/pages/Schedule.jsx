import { useEffect, useMemo, useState } from 'react'
import { Pencil, Plus, Printer, RotateCcw, Save, Trash2, ArrowUp, ArrowDown, MapPin, UserRound, X, TriangleAlert, CalendarPlus, ChevronLeft, ChevronRight, MoveRight } from 'lucide-react'
import { db } from '../lib/db'
import { useT } from '../lib/i18n'
import { useData } from '../lib/DataContext'
import { useAuth } from '../lib/AuthContext'
import { useToast } from '../lib/toast'
import { isClassDay, isMakeupDay } from '../lib/studentDates'
import { DAYS, DAYS_VI, DEFAULT_SCHEDULE } from '../data/schedule'
import {
  bookingTime, cellOf, classesWithoutRoom, classForYearGroup, cleanTime, inRoomAt, isNow, KIND_TONE, kindOfName, mergeSchedule, minutesNow, parseTime, renameRoom, roomClashes, roomOf,
  roomsAt, roomsIn, roomWeek, sameContent, sameRoom, sameTeacher, startOf, subjectTone, teachersIn, teacherWeek, todayIndex, withHomeroom,
} from '../lib/schedule'
import {
  addDays, blankBooking, bookingError, bookingProblem, bookingsMissing, canChangeBooking, dayDate, isoDate, mondayOf, shortDate, startingMonday, timeInput, weekDates,
} from '../lib/roomBookings'
import { Card, Empty, Field, Modal, PageHeader, Segmented, Select, Spinner, TextInput } from '../components/ui'
import { useLeaveGuard } from '../lib/useLeaveGuard'

// The weekly timetable: by class, by teacher, by room, and the duty roster.
// Office accounts can edit it; everyone else reads it.

const CLASS_KEY = 'pra-schedule-class'
const ROOM_KEY = 'pra-schedule-room'
const clone = (x) => JSON.parse(JSON.stringify(x))
const KINDS = [
  { value: '', label: 'Lessons (one per day)' }, { value: 'routine', label: 'Same all week: routine' }, { value: 'homeroom', label: 'Same all week: homeroom' },
  { value: 'break', label: 'Same all week: break' }, { value: 'lunch', label: 'Same all week: lunch' },
]
const names = (list) => (list || []).join(', ')
const splitNames = (text) => String(text || '').split(/[,;&+]/).map((x) => x.trim()).filter(Boolean)
// Lesson names can hold "&" ("Movement & Exercise"), so they split on commas only.
const splitSubjects = (text) => String(text || '').split(/[,;]/).map((x) => x.trim()).filter(Boolean)
/** 'Mon', or 'T2' for 'Thứ Hai'. */
const dayShort = (name, d) => (name.startsWith('Thứ') ? `T${d + 2}` : name.slice(0, 3))
// Neighbouring days join into one wide cell when they hold the same thing.
const sameCell = (a, b) => (a.key !== undefined || b.key !== undefined
  ? a.key === b.key
  : (a.s || '') === (b.s || '') && names(a.t) === names(b.t) && (a.kind || '') === (b.kind || '') && (a.r || '') === (b.r || '') && (a.room || '') === (b.room || ''))
const store = (k, v) => { try { localStorage.setItem(k, v) } catch { /* ignore */ } }
const stored = (k) => { try { return localStorage.getItem(k) || '' } catch { return '' } }

/** Re-renders once a minute so the "now" marker keeps up. On a day PRA is closed there is no "today" to mark (`day` -1); a make-up day may be in use, so it has one. */
function useMinute(calendar) {
  const [, setTick] = useState(0)
  useEffect(() => { const id = setInterval(() => setTick((n) => n + 1), 60000); return () => clearInterval(id) }, [])
  return { day: isClassDay(calendar, isoDate()) || isMakeupDay(calendar, isoDate()) ? todayIndex() : -1, now: minutesNow() }
}

export default function Schedule() {
  const { t, lang } = useT()
  const { loading, schedule: saved, calendar, refresh } = useData()
  const { isOffice, me } = useAuth()
  const toast = useToast()
  const clock = useMinute(calendar)
  const [view, setView] = useState('class')
  const [draft, setDraft] = useState(null)
  const [base, setBase] = useState(null) // the schedule the edit started from
  const [busy, setBusy] = useState(false)
  const [classKey, setClassKey] = useState(() => stored(CLASS_KEY))
  const [roomPick, setRoomPick] = useState(() => stored(ROOM_KEY))
  const [teacher, setTeacher] = useState('')
  const [day, setDay] = useState(() => Math.max(0, todayIndex()))
  const [rowEdit, setRowEdit] = useState(null) // { index } or { index: -1 } for a new row
  const [classEdit, setClassEdit] = useState(false)

  useLeaveGuard(!!draft && !sameContent(draft, base), t('leaveUnsaved'))

  const schedule = draft || saved
  const editing = !!draft
  const dayNames = lang === 'vi' ? DAYS_VI : DAYS
  const staff = useMemo(() => (schedule ? teachersIn(schedule) : []), [schedule])

  if (loading || !schedule) return <Spinner />

  const classes = schedule.classes || []
  // A teacher lands on their homeroom class, then on the class they last looked at.
  const mine = (me?.homeroom_groups || []).map((g) => classForYearGroup(schedule, g)).find(Boolean)
  const cls = classes.find((c) => c.key === classKey) || mine || classes[0]
  const pickClass = (k) => { setClassKey(k); store(CLASS_KEY, k) }
  const pickRoom = (n) => { setRoomPick(n); store(ROOM_KEY, n) }
  const meInList = staff.find((n) => sameTeacher(n, me?.name))
  const who = staff.includes(teacher) ? teacher : meInList || staff[0] || ''
  const roomNames = roomsIn(schedule).map((r) => r.name)
  // Where a class's lesson is, shown only when it is not the class's own room.
  const awayRoom = (c, cell) => { const r = roomOf(schedule, c, cell); return r && !sameRoom(r, c.room) ? r : '' }

  const patchClass = (fn) => setDraft((d) => ({ ...d, classes: d.classes.map((c) => (c.key === cls.key ? fn(clone(c)) : c)) }))
  // The schedule is saved whole, so what someone else saved while this was being edited is put together with it first.
  const save = async () => {
    setBusy(true)
    try {
      const { schedule: next, both } = mergeSchedule(base, draft, await db.getSchedule())
      const parts = both.map((k) => ({ duties: t('duty'), rooms: t('byRoom'), roomRules: t('roomSubjects'), bookings: t('roomBookings') }[k] || k)).join(', ')
      if (both.length && !confirm(lang === 'vi'
        ? `Trong lúc bạn đang sửa, người khác cũng đã sửa và lưu: ${parts}. Lưu bản của bạn thay cho bản của họ ở những phần này?`
        : `While you were editing, someone else changed and saved: ${parts}. Save yours in place of theirs for these?`)) return
      await db.setSchedule({ ...next, version: DEFAULT_SCHEDULE.version }); await refresh(); setDraft(null); toast(t('scheduleSaved'))
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }
  const reset = () => { if (confirm(t('scheduleResetConfirm'))) setDraft(clone(DEFAULT_SCHEDULE)) }
  const cancel = () => { if (sameContent(draft, base) || confirm(t('discardChanges'))) setDraft(null) }
  const addClass = () => {
    const name = prompt(t('newClassName'))
    if (!name?.trim()) return
    const key = `${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Date.now() % 10000}`
    setDraft((d) => ({ ...d, classes: [...d.classes, { key, name: name.trim(), yearGroups: [], room: '', homeroom: '', rows: [] }] }))
    pickClass(key)
  }
  const removeClass = () => {
    if (!confirm(t('removeClassConfirm', { name: cls.name }))) return
    setDraft((d) => ({ ...d, classes: d.classes.filter((c) => c.key !== cls.key) }))
    setClassEdit(false)
  }

  const tabs = [{ value: 'class', label: t('byClass') }, { value: 'teacher', label: t('byTeacher') }, { value: 'room', label: t('byRoom') }, { value: 'duty', label: t('duty') }]

  return (
    <div className={`space-y-4 ${editing ? 'pb-24 sm:pb-0' : ''}`}>
      <PageHeader title={t('schedule')} subtitle={`${schedule.schoolYear || ''} · ${t('scheduleSubtitle')}`}>
        <div className="no-print flex flex-wrap items-center gap-2">
          {!editing && <button className="btn-secondary" onClick={() => window.print()}><Printer size={16} /> {t('print')}</button>}
          {isOffice && !editing && <button className="btn-secondary" onClick={() => { setBase(saved); setDraft(clone(saved)); setView((v) => (v === 'teacher' ? 'class' : v)) }}><Pencil size={16} /> {t('edit')}</button>}
          {editing && (<>
            <button className="btn-ghost" onClick={reset} title={t('scheduleResetHint')}><RotateCcw size={16} /> <span className="hidden sm:inline">{t('builtInSchedule')}</span></button>
            <button className="btn-secondary" onClick={cancel}>{t('cancel')}</button>
            <button className="btn-primary" onClick={save} disabled={busy}><Save size={16} /> {busy ? t('saving') : t('save')}</button>
          </>)}
        </div>
      </PageHeader>

      <Segmented className="no-print flex w-full sm:inline-flex sm:w-auto [&>button]:flex-1 [&>button]:py-1.5" value={view} onChange={setView} options={editing ? tabs.filter((x) => x.value !== 'teacher') : tabs} />
      {editing && <p className="no-print rounded-xl border border-sky-200 bg-sky-50 px-4 py-2 text-sm text-sky-900">{t(view === 'room' ? 'roomEditHint' : 'scheduleEditHint')}</p>}

      {view === 'class' && (<>
        <div className="no-print no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:gap-1.5 sm:px-0">
          {classes.map((c) => (
            <button key={c.key} type="button" aria-pressed={c.key === cls?.key} onClick={() => pickClass(c.key)}
              className={`h-10 flex-none whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition-colors sm:h-auto sm:px-3 sm:py-1 ${c.key === cls?.key ? 'border-pra-blue bg-pra-blue text-white' : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'}`}>
              {c.name}
            </button>
          ))}
          {editing && <button type="button" className="h-10 flex-none whitespace-nowrap rounded-full border border-dashed border-slate-400 px-3 text-sm font-semibold text-slate-500 hover:bg-white sm:h-auto sm:py-1" onClick={addClass}><Plus size={14} className="mr-1 inline" />{t('addClass')}</button>}
        </div>

        {!cls ? <Empty text={t('noData')} /> : (
          <Card className="!p-0 overflow-hidden">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-slate-100 px-4 py-3">
              <h2 className="text-lg font-black text-slate-800">{cls.name}</h2>
              {cls.homeroom && <span className="inline-flex items-center gap-1 text-sm text-slate-600"><UserRound size={14} className="text-slate-400" /> {t('homeroomTeacher')}: <b className="font-semibold">{cls.homeroom}</b></span>}
              {cls.room && <span className="inline-flex items-center gap-1 text-sm text-slate-600"><MapPin size={14} className="text-slate-400" /> {cls.room}</span>}
              {(cls.yearGroups || []).length > 1 && <span className="text-xs text-slate-400">{cls.yearGroups.join(', ')}</span>}
              {editing && <button className="btn-ghost no-print ml-auto !py-1 text-xs" onClick={() => setClassEdit(true)}><Pencil size={14} /> {t('classDetails')}</button>}
            </div>
            {cls.note && <p className="border-b border-slate-100 bg-slate-50/60 px-4 py-1.5 text-xs text-slate-500">{cls.note}</p>}
            <DayTabs day={day} setDay={setDay} dayNames={dayNames} today={clock.day} />
            <WeekGrid rows={cls.rows || []} dayNames={dayNames} clock={clock} day={day} editing={editing} onEditRow={(index) => setRowEdit({ index })}
              render={(cell) => <LessonCell cell={cell} room={awayRoom(cls, cell)} />} cellsOf={(row) => DAYS.map((_, d) => cellOf(row, d))} />
            {editing && <div className="no-print border-t border-slate-100 p-3"><button className="btn-secondary text-xs" onClick={() => setRowEdit({ index: -1 })}><Plus size={14} /> {t('addTimeSlot')}</button></div>}
          </Card>
        )}
      </>)}

      {view === 'teacher' && (<>
        <div className="no-print flex flex-wrap items-center gap-2">
          <select className="input h-11 w-auto text-base sm:h-auto sm:text-sm" value={who} onChange={(e) => setTeacher(e.target.value)} aria-label={t('teacher')}>
            {staff.map((n) => <option key={n} value={n}>{n}{sameTeacher(n, me?.name) ? ` (${t('you')})` : ''}</option>)}
          </select>
        </div>
        <Card className="!p-0 overflow-hidden">
          <div className="border-b border-slate-100 px-4 py-3"><h2 className="text-lg font-black text-slate-800">{who}</h2></div>
          <DayTabs day={day} setDay={setDay} dayNames={dayNames} today={clock.day} />
          <TeacherGrid schedule={schedule} name={who} dayNames={dayNames} clock={clock} day={day} empty={t('nothingScheduled')} />
        </Card>
      </>)}

      {view === 'room' && <RoomsView schedule={schedule} editing={editing} change={(fn) => setDraft((d) => fn(d))} picked={roomPick} pick={pickRoom}
        staff={staff} dayNames={dayNames} clock={clock} day={day} setDay={setDay} t={t} />}

      {view === 'duty' && <DutyTable schedule={schedule} dayNames={dayNames} clock={clock} me={me} editing={editing} t={t}
        onChange={(duties) => setDraft((d) => ({ ...d, duties }))} />}

      {rowEdit && cls && (
        <RowModal t={t} dayNames={dayNames} staff={staff} rooms={roomNames} homeRoom={(cell) => roomOf(schedule, cls, { ...cell, r: '' })}
          row={rowEdit.index >= 0 ? cls.rows[rowEdit.index] : null} onClose={() => setRowEdit(null)}
          onSave={(row) => { patchClass((c) => { if (rowEdit.index >= 0) c.rows[rowEdit.index] = row; else c.rows.push(row); c.rows.sort((a, b) => startOf(a.time) - startOf(b.time)); return c }); setRowEdit(null) }}
          onRemove={rowEdit.index >= 0 ? () => { patchClass((c) => { c.rows.splice(rowEdit.index, 1); return c }); setRowEdit(null) } : null} />
      )}
      {classEdit && cls && <ClassModal t={t} cls={cls} staff={staff} rooms={roomNames} onClose={() => setClassEdit(false)} onRemove={classes.length > 1 ? removeClass : null}
        onSave={(p) => { patchClass((c) => withHomeroom({ ...c, ...p }, c.homeroom)); setClassEdit(false) }} />}
    </div>
  )
}

/** Phones show one day at a time. */
function DayTabs({ day, setDay, dayNames, today, dates }) {
  return (
    <div className="no-print flex border-b border-slate-100 sm:hidden" role="group">
      {dayNames.map((n, d) => (
        <button key={n} type="button" aria-pressed={d === day} onClick={() => setDay(d)}
          className={`relative flex-1 py-2.5 text-sm font-bold ${d === day ? 'text-pra-blue' : 'text-slate-500'}`}>
          {dayShort(n, d)}
          {dates && <span className="block text-[10px] font-semibold opacity-70">{dates[d]}</span>}
          {d === today && <span className="absolute left-1/2 top-1 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-green-500" />}
          {d === day && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-pra-blue" />}
        </button>
      ))}
    </div>
  )
}

function LessonCell({ cell, room }) {
  if (!(cell.s || '').trim()) return <span className="text-slate-300">—</span>
  return (<>
    <span className="block font-semibold leading-snug">{cell.s}</span>
    {(cell.t || []).length > 0 && <span className="block text-[11px] leading-snug opacity-75">{names(cell.t)}</span>}
    {room && <span className="mt-0.5 inline-flex items-center gap-0.5 text-[11px] font-semibold leading-snug opacity-80"><MapPin size={11} className="flex-none" />{room}</span>}
  </>)
}

/**
 * Time down the side, Monday to Friday across. Neighbouring days with the same
 * lesson join into one wide cell. Phones get the chosen day as a list instead.
 */
function WeekGrid({ rows, cellsOf, render, dayNames, clock, day, editing, onEditRow }) {
  const { t } = useT()
  if (!rows.length) return <div className="p-4"><Empty text={t('nothingScheduled')} /></div>
  const tone = (cell) => cell.tone || (cell.kind ? KIND_TONE[cell.kind] || KIND_TONE.routine : (cell.s || '').trim() ? subjectTone(cell.s) : 'bg-white')
  return (<>
    <ul className="divide-y divide-slate-100 sm:hidden print:hidden">
      {rows.map((row, i) => {
        const cell = cellsOf(row)[day]
        const live = clock.day === day && isNow(row.time, clock.now)
        return (
          <li key={i} className={`flex items-stretch gap-3 px-3 py-2 ${live ? 'bg-green-50/60' : ''}`}>
            <div className="w-[5.25rem] flex-none pt-1.5 text-xs font-semibold tabular-nums text-slate-500">{row.time}{live && <span className="mt-0.5 block text-[10px] font-bold uppercase text-green-700">{t('now')}</span>}</div>
            <div className={`min-w-0 flex-1 rounded-lg border px-3 py-1.5 text-sm ${cell.kind ? 'border-transparent' : ''} ${tone(cell)}`}>{render(cell)}</div>
            {editing && <button className="btn-ghost flex-none px-2" onClick={() => onEditRow(i)} aria-label={t('edit')}><Pencil size={15} /></button>}
          </li>
        )
      })}
    </ul>
    <div className="hidden overflow-x-auto sm:block print:block">
      <table className="w-full table-fixed border-separate border-spacing-1 p-2 text-[13px]">
        <thead><tr>
          <th className="w-[6.5rem] px-2 py-1.5 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400">{t('time')}</th>
          {dayNames.map((n, d) => <th key={n} className={`rounded-lg px-2 py-1.5 text-center text-xs font-bold ${d === clock.day ? 'bg-green-100 text-green-800' : 'text-slate-600'}`}>{n}</th>)}
          {editing && <th className="no-print w-9" />}
        </tr></thead>
        <tbody>
          {rows.map((row, i) => {
            const cells = cellsOf(row)
            const spans = []
            const live = isNow(row.time, clock.now)
            // Today's cell stands on its own while its lesson is on, so only that day is ringed.
            const alone = (d) => live && d === clock.day
            cells.forEach((cell, d) => { const last = spans.at(-1); if (last && sameCell(last.cell, cell) && !alone(d) && !alone(d - 1)) last.n++; else spans.push({ cell, d, n: 1 }) })
            return (
              <tr key={i}>
                <td className={`whitespace-nowrap px-2 py-1.5 align-middle text-xs font-semibold tabular-nums ${live && clock.day >= 0 ? 'text-green-700' : 'text-slate-500'}`}>{row.time}</td>
                {spans.map((sp) => {
                  const here = live && clock.day >= sp.d && clock.day < sp.d + sp.n
                  return (
                    <td key={sp.d} colSpan={sp.n} className={`rounded-lg border px-2 py-1.5 text-center align-middle ${sp.cell.kind ? 'border-transparent text-xs font-semibold' : ''} ${tone(sp.cell)} ${here ? 'ring-2 ring-green-500' : ''}`}>
                      {render(sp.cell)}
                    </td>
                  )
                })}
                {editing && <td className="no-print text-center"><button className="btn-ghost px-1.5 py-1" onClick={() => onEditRow(i)} aria-label={`${t('edit')} ${row.time}`}><Pencil size={14} /></button></td>}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  </>)
}

function TeacherGrid({ schedule, name, dayNames, clock, day, empty }) {
  const rows = useMemo(() => teacherWeek(schedule, name), [schedule, name])
  if (!rows.length) return <div className="p-4"><Empty text={empty} /></div>
  // One cell per day: a lesson (with its classes and room), a duty, or free.
  const cellsOf = (row) => row.days.map((list) => (list.length
    ? {
      s: list.map((x) => x.s).join(' + '), t: [...new Set(list.flatMap((x) => x.classes))], kind: list.every((x) => x.kind === 'homeroom') ? 'homeroom' : undefined,
      room: [...new Set(list.map((x) => x.room).filter(Boolean))].join(' / '),
    }
    : { s: '', t: [] }))
  return <WeekGrid rows={rows} cellsOf={cellsOf} dayNames={dayNames} clock={clock} day={day} render={(cell) => <LessonCell cell={cell} room={cell.room} />} />
}

/** What a dated booking is for: its note, or the lessons of the classes it moves. */
const bookingWhat = (x) => x.s || (x.lessons || []).filter(Boolean).join(', ')

/** What one entry of a room's week says: "Year 7 · Science Workshop", or who booked it. */
const roomLabel = (x) => (x.booking
  ? [x.classes?.join(' + '), x.dated ? bookingWhat(x) : x.s, names(x.t)].filter(Boolean).join(' · ')
  : [x.classes.join(' + '), x.s].filter(Boolean).join(' · '))

/** One room's day cell for WeekGrid: everything in the room then, coloured by what it is. */
function roomCell(list) {
  if (!list.length) return { key: '', s: '', t: [] }
  const clash = list.some((x) => x.clash)
  const tone = clash ? 'bg-red-50 text-red-900 border-red-300'
    : list.every((x) => x.moved) ? 'bg-white text-slate-400 border-slate-300 border-dashed'
      : list.some((x) => x.dated) ? 'bg-amber-50 text-amber-900 border-amber-300'
        : list.every((x) => x.booking) ? 'bg-slate-50 text-slate-700 border-slate-300 border-dashed'
          : list[0].kind === 'homeroom' ? `${KIND_TONE.homeroom} border-slate-200` : subjectTone(list[0].s)
  return { key: JSON.stringify(list.map((x) => [x.s, x.t, x.classes, !!x.booking, !!x.clash, x.id || '', x.moved || ''])), s: list[0].s || names(list[0].t), list, tone }
}

function RoomCell({ cell, t, onOpen }) {
  if (!cell.list?.length) return <span className="text-slate-300">—</span>
  return cell.list.map((x, i) => {
    const body = (<>
      {x.clash && <span className="mb-0.5 inline-flex items-center gap-0.5 rounded bg-red-600 px-1 text-[10px] font-bold uppercase tracking-wide text-white"><TriangleAlert size={10} /> {t('roomClash')}</span>}
      {x.moved ? (<>
        <span className="block font-semibold leading-snug line-through decoration-slate-300">{x.classes.join(' + ')}</span>
        <span className="block text-[11px] leading-snug">{x.s} · <MoveRight size={11} className="inline" /> {t('roomMovedTo', { room: x.moved })}</span>
      </>) : x.dated ? (<>
        <span className="block font-semibold leading-snug">{x.classes.length ? x.classes.join(' + ') : bookingWhat(x) || names(x.t)}</span>
        <span className="block text-[11px] leading-snug opacity-80">{[x.classes.length ? bookingWhat(x) : '', names(x.t), t('roomBooked')].filter(Boolean).join(' · ')}</span>
      </>) : (<>
        <span className="block font-semibold leading-snug">{x.booking ? x.s || names(x.t) : x.classes.join(' + ')}</span>
        <span className="block text-[11px] leading-snug opacity-75">
          {x.booking ? [x.s ? names(x.t) : '', t('roomBooked')].filter(Boolean).join(' · ') : [x.s, names(x.t)].filter(Boolean).join(' · ')}
        </span>
      </>)}
    </>)
    const cls = `block w-full ${i ? 'mt-1 border-t border-red-200 pt-1' : ''}`
    return x.dated && onOpen
      ? <button key={i} type="button" className={`${cls} rounded [text-align:inherit] hover:underline`} onClick={() => onOpen(x.row)}>{body}</button>
      : <span key={i} className={cls}>{body}</span>
  })
}

/**
 * Rooms: each room's week, built from the class timetables (a lesson sits in
 * its class's room, in the room its subject is always held in, or in the room
 * typed on it) plus bookings that are not lessons, every week or on a date.
 * One week at a time, with its dates. Clashes and classes with no room are
 * listed above.
 */
function RoomsView({ schedule, editing, change, picked, pick, staff, dayNames, clock, day, setDay, t }) {
  const { lang } = useT()
  const auth = useAuth()
  const [details, setDetails] = useState(false)
  const [monday, setMonday] = useState(() => startingMonday())
  const [booked, setBooked] = useState({ list: [], error: null })
  const [booking, setBooking] = useState(null) // the booking open in the form
  const [reload, setReload] = useState(0)
  useEffect(() => {
    let live = true
    db.roomBookings.between(monday, addDays(monday, 6))
      .then((list) => { if (live) setBooked({ list: list || [], error: null }) }, (error) => { if (live) setBooked({ list: [], error }) })
    return () => { live = false }
  }, [monday, reload])

  const today = isoDate()
  const thisMonday = startingMonday()
  const dates = weekDates(monday)
  const dated = { dates, bookings: booked.list }
  // The "now" marker and "Free now" only for the week we are in.
  const weekClock = dates.includes(today) ? clock : { ...clock, day: -1 }
  const datedNames = dayNames.map((n, d) => `${n} ${shortDate(dates[d], lang)}`)
  const canBook = !!auth.me && auth.me.access !== 'viewer' && !bookingsMissing(booked.error)
  const canChange = (b) => canChangeBooking(b, auth)
  const openNew = () => {
    const d = dates[Math.max(0, day)]
    setBooking(blankBooking({ room: roomName, date: d < today && dates.includes(today) ? today : d, who: auth.displayName || '' }))
  }

  const rooms = roomsIn(schedule)
  const room = rooms.find((r) => sameRoom(r.name, picked)) || rooms[0] || null
  const roomName = room?.name || ''
  const rows = roomName ? roomWeek(schedule, roomName, dated) : []
  const clashes = roomClashes(schedule, dated)
  const missing = classesWithoutRoom(schedule).map((c) => c.name)
  const nowItems = inRoomAt(rows, weekClock.day, weekClock.now)
  // By date too: until another week's bookings have loaded, the list is still the last week's.
  const roomBooked = booked.list.filter((b) => sameRoom(b.room, roomName) && b.on_date >= monday && b.on_date <= addDays(monday, 6)).sort((a, b) => a.on_date.localeCompare(b.on_date) || timeInput(a.start_time).localeCompare(timeInput(b.start_time)))
  // Rooms next to each other on the list with the same level share a line.
  const levels = rooms.reduce((out, r) => {
    const last = out[out.length - 1]
    if (last && last.level === r.level) last.rooms.push(r)
    else out.push({ level: r.level, rooms: [r] })
    return out
  }, [])
  const classesIn = (name) => (schedule.classes || []).filter((c) => sameRoom(c.room, name)).map((c) => c.name)

  const addRoom = () => {
    const name = prompt(t('newRoomName'))?.trim()
    if (!name) return
    if (!rooms.some((r) => sameRoom(r.name, name))) change((d) => ({ ...d, rooms: [...(d.rooms || []), { name, level: 0, note: '' }] }))
    pick(name)
  }
  const saveRoom = ({ name, note, level, subjects }) => {
    const subs = splitSubjects(subjects)
    const taken = new Set(subs.map((s) => s.toLowerCase()))
    change((d) => {
      const next = renameRoom(d, roomName, name)
      const list = next.rooms || []
      next.rooms = list.some((r) => sameRoom(r.name, name)) ? list.map((r) => (sameRoom(r.name, name) ? { ...r, name, note, level } : r)) : [...list, { name, note, level }]
      // A lesson name belongs to one room: listing it here takes it off any other room.
      next.roomRules = [...(next.roomRules || []).filter((r) => !sameRoom(r.room, name) && !taken.has(String(r.subject || '').trim().toLowerCase())), ...subs.map((subject) => ({ subject, room: name }))]
      return next
    })
    pick(name)
    setDetails(false)
  }
  const removeRoom = () => {
    if (!confirm(t('removeRoomConfirm', { name: roomName }))) return
    change((d) => ({
      ...d,
      rooms: (d.rooms || []).filter((r) => !sameRoom(r.name, roomName)),
      roomRules: (d.roomRules || []).filter((r) => !sameRoom(r.room, roomName)),
      bookings: (d.bookings || []).filter((b) => !sameRoom(b.room, roomName)),
    }))
    setDetails(false)
  }

  return (<>
    {clashes.length > 0 && (
      <div className="no-print rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-900">
        <p className="flex items-center gap-1.5 font-semibold"><TriangleAlert size={15} /> {t('roomClashes')}</p>
        <ul className="mt-1 space-y-0.5 pl-5">
          {clashes.map((c, i) => <li key={i}><button type="button" className="block text-left hover:underline" onClick={() => pick(c.room)}><b>{c.room}</b>, {datedNames[c.day]} {c.time}: {c.items.map(roomLabel).join(' / ')}</button></li>)}
        </ul>
      </div>
    )}
    {missing.length > 0 && <p className="no-print rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">{t('roomNoRoom', { names: missing.join(', ') })}</p>}

    {/* One line per building level on a wide screen; one scrolling strip on a phone. */}
    <div className="no-print no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-col sm:gap-1.5 sm:px-0">
      {levels.map((g, gi) => (
        <div key={gi} className="flex flex-none items-center gap-2 sm:flex-wrap sm:gap-1.5">
          <span className="w-14 flex-none text-[11px] font-bold uppercase tracking-wide text-slate-400">{g.level ? t('roomLevel', { n: g.level }) : t('roomOther')}</span>
          {g.rooms.map((r) => {
            const home = classesIn(r.name)
            return (
              <button key={r.name} type="button" aria-pressed={r.name === roomName} onClick={() => pick(r.name)}
                className={`h-10 flex-none whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition-colors sm:h-auto sm:px-3 sm:py-1 ${r.name === roomName ? 'border-pra-blue bg-pra-blue text-white' : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'}`}>
                {r.name}{home.length > 0 && <span className="font-normal opacity-75"> · {home.join(', ')}</span>}
              </button>
            )
          })}
          {editing && gi === levels.length - 1 && <button type="button" className="h-10 flex-none whitespace-nowrap rounded-full border border-dashed border-slate-400 px-3 text-sm font-semibold text-slate-500 hover:bg-white sm:h-auto sm:py-1" onClick={addRoom}><Plus size={14} className="mr-1 inline" />{t('addRoom')}</button>}
        </div>
      ))}
      {editing && !levels.length && <button type="button" className="h-10 flex-none whitespace-nowrap rounded-full border border-dashed border-slate-400 px-3 text-sm font-semibold text-slate-500 hover:bg-white sm:h-auto sm:w-fit sm:py-1" onClick={addRoom}><Plus size={14} className="mr-1 inline" />{t('addRoom')}</button>}
    </div>

    {/* The week shown, and booking. */}
    <div className="no-print flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white">
        <button type="button" className="rounded-l-lg px-2.5 py-2 text-slate-600 hover:bg-slate-50 sm:py-1.5" onClick={() => setMonday(addDays(monday, -7))} aria-label={t('prevWeek')}><ChevronLeft size={16} /></button>
        <span className="min-w-[9.5rem] px-1 text-center text-sm font-semibold text-slate-700">{monday === thisMonday ? t('thisWeek') : t('weekOf', { date: shortDate(monday, lang) })}</span>
        <button type="button" className="rounded-r-lg px-2.5 py-2 text-slate-600 hover:bg-slate-50 sm:py-1.5" onClick={() => setMonday(addDays(monday, 7))} aria-label={t('nextWeek')}><ChevronRight size={16} /></button>
      </div>
      {monday !== thisMonday && <button type="button" className="btn-ghost !py-1 text-xs" onClick={() => setMonday(thisMonday)}>{t('thisWeek')}</button>}
      {canBook && !editing && room && <button type="button" className="btn-primary ml-auto" onClick={openNew}><CalendarPlus size={16} /> {t('bookRoom')}</button>}
    </div>
    {booked.error && auth.isOffice && <p className="no-print rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">{bookingError(booked.error)}</p>}

    {!room ? <Empty text={t('noRooms')} /> : (
      <Card className="!p-0 overflow-hidden">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-slate-100 px-4 py-3">
          <h2 className="inline-flex items-center gap-1.5 text-lg font-black text-slate-800"><MapPin size={17} className="text-slate-400" />{room.name}</h2>
          {room.note && <span className="text-sm text-slate-500">{room.note}</span>}
          {weekClock.day >= 0 && (
            <span className={`no-print rounded-full px-2 py-0.5 text-xs font-semibold ${nowItems.length ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-500'}`}>
              {nowItems.length ? t('roomNow', { what: nowItems.map(roomLabel).join(' / ') }) : t('roomFreeNow')}
            </span>
          )}
          {editing && <button className="btn-ghost no-print ml-auto !py-1 text-xs" onClick={() => setDetails(true)}><Pencil size={14} /> {t('roomDetails')}</button>}
        </div>
        <DayTabs day={day} setDay={setDay} dayNames={dayNames} today={weekClock.day} dates={dates.map((x) => shortDate(x, lang))} />
        <WeekGrid rows={rows} dayNames={datedNames} clock={weekClock} day={day} cellsOf={(row) => row.days.map(roomCell)}
          render={(cell) => <RoomCell cell={cell} t={t} onOpen={editing ? null : (b) => (canChange(b) ? setBooking(b) : null)} />} />
        {!editing && (
          <div className="no-print border-t border-slate-100 p-3">
            <h3 className="text-sm font-bold text-slate-700">{t('roomBookingsWeek')}</h3>
            {!roomBooked.length ? <p className="mt-1 text-xs text-slate-500">{t('roomNoBookingsWeek')}</p> : (
              <ul className="mt-1.5 space-y-1.5">
                {roomBooked.map((b) => {
                  const moving = (b.classes || []).map((k) => schedule.classes.find((c) => c.key === k)?.name || k)
                  return (
                    <li key={b.id} className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-1.5 text-sm text-amber-950">
                      <span className="w-[8.5rem] flex-none text-xs font-semibold tabular-nums">{dayDate(b.on_date, lang)}<span className="block opacity-70">{bookingTime(b)}</span></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{[moving.join(' + '), b.what].filter(Boolean).join(' · ') || b.who}</span>
                        <span className="block truncate text-[11px] opacity-75">{[b.who, b.created_by ? t('bookingBy', { name: b.created_by.split('@')[0] }) : ''].filter(Boolean).join(' · ')}</span>
                      </span>
                      {canChange(b) && <button type="button" className="btn-ghost flex-none px-2" onClick={() => setBooking(b)} aria-label={t('edit')}><Pencil size={15} /></button>}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}
        {editing && <RoomBookings schedule={schedule} room={room.name} change={change} staff={staff} dayNames={dayNames} t={t} />}
      </Card>
    )}

    {booking && <BookingModal initial={booking} schedule={schedule} staff={staff} canRemove={!!booking.id && canChange(booking)} t={t} lang={lang}
      onClose={() => setBooking(null)} onDone={(b) => { setBooking(null); if (b?.on_date) setMonday(mondayOf(b.on_date)); if (b?.room) pick(b.room); setReload((n) => n + 1) }} />}

    {details && room && <RoomModal t={t} room={room} schedule={schedule} onClose={() => setDetails(false)} onSave={saveRoom} onRemove={room.listed ? removeRoom : null} />}
  </>)
}

/** The room's bookings that are not class lessons, edited in place. */
function RoomBookings({ schedule, room, change, staff, dayNames, t }) {
  const list = (schedule.bookings || []).map((b, i) => ({ b, i })).filter(({ b }) => sameRoom(b.room, room))
  const set = (i, p) => change((d) => ({ ...d, bookings: d.bookings.map((x, j) => (j === i ? { ...x, ...p } : x)) }))
  const remove = (i) => change((d) => ({ ...d, bookings: d.bookings.filter((_x, j) => j !== i) }))
  const add = () => change((d) => ({ ...d, bookings: [...(d.bookings || []), { room, time: '', days: [], what: '', who: [] }] }))
  const toggle = (b, i, d) => set(i, { days: (b.days || []).includes(d) ? b.days.filter((x) => x !== d) : [...(b.days || []), d].sort() })
  return (
    <div className="no-print border-t border-slate-100 p-3">
      <h3 className="text-sm font-bold text-slate-700">{t('roomBookings')}</h3>
      <p className="mb-2 text-xs text-slate-500">{t('roomBookingsHint')}</p>
      <datalist id="schedule-staff-3">{staff.map((n) => <option key={n} value={n} />)}</datalist>
      <div className="space-y-2">
        {list.map(({ b, i }) => (
          <div key={i} className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 p-2">
            <input className={`input w-28 !py-1 text-xs ${b.time && !parseTime(b.time) ? '!border-red-400' : ''}`} value={b.time || ''} placeholder="13:15–14:05" aria-label={t('time')}
              onChange={(e) => set(i, { time: e.target.value })} onBlur={(e) => set(i, { time: cleanTime(e.target.value) })} />
            <div className="flex flex-wrap gap-1" role="group" aria-label={t('days')}>
              {dayNames.map((n, d) => (
                <button key={d} type="button" aria-pressed={(b.days || []).includes(d)} onClick={() => toggle(b, i, d)}
                  className={`rounded-md border px-2 py-1 text-xs font-semibold ${(b.days || []).includes(d) ? 'border-pra-blue bg-pra-blue text-white' : 'border-slate-300 bg-white text-slate-500'}`}>
                  {dayShort(n, d)}
                </button>
              ))}
            </div>
            <input key={`who-${i}-${names(b.who)}`} className="input min-w-[9rem] flex-1 !py-1 text-xs" defaultValue={names(b.who)} placeholder={t('teachers')} list="schedule-staff-3" aria-label={t('teachers')}
              onBlur={(e) => set(i, { who: splitNames(e.target.value) })} />
            <input className="input min-w-[9rem] flex-1 !py-1 text-xs" value={b.what || ''} placeholder={t('bookingNote')} aria-label={t('bookingNote')} onChange={(e) => set(i, { what: e.target.value })} />
            <button className="btn-ghost px-1.5 text-red-500" onClick={() => remove(i)} aria-label={t('delete')}><Trash2 size={14} /></button>
          </div>
        ))}
      </div>
      <button className="btn-secondary mt-2 text-xs" onClick={add}><Plus size={14} /> {t('addBooking')}</button>
    </div>
  )
}

function RoomModal({ room, schedule, onSave, onRemove, onClose, t }) {
  const subjects = (schedule.roomRules || []).filter((r) => sameRoom(r.room, room.name)).map((r) => r.subject)
  const [v, setV] = useState({ name: room.name, note: room.note || '', level: String(room.level || 0), subjects: names(subjects) })
  const set = (k) => (x) => setV((cur) => ({ ...cur, [k]: x }))
  const levelOptions = [{ value: '0', label: t('roomNoLevel') }, ...[1, 2, 3].map((n) => ({ value: String(n), label: t('roomLevel', { n }) }))]
  return (
    <Modal open onClose={onClose} title={t('roomDetails')}
      footer={(<>
        {onRemove && <button type="button" className="btn-ghost mr-auto text-red-600 hover:bg-red-50" onClick={onRemove}><X size={16} /> {t('removeRoom')}</button>}
        <button type="button" className="btn-secondary" onClick={onClose}>{t('cancel')}</button>
        <button type="submit" form="room-form" className="btn-primary">{t('done')}</button>
      </>)}>
      <form id="room-form" className="space-y-3" onSubmit={(e) => { e.preventDefault(); onSave({ name: v.name.trim(), note: v.note.trim(), level: Number(v.level) || 0, subjects: v.subjects }) }}>
        <Field label={t('roomName')} hint={t('roomRenameHint')}><TextInput value={v.name} onChange={set('name')} required /></Field>
        <div className="grid gap-3 sm:grid-cols-[1fr_11rem]">
          <Field label={t('roomNote')}><TextInput value={v.note} onChange={set('note')} placeholder="Art and Maker Space" /></Field>
          <Field label={t('roomLevelLabel')}><Select value={v.level} onChange={set('level')} options={levelOptions} /></Field>
        </div>
        <Field label={t('roomSubjects')} hint={t('roomSubjectsHint')}><TextInput value={v.subjects} onChange={set('subjects')} placeholder="Cooking, Maker Space" /></Field>
      </form>
    </Modal>
  )
}

/** Minutes after midnight -> '08:45'. */
const clockTime = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

/**
 * Book a room on a date, or change or cancel a booking. Once the date and
 * time are in, every room shows whether it is free then and, if not, what is
 * in it. A class can be moved into the room: that day its lessons in that time
 * show there, and its usual room shows as free.
 */
function BookingModal({ initial, schedule, staff, canRemove, onClose, onDone, t, lang }) {
  const { me } = useAuth()
  const toast = useToast()
  const [v, setV] = useState(() => ({ ...initial, start_time: timeInput(initial.start_time), end_time: timeInput(initial.end_time), what: initial.what || '', who: initial.who || '', classes: [...(initial.classes || [])] }))
  const [others, setOthers] = useState({ monday: '', list: [] }) // the week's bookings, once they have loaded
  const [busy, setBusy] = useState(false)
  const set = (k) => (x) => setV((cur) => ({ ...cur, [k]: x }))
  const monday = v.on_date ? mondayOf(v.on_date) : ''
  useEffect(() => {
    if (!monday) return undefined
    let live = true
    db.roomBookings.between(monday, addDays(monday, 6)).then((list) => { if (live) setOthers({ monday, list: list || [] }) }, (e) => { if (live) toast.error(bookingError(e)) })
    return () => { live = false }
  }, [monday, toast])

  const classes = schedule.classes || []
  const chosen = classes.filter((c) => v.classes.includes(c.key))
  const chosenNames = chosen.map((c) => c.name)
  // Lesson times to pick from: the chosen classes' own, or every class's.
  const periods = useMemo(() => {
    const out = new Map()
    const picked = (schedule.classes || []).filter((c) => v.classes.includes(c.key))
    for (const c of picked.length ? picked : schedule.classes || []) {
      for (const row of c.rows || []) {
        const span = parseTime(row.time)
        if (span && DAYS.some((_, d) => { const cell = cellOf(row, d); return (cell.s || '').trim() && (!cell.kind || cell.kind === 'homeroom') })) out.set(row.time, span)
      }
    }
    return [...out.entries()].sort((a, b) => a[1].start - b[1].start || a[1].end - b[1].end)
  }, [schedule, v.classes])
  const timed = !!(v.on_date && v.start_time && v.end_time && v.end_time > v.start_time)
  const ready = timed && others.monday === monday // no room is called free before the bookings are known
  const roomsWith = (bookings) => roomsAt(schedule, { date: v.on_date, start: v.start_time, end: v.end_time, bookings, dates: weekDates(monday), ignoreId: v.id })
  const rooms = ready ? roomsWith(others.list) : roomsIn(schedule).map((r) => ({ ...r, busy: null }))
  // A class being moved is not in the way of itself.
  const inTheWay = (r) => (r?.busy || []).filter((x) => x.booking || !(x.classes.length && x.classes.every((n) => chosenNames.includes(n))))
  const pickPeriod = (time) => { const span = periods.find(([x]) => x === time)?.[1]; if (span) setV((cur) => ({ ...cur, start_time: clockTime(span.start), end_time: clockTime(span.end) })) }
  const toggleClass = (key) => setV((cur) => ({ ...cur, classes: cur.classes.includes(key) ? cur.classes.filter((k) => k !== key) : [...cur.classes, key] }))

  const submit = async (e) => {
    e.preventDefault()
    const problem = bookingProblem(v)
    if (problem) { toast.error(t(problem)); return }
    setBusy(true)
    try {
      // Checked against the bookings as they are now: someone else may have taken the room while this was open.
      const list = (await db.roomBookings.between(monday, addDays(monday, 6))) || []
      setOthers({ monday, list })
      const clash = inTheWay(roomsWith(list).find((r) => sameRoom(r.name, v.room)))
      if (clash.length && !confirm(t('bookBusyConfirm', { room: v.room, what: clash.map(roomLabel).join(' / ') }))) return
      const row = { room: v.room.trim(), on_date: v.on_date, start_time: v.start_time, end_time: v.end_time, what: v.what.trim(), who: v.who.trim(), classes: v.classes, created_by: v.created_by || me?.email || null }
      const saved = await db.roomBookings.save(v.id ? { ...row, id: v.id } : row)
      toast(t('bookingSaved'))
      onDone(saved || row)
    } catch (err) { toast.error(bookingError(err)) } finally { setBusy(false) }
  }
  const remove = async () => {
    if (!confirm(t('bookingCancelConfirm', { room: v.room, date: dayDate(v.on_date, lang) }))) return
    setBusy(true)
    try { await db.roomBookings.remove(v.id); toast(t('bookingRemoved')); onDone(null) } catch (err) { toast.error(bookingError(err)) } finally { setBusy(false) }
  }

  return (
    <Modal open onClose={onClose} title={v.id ? t('bookingTitle') : t('bookRoom')} wide
      footer={(<>
        {canRemove && <button type="button" className="btn-ghost mr-auto text-red-600 hover:bg-red-50" onClick={remove} disabled={busy}><Trash2 size={16} /> {t('bookingCancel')}</button>}
        <button type="button" className="btn-secondary" onClick={onClose}>{t('close')}</button>
        <button type="submit" form="booking-form" className="btn-primary" disabled={busy}><CalendarPlus size={16} /> {busy ? t('saving') : v.id ? t('save') : t('bookingSave')}</button>
      </>)}>
      <form id="booking-form" className="space-y-4" onSubmit={submit}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1.3fr_1fr_1fr_1.6fr]">
          <Field label={t('bookingDate')} className="col-span-2 sm:col-span-1"><TextInput type="date" value={v.on_date} onChange={set('on_date')} required /></Field>
          <Field label={t('bookingFrom')}><TextInput type="time" step={300} value={v.start_time} onChange={set('start_time')} required /></Field>
          <Field label={t('bookingTo')}><TextInput type="time" step={300} value={v.end_time} onChange={set('end_time')} required /></Field>
          <Field label={t('bookingLessonTime')} className="col-span-2 sm:col-span-1">
            <select className="input" value={periods.find(([, s]) => clockTime(s.start) === v.start_time && clockTime(s.end) === v.end_time)?.[0] || ''} onChange={(e) => pickPeriod(e.target.value)}>
              <option value="">{t('bookingPickTime')}</option>
              {periods.map(([time]) => <option key={time} value={time}>{time}</option>)}
            </select>
          </Field>
        </div>

        <div>
          <span className="label">{t('bookingClasses')}</span>
          <div className="flex flex-wrap gap-1.5">
            {classes.map((c) => (
              <button key={c.key} type="button" aria-pressed={v.classes.includes(c.key)} onClick={() => toggleClass(c.key)}
                className={`rounded-full border px-3 py-1 text-sm font-semibold ${v.classes.includes(c.key) ? 'border-pra-blue bg-pra-blue text-white' : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'}`}>
                {c.name}{c.room ? <span className="font-normal opacity-75"> · {c.room}</span> : null}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-slate-400">{t('bookingClassesHint')}</p>
        </div>

        <div>
          <span className="label">{t('room')}{ready ? ` · ${t('bookingRoomCheck')}` : ''}</span>
          {!timed && <p className="mb-1.5 text-xs text-slate-400">{t('bookingRoomCheckFirst')}</p>}
          <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map((r) => {
              const inUse = ready ? inTheWay(r) : []
              const on = sameRoom(r.name, v.room)
              return (
                <button key={r.name} type="button" aria-pressed={on} onClick={() => set('room')(r.name)}
                  className={`flex min-w-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-left text-sm ${on ? 'border-pra-blue bg-sky-50 ring-2 ring-pra-blue' : 'border-slate-200 bg-white hover:border-slate-400'}`}>
                  <span className={`h-2 w-2 flex-none rounded-full ${!ready ? 'bg-slate-300' : inUse.length ? 'bg-amber-500' : 'bg-green-500'}`} />
                  <span className="min-w-0">
                    <span className="block font-semibold text-slate-800">{r.name}</span>
                    {ready && <span className={`block truncate text-[11px] ${inUse.length ? 'text-amber-800' : 'text-green-700'}`}>{inUse.length ? inUse.map(roomLabel).join(' / ') : t('roomFree')}</span>}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <datalist id="booking-staff">{staff.map((n) => <option key={n} value={n} />)}</datalist>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('bookingWho')}><TextInput value={v.who} onChange={set('who')} list="booking-staff" /></Field>
          <Field label={t('bookingWhat')}><TextInput value={v.what} onChange={set('what')} placeholder={t('bookingWhatPlaceholder')} /></Field>
        </div>
      </form>
    </Modal>
  )
}

function DutyTable({ schedule, dayNames, clock, me, editing, onChange, t }) {
  const duties = schedule.duties || []
  const set = (i, p) => onChange(duties.map((x, j) => (j === i ? { ...x, ...p } : x)))
  const move = (i, d) => { const a = [...duties]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a) }
  if (!duties.length && !editing) return <Empty text={t('nothingScheduled')} />
  return (
    <Card className="!p-0 overflow-hidden" >
      <div className="border-b border-slate-100 px-4 py-3"><h2 className="text-lg font-black text-slate-800">{t('dutyRoster')}</h2><p className="text-xs text-slate-500">{t('dutyHint')}</p></div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-slate-50/60"><tr>
            <th className="th pl-4">{t('time')}</th><th className="th">{t('area')}</th>
            {dayNames.map((n, d) => <th key={n} className={`th ${d === clock.day ? 'text-green-700' : ''}`}>{n}</th>)}
            {editing && <th className="th no-print" />}
          </tr></thead>
          <tbody>
            {duties.map((duty, i) => (
              <tr key={i} className={`border-t border-slate-100 ${clock.day >= 0 && isNow(duty.time, clock.now) ? 'bg-green-50/60' : ''}`}>
                {editing ? (<>
                  <td className="td pl-4"><input className="input !py-1 text-xs" value={duty.time} onChange={(e) => set(i, { time: e.target.value })} onBlur={(e) => set(i, { time: cleanTime(e.target.value) })} aria-label={t('time')} /></td>
                  <td className="td"><input className="input !py-1 text-xs" value={duty.area} onChange={(e) => set(i, { area: e.target.value })} aria-label={t('area')} /><input className="input mt-1 !py-1 text-xs" value={duty.classes || ''} placeholder={t('classes')} onChange={(e) => set(i, { classes: e.target.value })} aria-label={t('classes')} /></td>
                  {/* Read when the box is left: splitting the names on every key took away the space or comma just typed. */}
                  {DAYS.map((_, d) => <td key={d} className="td"><input key={`${i}-${names(duty.who?.[d])}`} className="input !py-1 text-xs" defaultValue={names(duty.who?.[d])} onBlur={(e) => { const who = splitNames(e.target.value); if (names(who) !== names(duty.who?.[d])) set(i, { who: DAYS.map((__, k) => (k === d ? who : duty.who?.[k] || [])) }) }} aria-label={dayNames[d]} /></td>)}
                  <td className="td no-print whitespace-nowrap pr-2">
                    <button className="btn-ghost px-1.5" onClick={() => move(i, -1)} aria-label="Up"><ArrowUp size={14} /></button>
                    <button className="btn-ghost px-1.5" onClick={() => move(i, 1)} aria-label="Down"><ArrowDown size={14} /></button>
                    <button className="btn-ghost px-1.5 text-red-500" onClick={() => onChange(duties.filter((_x, j) => j !== i))} aria-label={t('delete')}><Trash2 size={14} /></button>
                  </td>
                </>) : (<>
                  <td className="td whitespace-nowrap pl-4 text-xs font-semibold tabular-nums text-slate-500">{duty.time}</td>
                  <td className="td"><span className="font-semibold text-slate-800">{duty.area}</span>{duty.classes && <span className="block text-xs text-slate-400">{duty.classes}</span>}</td>
                  {DAYS.map((_, d) => {
                    const list = duty.who?.[d] || []
                    const isMe = list.some((n) => sameTeacher(n, me?.name))
                    return <td key={d} className="td"><span className={isMe ? 'rounded-md bg-amber-100 px-1.5 py-0.5 font-bold text-amber-900' : 'text-slate-700'}>{names(list) || <span className="text-slate-300">—</span>}</span></td>
                  })}
                </>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && <div className="no-print border-t border-slate-100 p-3"><button className="btn-secondary text-xs" onClick={() => onChange([...duties, { time: '', area: '', classes: '', who: DAYS.map(() => []) }])}><Plus size={14} /> {t('addTimeSlot')}</button></div>}
    </Card>
  )
}

/** One time slot of a class: the same thing all week, or a lesson per day. */
function RowModal({ row, onSave, onRemove, onClose, dayNames, staff, rooms, homeRoom, t }) {
  const [time, setTime] = useState(row?.time || '')
  const [kind, setKind] = useState(row ? (row.days ? '' : row.kind || 'routine') : '')
  const [label, setLabel] = useState(row?.all || '')
  const [allTeachers, setAllTeachers] = useState(names(row?.t))
  const [allRoom, setAllRoom] = useState(row && !row.days ? row.r || '' : '')
  const [days, setDays] = useState(() => DAYS.map((_, d) => {
    const cell = row ? cellOf(row, d) : { s: '', t: [] }
    return { s: row?.days ? cell.s || '' : '', t: row?.days ? names(cell.t) : '', r: row?.days ? cell.r || '' : '' }
  }))
  const setDayCell = (d, p) => setDays((cur) => cur.map((x, k) => (k === d ? { ...x, ...p } : x)))
  const copyMonday = () => setDays((cur) => cur.map(() => ({ ...cur[0] })))
  const room = (r) => (r.trim() ? { r: r.trim() } : {})
  const submit = (e) => {
    e.preventDefault()
    const clean = cleanTime(time)
    onSave(kind
      ? { time: clean, all: label.trim(), kind, t: splitNames(allTeachers), ...room(allRoom) }
      : { time: clean, days: days.map((x) => { const was = kindOfName(row, x.s); return { s: x.s.trim(), t: splitNames(x.t), ...(was && { kind: was }), ...room(x.r) } }) })
  }
  return (
    <Modal open onClose={onClose} title={row ? `${t('edit')}: ${row.time}` : t('addTimeSlot')} wide
      footer={(<>
        {onRemove && <button type="button" className="btn-ghost mr-auto text-red-600 hover:bg-red-50" onClick={() => { if (confirm(t('removeRowConfirm'))) onRemove() }}><Trash2 size={16} /> {t('delete')}</button>}
        <button type="button" className="btn-secondary" onClick={onClose}>{t('cancel')}</button>
        <button type="submit" form="row-form" className="btn-primary">{t('done')}</button>
      </>)}>
      <form id="row-form" onSubmit={submit} className="space-y-4">
        <datalist id="schedule-staff">{staff.map((n) => <option key={n} value={n} />)}</datalist>
        <datalist id="schedule-rooms">{rooms.map((n) => <option key={n} value={n} />)}</datalist>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('time')} hint="8:45–9:35"><TextInput value={time} onChange={setTime} required pattern=".*\d{1,2}[:.]\d{2}\s*[–—\-]\s*\d{1,2}[:.]\d{2}.*" placeholder="8:45–9:35" /></Field>
          <Field label={t('rowType')}><Select value={kind} onChange={setKind} options={KINDS} /></Field>
        </div>
        {kind ? (
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label={t('whatHappens')}><TextInput value={label} onChange={setLabel} required placeholder="Snack / Break" /></Field>
            <Field label={t('teachers')} hint={t('teachersHint')}><TextInput value={allTeachers} onChange={setAllTeachers} list="schedule-staff" /></Field>
            <Field label={t('room')} hint={t('roomBlankHint')}><TextInput value={allRoom} onChange={setAllRoom} list="schedule-rooms" placeholder={homeRoom({ s: label || 'x', kind }) || ''} /></Field>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between"><span className="label !mb-0">{t('lessons')}</span><button type="button" className="btn-ghost !py-1 text-xs" onClick={copyMonday}>{t('copyMonday')}</button></div>
            {days.map((x, d) => (
              <div key={d} className="grid items-center gap-2 sm:grid-cols-[6.5rem_1fr_1fr_9rem]">
                <span className="text-sm font-semibold text-slate-600">{dayNames[d]}</span>
                <input className="input" value={x.s} onChange={(e) => setDayCell(d, { s: e.target.value })} placeholder={t('lessonSubject')} aria-label={`${dayNames[d]}: ${t('lessonSubject')}`} />
                <input className="input" value={x.t} onChange={(e) => setDayCell(d, { t: e.target.value })} placeholder={t('teachers')} list="schedule-staff" aria-label={`${dayNames[d]}: ${t('teachers')}`} />
                <input className="input" value={x.r} onChange={(e) => setDayCell(d, { r: e.target.value })} placeholder={homeRoom({ s: x.s, kind: kindOfName(row, x.s) }) || t('room')} list="schedule-rooms" aria-label={`${dayNames[d]}: ${t('room')}`} />
              </div>
            ))}
            <p className="text-xs text-slate-400">{t('teachersHint')} {t('roomBlankHint')}</p>
          </div>
        )}
      </form>
    </Modal>
  )
}

function ClassModal({ cls, onSave, onRemove, onClose, staff, rooms, t }) {
  const [v, setV] = useState({ name: cls.name || '', homeroom: cls.homeroom || '', room: cls.room || '', note: cls.note || '', yearGroups: names(cls.yearGroups) })
  const set = (k) => (x) => setV((cur) => ({ ...cur, [k]: x }))
  return (
    <Modal open onClose={onClose} title={t('classDetails')}
      footer={(<>
        {onRemove && <button type="button" className="btn-ghost mr-auto text-red-600 hover:bg-red-50" onClick={onRemove}><X size={16} /> {t('removeClass')}</button>}
        <button type="button" className="btn-secondary" onClick={onClose}>{t('cancel')}</button>
        <button type="submit" form="class-form" className="btn-primary">{t('done')}</button>
      </>)}>
      <form id="class-form" className="space-y-3" onSubmit={(e) => { e.preventDefault(); onSave({ ...v, name: v.name.trim(), yearGroups: splitNames(v.yearGroups) }) }}>
        <datalist id="schedule-staff-2">{staff.map((n) => <option key={n} value={n} />)}</datalist>
        <datalist id="schedule-rooms-2">{rooms.map((n) => <option key={n} value={n} />)}</datalist>
        <Field label={t('className')}><TextInput value={v.name} onChange={set('name')} required /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('homeroomTeacher')}><TextInput value={v.homeroom} onChange={set('homeroom')} list="schedule-staff-2" /></Field>
          <Field label={t('room')} hint={t('classRoomHint')}><TextInput value={v.room} onChange={set('room')} list="schedule-rooms-2" placeholder="Room 2.1" /></Field>
        </div>
        <Field label={t('yearGroups')} hint={t('yearGroupsHint')}><TextInput value={v.yearGroups} onChange={set('yearGroups')} placeholder="Year 2, Year 3" /></Field>
        <Field label={t('classNote')}><TextInput value={v.note} onChange={set('note')} /></Field>
      </form>
    </Modal>
  )
}
