import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { db } from '../lib/db'
import { useT } from '../lib/i18n'
import { useData } from '../lib/DataContext'
import { useAuth } from '../lib/AuthContext'
import { LEVELS } from '../lib/fees'
import { isClassDay } from '../lib/studentDates'
import { staffName, jobLabel } from '../lib/staffLog'
import { addDays, birthdaysBetween, classLevels, daysUntil, lastOfMonth, monthAfter, staffBirthdaysBetween, withoutBirthday } from '../lib/birthdays'
import { photoSrc } from '../lib/report/photo'
import { foldName } from '../lib/names'
import { useToday } from '../components/attendance/useToday'
import { monthShort, monthWords, weekdayWords } from '../components/birthdays/words'
import { Avatar, Checkbox, Empty, PageHeader, Spinner } from '../components/ui'

// Birthdays, for everyone on staff: what is coming up (today, the next seven days, then month by
// month), or one month of the twelve ahead. A teacher starts on their own classes. The office also
// has the staff whose birthday is on the staff log (adm_staff is for office accounts only).

const AHEAD = 12
const isMonth = (v) => /^\d{4}-\d{2}$/.test(v || '')

function Row({ b, today, calendar }) {
  const { t, lang } = useT()
  const n = daysUntil(b.date, today)
  const isToday = n === 0
  const p = b.staff
  // The name they go by, then the full name; just the full name when it starts with the other.
  const known = p || !b.s.nickname || foldName(b.s.full_name).startsWith(foldName(b.s.nickname))
  const name = p ? staffName(p) : known ? b.s.full_name : b.s.nickname
  const when = isToday ? t('today') : n === 1 ? t('bdTomorrow') : n > 1 ? t('bdInDays', { n }) : ''
  const inside = (<>
    <span className={`flex h-12 w-12 flex-none flex-col items-center justify-center rounded-xl leading-none ${isToday ? 'bg-pink-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
      <span className="text-lg font-black tabular-nums">{Number(b.date.slice(8))}</span>
      <span className="mt-0.5 text-[11px] font-semibold">{monthShort(b.date.slice(0, 7), lang)}</span>
    </span>
    <Avatar src={p ? p.photo || null : photoSrc(b.s.photo)} name={p ? p.name : b.s.full_name} size={44} />
    <span className="min-w-0 flex-1">
      <span className="block truncate font-semibold text-slate-900 group-hover:text-pra-blue">{name}{!known && <span className="font-normal text-slate-500"> {b.s.full_name}</span>}</span>
      <span className="block truncate text-xs text-slate-500">{[p ? jobLabel(p.job, lang) || t('bdStaff') : b.s.level, b.age != null && t(n < 0 ? 'bdTurned' : 'bdTurns', { n: b.age })].filter(Boolean).join(' · ')}</span>
    </span>
    <span className="flex-none text-right text-xs">
      <span className={`block text-sm font-semibold ${isToday ? 'text-pink-700' : 'text-slate-700'}`}>{when || weekdayWords(b.date, lang)}</span>
      <span className="block text-slate-500">{[when && weekdayWords(b.date, lang), !isClassDay(calendar, b.date) && t('bdNoClasses')].filter(Boolean).join(' · ')}</span>
    </span>
  </>)
  const cls = `group flex items-center gap-3 px-3 py-2.5 sm:px-4 ${n < 0 ? 'opacity-60' : ''} ${isToday ? 'bg-pink-50' : ''}`
  return <li>{p ? <div className={cls}>{inside}</div> : <Link to={`/students?student=${b.s.id}`} className={`${cls} hover:bg-slate-50`}>{inside}</Link>}</li>
}

function Group({ title, rows, today, calendar }) {
  if (!rows.length) return null
  return (
    <section className="card overflow-hidden">
      <h2 className="border-b border-slate-100 px-4 py-3 text-base font-bold text-slate-800">{title} <span className="font-semibold text-slate-400">{rows.length}</span></h2>
      <ul className="divide-y divide-slate-100">{rows.map((b) => <Row key={`${(b.staff || b.s).id}${b.date}`} b={b} today={today} calendar={calendar} />)}</ul>
    </section>
  )
}

const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1)

export default function Birthdays() {
  const { t, lang } = useT()
  const { loading, students, schedule, calendar } = useData()
  const { me, isOffice, myYearGroups } = useAuth()
  const today = useToday()
  const [params, setParams] = useSearchParams()
  const [staff, setStaff] = useState([])
  const [withStaff, setWithStaff] = useState(true)
  useEffect(() => {
    if (!isOffice) return
    let alive = true
    db.staff.list().then((rows) => alive && setStaff(rows), () => {}) // no staff log yet: the students only
    return () => { alive = false }
  }, [isOffice])

  // A teacher starts on their classes, the homeroom first; the office on everyone.
  const homeroom = useMemo(() => classLevels(schedule, me?.homeroom_groups), [schedule, me])
  const mine = homeroom.length ? homeroom : isOffice ? [] : myYearGroups || []
  const picked = params.get('class') || (!isOffice && mine.length ? 'mine' : 'all')
  const month = isMonth(params.get('month')) ? params.get('month') : ''
  const set = (k, v) => setParams((p) => { const n = new URLSearchParams(p); if (v) n.set(k, v); else n.delete(k); return n }, { replace: true })
  if (loading) return <Spinner />

  const staffDays = staff.some((p) => p.birthday)
  const kids = students.filter((s) => picked === 'all' || (picked === 'mine' ? mine.includes(s.level) : s.level === picked))
  const showStaff = withStaff && staffDays && picked === 'all'
  const between = (from, to) => [...birthdaysBetween(kids, from, to), ...(showStaff ? staffBirthdaysBetween(staff, from, to) : [])].sort((a, b) => a.date.localeCompare(b.date))
  const thisMonth = today.slice(0, 7)
  const months = Array.from({ length: AHEAD }, (_, i) => monthAfter(thisMonth, i)).map((key) => ({ key, n: between(`${key}-01`, lastOfMonth(key)).length }))
  const levels = LEVELS.filter((l) => students.some((s) => s.level === l && birthdaysBetween([s], today, addDays(today, 365)).length))
  const missing = withoutBirthday(kids)

  const week = addDays(today, 7)
  const groups = month ? [{ id: month, title: capital(monthWords(month, lang, true)), rows: between(`${month}-01`, lastOfMonth(month)) }] : [
    { id: 'today', title: t('today'), rows: between(today, today) },
    { id: 'week', title: t('bdWeek'), rows: between(addDays(today, 1), week) },
    ...Array.from({ length: 3 }, (_, i) => monthAfter(week.slice(0, 7), i)).map((key, i) => ({
      id: key, title: i === 0 && key === thisMonth ? t('bdLaterIn', { month: monthWords(key, lang) }) : capital(monthWords(key, lang, true)),
      rows: between(i === 0 ? addDays(week, 1) : `${key}-01`, lastOfMonth(key)),
    })),
  ]
  const none = groups.every((g) => !g.rows.length)
  const tab = (key, label, n) => (
    <button key={key || 'soon'} type="button" aria-pressed={month === key} onClick={() => set('month', key)}
      className={`flex-none rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${month === key ? 'bg-pra-blue text-white' : 'text-slate-600 hover:bg-white hover:text-slate-900'}`}>
      {label}{n != null && <span className={`ml-1.5 font-medium tabular-nums ${month === key ? 'text-white/80' : 'text-slate-400'}`}>{n}</span>}
    </button>
  )

  return (
    <div className="space-y-5">
      <PageHeader title={t('bdNav')} subtitle={t('bdSubtitle')}>
        {staffDays && picked === 'all' && <Checkbox checked={withStaff} onChange={setWithStaff} label={t('bdWithStaff')} />}
        <select className="input !w-auto" value={picked} onChange={(e) => set('class', e.target.value)} aria-label={t('bdClass')}>
          <option value="all">{t('bdEveryone')}</option>
          {mine.length > 0 && <option value="mine">{t(homeroom.length ? 'bdHomeroom' : 'bdMine')}</option>}
          {levels.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
      </PageHeader>

      <div className="-mx-4 flex gap-1 overflow-x-auto px-4 no-scrollbar lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label={t('bdNav')}>
        {tab('', t('bdSoon'))}
        {months.map((m) => tab(m.key, monthShort(m.key, lang), m.n))}
      </div>

      {none ? <Empty text={month ? t('bdNoneMonth') : t('bdNoneSoon')} /> : (
        <div className={month ? 'max-w-2xl' : 'grid items-start gap-5 xl:grid-cols-2'}>
          {groups.map((g) => <Group key={g.id} title={g.title} rows={g.rows} today={today} calendar={calendar} />)}
        </div>
      )}

      {missing.length > 0 && (
        <p className="text-sm text-slate-600">{t('bdMissing')} {missing.map((s, i) => <span key={s.id}>{i > 0 && ', '}<Link className="font-semibold text-pra-blue hover:underline" to={`/students?student=${s.id}`}>{s.nickname || s.full_name}</Link></span>)}</p>
      )}
    </div>
  )
}
