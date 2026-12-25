import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PlusCircle, Users, CalendarCheck, CalendarDays, CalendarX, CalendarOff, ClipboardList, ClipboardCheck, ArrowRight, Check, Sun, Sprout, FileSignature, ListTodo, Plane, Shapes, ShieldCheck, MailWarning, Footprints, Mail, MapPin, CalendarPlus, Globe, Search, Cake, DoorOpen, Receipt, Presentation } from 'lucide-react'
import { db } from '../lib/db'
import { useT } from '../lib/i18n'
import { useData } from '../lib/DataContext'
import { useAuth } from '../lib/AuthContext'
import { useToast } from '../lib/toast'
import { fmt, fmtDate } from '../lib/money'
import { owed, periodText } from '../lib/invoiceStatus'
import { LEVELS } from '../lib/fees'
import { splitSubjectKey } from '../data/staff'
import { isEnrolled, notExpected } from '../lib/studentRecords'
import { onTrial, trialsFor } from '../lib/trial'
import { trialFamilies, flagDaysOf, useTrialTemplate } from '../lib/trialMail'
import { openQuickFind } from '../lib/quickFind'
import TrialDays from '../components/home/TrialDays'
import WaitingCard from '../components/home/WaitingCard'
import HomeBirthdays from '../components/home/HomeBirthdays'
import { birthdaysBetween } from '../lib/birthdays'
import { finishingThisQuarter, isClassDay, isMakeupDay, nextClassDay } from '../lib/studentDates'
import { withOpenSteps } from '../lib/onboarding'
import { summarize } from '../lib/leads'
import { summarizeTodos } from '../lib/todos'
import { listNewsletterJobs, mailerStatus, withAge, isApprover, MAILER_LATE_MINUTES } from '../lib/mail'
import { tripOn, statusOn, travelingOn, tripLine, TRAVEL } from '../lib/travel'
import { useOffDays, sessionsToday, sameEmail, activityName, timeText, currentTerm } from '../lib/eca'
import { teacherDay, teacherDayOn, todayIndex, isNow, subjectTone, splitWho, sameTeacher } from '../lib/schedule'
import { formOf, pickupList } from '../lib/pickups'
import { currentPeriod, reportWork, studentSections, HOMEROOM_PART, WRITING } from '../lib/report/utils'
import { Card, StatusChip, Empty, Spinner } from '../components/ui'
import { WritingTags, WRITING_PARTS } from '../components/report/WritingTags'
import CornerReminder from '../components/newsletter/CornerReminder'
import HomeLessonsCard from '../components/lessons/HomeLessonsCard'
import { useLessonCounts } from '../components/lessons/useLessonCounts'
import HomeCoverCard from '../components/cover/HomeCoverCard'
import HomeFormsCard from '../components/enrollments/HomeFormsCard'
import BackupLine from '../components/BackupLine'
import { useToday } from '../components/attendance/useToday'
import { dayWords } from '../components/birthdays/words'
import { ACCESS_ROLES } from '../data/staff'
import { savesSettled } from '../lib/report/autosave'

// The home page. A teacher sees, in this order: today's lessons, then
// attendance and report writing side by side (each its own card, nothing
// mixed), then a plain list of the classes they teach. The office sees what waits
// for a person, trial children and new students by day, the same attendance and
// report cards, and the invoice figures.

const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const levelIndex = (l) => { const i = LEVELS.indexOf(l); return i < 0 ? 99 : i }
const byLevel = (a, b) => levelIndex(a) - levelIndex(b)
const CommentIcon = WRITING_PARTS[0].Icon
const DescriptionIcon = WRITING_PARTS[1].Icon

// ---------------------------------------------------------------------------
// Data

/**
 * Today's attendance progress for the given year groups. A student who is traveling today is A(T) already: marked, and one of the absent.
 * A trial student on a trial day is in class, so on the register (lib/trial.js).
 * Read again when the page is looked at again: the registers fill in during the morning, and a tab
 * left open overnight must not show yesterday's as today's.
 * `off`: no classes today (a weekend, or closed on the academic calendar), so nothing to register,
 * unless someone has been marked. `makeup`: a make-up day nobody has marked yet. PRA may be open, so the day's
 * lessons and the register stay on the page, without a word that they are due.
 */
function useTodayAttendance(students, trips, calendar) {
  const day = useToday()
  const [read, setRead] = useState({ day: null, marks: null })
  useEffect(() => {
    let alive = true
    const look = () => db.attendance.list({ date: day })
      .then((rows) => alive && setRead({ day, marks: new Map(rows.map((m) => [m.student_id, m])) }))
      .catch(() => alive && setRead((cur) => (cur.day === day && cur.marks ? cur : { day, marks: null })))
    look()
    const onShow = () => { if (document.visibilityState === 'visible') look() }
    document.addEventListener('visibilitychange', onShow)
    return () => { alive = false; document.removeEventListener('visibilitychange', onShow) }
  }, [day])
  const marks = read.day === day ? read.marks : null
  const failed = read.day === day && !read.marks
  const quiet = !isClassDay(calendar, day) && !marks?.size
  const makeup = quiet && isMakeupDay(calendar, day)
  const off = quiet && !makeup
  const rows = (groups) => groups.map((g) => {
    const markOf = (k) => marks?.get(k.id)
    // Before a start date or after an expected end date a student is not expected, unless someone marked them (as on the register).
    const kids = students.filter((s) => (isEnrolled(s) || onTrial(s, day)) && s.level === g && (!notExpected(s, day) || markOf(s)))
    const states = kids.map((k) => statusOn(markOf(k), tripOn(trips, k.id, day))).filter(Boolean)
    return { g, total: kids.length, marked: states.length, absent: states.filter((st) => st === 'absent' || st === TRAVEL).length, travel: states.filter((st) => st === TRAVEL).length, loaded: !!marks, failed, off }
  })
  return { rows, off, makeup, day }
}

/** 'No classes today · next class day Tue 5 Jan' for the greeting band, at a weekend or on a closed day. */
const closedFact = (next, t, lang) => ({ icon: CalendarOff, text: next ? t('hmClosed', { date: dayWords(next, lang) }) : t('noClassesToday') })

/** 'Traveling: Helios (Australia · until Fri 30 Oct)' for the greeting band, or nothing when nobody is away today. */
function travelFact(trips, students, t, lang) {
  // Before a start date or after an expected end date a student is not expected, so a trip then is not listed (as on the register).
  const day = todayIso()
  const away = travelingOn(trips, students.filter((s) => isEnrolled(s) && !notExpected(s, day)), day)
  if (!away.length) return null
  const names = away.slice(0, 4).map((x) => `${x.s.nickname || x.s.full_name} (${tripLine(x.trip, lang)})`).join(', ')
  return { icon: Plane, to: '/attendance', text: t('travelingNow', { names: away.length > 4 ? `${names} +${away.length - 4}` : names }) }
}

/** 'On trial today: Mai (Year 3)' for the greeting band, or nothing when no trial student is in class today. */
function trialFact(trials, t) {
  if (!trials.today.length) return null
  const names = trials.today.slice(0, 4).map(({ s }) => `${s.nickname || s.full_name} (${s.level})`).join(', ')
  return { icon: Footprints, to: '/attendance', text: t('trialHomeToday', { names: trials.today.length > 4 ? `${names} +${trials.today.length - 4}` : names }) }
}

/** "Birthday today: Mia" on the greeting band, of the children given. */
function birthdayFact(students, t) {
  const today = todayIso()
  const names = birthdaysBetween(students, today, today).map((b) => b.s.nickname || b.s.full_name)
  return names.length > 0 && { icon: Cake, to: '/birthdays', text: t(names.length === 1 ? 'bdFactOne' : 'bdFact', { names: names.join(', ') }) }
}

/**
 * 'ECA today: Table Games 3:30–4:15 pm' when an ECA meets today: a teacher's own, or every one
 * for the office. In the week before a term starts the office sees when it starts.
 */
function ecaFact(eca, offDays, { email, office }, t, lang) {
  if (!offDays) return null
  const { term, list } = sessionsToday(eca, offDays)
  const mine = office ? list : list.filter((a) => sameEmail(a.teacher_email, email))
  if (mine.length) {
    return { icon: Shapes, to: mine.length === 1 ? `/eca?activity=${mine[0].id}` : '/eca', text: t('ecaHomeToday', { names: `${mine.map((a) => activityName(a, lang)).join(', ')} · ${timeText(term, lang)}` }) }
  }
  const next = currentTerm(eca.terms)
  const days = next ? daysUntil(next.from_date) : null
  if (office && days != null && days > 0 && days <= 7) {
    const [y, m, d] = next.from_date.split('-').map(Number)
    return { icon: Shapes, to: '/eca', text: t('ecaHomeStarts', { date: new Date(y, m - 1, d).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) }) }
  }
  return null
}

/**
 * This person's own report parts for the current period. `hidden` when nothing is
 * assigned to them on the Teachers page; `work` is null while loading.
 */
function useReportWork() {
  const { reportSettings: settings, students, teachers } = useData()
  const { me } = useAuth()
  const [work, setWork] = useState(null)
  const period = settings ? currentPeriod(settings) : null
  const subjects = me?.subjects || []
  const homerooms = (me?.homeroom_groups || []).filter((g) => g !== '*') // '*' is edit access, not an assignment
  const hidden = !period || (!subjects.length && !homerooms.length)
  const periodLabel = period?.label

  useEffect(() => {
    if (hidden) return
    let alive = true
    const groups = [...new Set([...homerooms, ...subjects.map((k) => splitSubjectKey(k)[1]).filter(Boolean)])]
    savesSettled() // a report just left may still be saving; the count here should have it
      .then(() => db.reports.list({ school_year: settings.schoolYear, period_label: periodLabel, year_group: groups }))
      .then(async (mine) => {
        const [saved, notes] = await Promise.all([
          mine.length ? db.sections.list({ report_id: mine.map((r) => r.id) }) : [],
          // The period's course descriptions, one task each for the areas that need one.
          mine.length ? db.courseNotes.list({ school_year: settings.schoolYear, period_label: periodLabel }) : [],
        ])
        // A partial-day student's academic sections are not part of their report.
        const ss = mine.flatMap((r) => studentSections(settings, saved.filter((x) => x.report_id === r.id), students.find((st) => st.id === r.student_id)))
        return reportWork(settings, mine, ss, { subjects, homeroom_groups: homerooms, notes, teachers })
      })
      .then((w) => alive && setWork(w))
      .catch(() => alive && setWork({ error: true, done: 0, total: 0, groups: [] }))
    return () => { alive = false }
  }, [settings, periodLabel, me, hidden]) // eslint-disable-line react-hooks/exhaustive-deps

  return { hidden, period, work }
}

const daysUntil = (iso) => {
  const [y, m, d] = String(iso).split('-').map(Number)
  const now = new Date()
  return Math.round((new Date(y, m - 1, d) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000)
}

// ---------------------------------------------------------------------------
// Building blocks

/** Greeting band: brand gradient, the date, and a line of today's numbers. */
function Hero({ name, subtitle, facts = [] }) {
  const { t, lang } = useT()
  const h = new Date().getHours()
  const hello = lang === 'vi' ? 'Xin chào' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
  const date = new Date().toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-pra-navy via-pra-blue to-pra-green px-5 py-5 text-white shadow-sm sm:px-6">
      <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10" />
      <div className="pointer-events-none absolute -bottom-20 right-24 h-44 w-44 rounded-full bg-white/10" />
      {/* On a laptop the same box stands at the top of the menu. */}
      <button type="button" aria-haspopup="dialog" onClick={openQuickFind}
        className="relative mb-4 flex h-11 w-full items-center gap-2.5 rounded-xl bg-white px-4 text-left text-sm text-slate-600 shadow-sm hover:text-slate-900 focus-visible:outline-white sm:absolute sm:right-6 sm:top-1/2 sm:mb-0 sm:w-60 sm:-translate-y-1/2 lg:hidden">
        <Search size={18} className="flex-none text-pra-blue" /> {t('qfButton')}
      </button>
      <div className="relative sm:mr-64 lg:mr-0">
        <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/70">{t('appName')} · {date}</div>
        <h1 className="mt-1 text-3xl font-black tracking-tight">{hello}{name ? `, ${name}` : ''}</h1>
        {subtitle && <p className="mt-1 text-sm text-white/80">{subtitle}</p>}
        {facts.filter(Boolean).length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {facts.filter(Boolean).map((f, i) => {
              const cls = 'inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm ring-1 ring-white/20'
              return f.to
                ? <Link key={i} to={f.to} className={`${cls} hover:bg-white/25`}>{f.icon && <f.icon size={13} />} {f.text}</Link>
                : <span key={i} className={cls}>{f.icon && <f.icon size={13} />} {f.text}</span>
            })}
          </div>
        )}
      </div>
    </section>
  )
}

/** A card with a coloured icon badge in its title. */
function Section({ icon: Icon, tone, title, subtitle, action, children, className = '' }) {
  return (
    <Card className={className} subtitle={subtitle} actions={action}
      title={<span className="flex items-center gap-2.5"><span className={`flex h-8 w-8 flex-none items-center justify-center rounded-xl ${tone}`}><Icon size={17} /></span>{title}</span>}>
      {children}
    </Card>
  )
}

/** A thin progress bar. */
function Bar({ value, total, tone = 'bg-pra-green', className = '' }) {
  const pct = total ? Math.round((value / total) * 100) : 0
  return <div className={`h-2 overflow-hidden rounded-full bg-slate-100 ${className}`}><div className={`h-full rounded-full transition-all ${tone}`} style={{ width: `${pct}%` }} /></div>
}

/**
 * What this person teaches (and their duties) today, from the schedule. With no classes today it is the next
 * class day's, and says so (`date`). Hidden for people who are not on the schedule.
 */
function TodayCard({ items, onSchedule, date, closed }) {
  const { t, lang } = useT()
  // Drawn again each minute, so the green ring moves on with the lessons.
  const [, tick] = useState(0)
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 60000); return () => clearInterval(id) }, [])
  if (!onSchedule) return null
  return (
    <Section icon={Sun} tone="bg-sky-100 text-sky-700" title={closed ? t('hmNextDay', { date: dayWords(date, lang) }) : t('today')} action={<Link to="/schedule" className="btn-ghost flex-none whitespace-nowrap text-xs">{t('fullSchedule')} <ArrowRight size={14} /></Link>}>
      {!items.length ? <p className="text-sm text-slate-500">{t(closed ? 'noLessonsThen' : 'noLessonsToday')}</p> : (
        <ul className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((x, i) => (
            <li key={i} className={`flex items-center gap-3 rounded-lg border px-3 py-1.5 text-sm ${x.kind === 'homeroom' ? 'border-slate-200 bg-slate-50 text-slate-600' : subjectTone(x.s)} ${!closed && isNow(x.time) ? 'ring-2 ring-pra-green' : ''}`}>
              <span className="w-[5.5rem] flex-none text-xs font-semibold tabular-nums opacity-70">{x.time}</span>
              <span className="min-w-0">
                <span className="flex min-w-0 items-center gap-1">
                  <span className="line-clamp-3 font-semibold leading-snug">{x.s || (x.booking ? t('roomBooked') : '')}</span>
                  {(x.moved || x.booking) && <span className="flex-none rounded bg-amber-200 p-0.5 text-amber-900" title={x.moved ? t('roomMovedShort') : t('roomBooked')} aria-label={x.moved ? t('roomMovedShort') : t('roomBooked')}>{x.moved ? <MapPin size={11} /> : <CalendarPlus size={11} />}</span>}
                </span>
                {/* A changed room comes first, in bold, so it is not the part cut off. */}
                {(x.classes.length > 0 || x.booking) && (
                  <span className="line-clamp-2 text-[11px] leading-snug opacity-75">
                    {x.moved ? (<><b className="font-bold">{x.room}</b>{x.classes.length > 0 && ` · ${x.classes.join(', ')}`}</>) : [x.classes.join(', '), x.room].filter(Boolean).join(' · ')}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}

/** Today's register, one row per class: how many are marked, who is absent, and whether it is done. Not shown on a day with no classes. */
function AttendanceCard({ rows: all, homerooms = [] }) {
  const { t } = useT()
  // Only classes with someone to register; a year group with no enrolled students is left out.
  const rows = all.filter((r) => r.total > 0)
  const loaded = all[0]?.loaded
  const marked = rows.reduce((n, r) => n + r.marked, 0)
  const total = rows.reduce((n, r) => n + r.total, 0)
  const status = (r) => {
    if (!r.total) return { label: t('noStudentsYet'), tone: 'bg-slate-100 text-slate-500' }
    if (r.marked >= r.total) return { label: t('registerDone'), tone: 'bg-green-100 text-green-800', done: true }
    if (r.marked > 0) return { label: t('registerInProgress'), tone: 'bg-amber-100 text-amber-800' }
    return { label: t('registerNotTaken'), tone: 'bg-slate-100 text-slate-600' }
  }
  const count = (r) => `${r.marked}/${r.total} ${t('students').toLowerCase()}${r.absent ? ` · ${t('nAbsent', { n: r.absent })}` : ''}`
  return (
    <Section icon={CalendarCheck} tone="bg-amber-100 text-amber-700" title={t('attendanceToday')}
      subtitle={loaded ? t('markedOf', { done: marked, total }) : undefined}
      action={<Link to="/attendance" className="btn-ghost flex-none whitespace-nowrap text-xs">{t('takeAttendance')} <ArrowRight size={14} /></Link>}>
      {all[0]?.failed ? <p className="text-sm text-red-600">{t('errorLoad')}</p> : !loaded ? <Spinner /> : !rows.length ? <p className="text-sm text-slate-500">{t('noStudentsYet')}</p> : (
        <ul className="divide-y divide-slate-100">
          {rows.map((r) => {
            const s = status(r)
            return (
              <li key={r.g}>
                <Link to={`/attendance?group=${encodeURIComponent(r.g)}`} className="group -mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-slate-50">
                  <span className="min-w-0 flex-1 sm:w-28 sm:flex-none">
                    <span className="block font-semibold text-slate-800">{r.g}</span>
                    {homerooms.includes(r.g) && <span className="block text-[11px] font-semibold uppercase tracking-wide text-amber-700">{t('homeroomTeacher')}</span>}
                    <span className="block text-xs tabular-nums text-slate-500 sm:hidden">{count(r)}</span>
                  </span>
                  {/* No room for a bar on a phone: the numbers are under the class there. */}
                  <span className="hidden min-w-0 flex-1 sm:block">
                    <Bar value={r.marked} total={r.total} tone={s.done ? 'bg-pra-green' : 'bg-amber-400'} />
                    <span className="mt-1 block text-xs tabular-nums text-slate-500">{count(r)}</span>
                  </span>
                  <span className={`chip flex-none ${s.tone}`}>{s.done && <Check size={12} className="mr-1" />}{s.label}</span>
                  <ArrowRight size={14} className="flex-none text-slate-300 group-hover:text-pra-blue" />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </Section>
  )
}

// A report period by its name: "Quarter 2" is "Quý 2" in Vietnamese, as on the invoices.
const quarterWord = (label, lang) => (lang === 'vi' ? String(label).replace(/^Quarter (?=\d$)/, 'Quý ') : label)

const finished = (a) => a.done === a.total && (!a.description || a.description.done)

/** One class's areas in the report table: what is done for each student and whether the course description is written. */
function AreaRow({ area: a, t }) {
  const homeroom = a.key === HOMEROOM_PART
  const writing = homeroom ? WRITING.specialist : a.writing || WRITING[a.tier] || WRITING.vocational
  const studentsDone = a.done === a.total
  const unit = writing.comment ? t('commentsWord') : t('writingLevels')
  return (
    <tr className="border-t border-slate-100">
      <td className="py-1.5 pr-3 text-sm text-slate-800">
        <span className="inline-flex items-center gap-1.5">{homeroom ? t('homeroomComment') : a.name}{!homeroom && <WritingTags writing={writing} compact size={11} />}</span>
      </td>
      <td className="whitespace-nowrap py-1.5 pr-3 text-right text-sm tabular-nums">
        {a.total === 0 ? <span className="text-slate-300">—</span> : studentsDone
          ? <span className="font-semibold text-green-700"><Check size={13} className="mr-0.5 inline" />{a.done}/{a.total}</span>
          : <span className="font-semibold text-amber-700">{a.done}/{a.total} <span className="hidden font-normal text-slate-500 sm:inline">{unit}</span></span>}
      </td>
      <td className="py-1.5 text-right text-sm">
        {!a.description ? <span className="text-slate-300">—</span> : a.description.done
          ? <span className="font-semibold text-green-700"><Check size={13} className="inline" /></span>
          : <span className="chip bg-amber-100 text-amber-800">{t('writingToWrite')}</span>}
      </td>
    </tr>
  )
}

/** How much report writing is left for this person: overall, then a small table per class. */
function ReportWorkCard({ period, work }) {
  const { t, lang } = useT()
  const days = daysUntil(period.end)
  const end = new Date(`${period.end}T00:00:00`).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB', { day: 'numeric', month: 'short' })
  const subtitle = `${quarterWord(period.label, lang)} · ${days > 1 ? t('periodEndsIn', { date: end, days }) : days >= 0 ? t('periodEndsSoon', { date: end }) : t('periodEnded', { date: end })}`
  const left = work ? work.total - work.done : 0
  const pct = work?.total ? Math.round((work.done / work.total) * 100) : 0
  return (
    <Section icon={ClipboardList} tone="bg-indigo-100 text-indigo-700" title={t('yourReports')} subtitle={subtitle}
      action={<Link to="/reports" className="btn-ghost flex-none whitespace-nowrap text-xs">{t('openReports')} <ArrowRight size={14} /></Link>}>
      {!work ? <Spinner /> : work.error ? <p className="text-sm text-red-600">{t('errorLoad')}</p> : !work.total ? (
        <p className="text-sm text-slate-500">{t('reportsNotCreated', { period: quarterWord(period.label, lang) })}</p>
      ) : (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            {left ? (
              <span className="text-slate-800"><span className="text-3xl font-black tabular-nums">{left}</span> <span className="text-sm font-semibold">{t(left === 1 ? 'reportPartLeft' : 'reportPartsLeft')}</span></span>
            ) : <span className="text-lg font-black text-green-700">{t('reportsAllDone')}</span>}
            <span className="text-xs text-slate-500">{t('reportPartsDone', { done: work.done, total: work.total, pct })}</span>
          </div>
          <Bar value={work.done} total={work.total} className="mt-2 h-2.5" />
          <table className="mt-4 w-full">
            <thead>
              <tr className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="pb-1 pr-3 text-left font-semibold">{t('learningArea')}</th>
                <th className="pb-1 pr-3 text-right font-semibold"><CommentIcon size={12} className="mr-1 inline text-violet-600" />{t('eachStudent')}</th>
                <th className="pb-1 text-right font-semibold"><DescriptionIcon size={12} className="mr-1 inline text-emerald-600" />{t('writingDescription')}</th>
              </tr>
            </thead>
            {[...work.groups].sort((a, b) => byLevel(a.yearGroup, b.yearGroup)).map((g) => {
              const groupLeft = g.total - g.done
              return (
                <tbody key={g.yearGroup}>
                  <tr className="bg-slate-50/80">
                    <td colSpan={3} className="rounded-lg px-2 py-1.5">
                      <Link to={`/reports?group=${encodeURIComponent(g.yearGroup)}`} className="group flex items-center gap-2 text-sm">
                        <span className="font-bold text-slate-800">{g.yearGroup}</span>
                        <span className={`text-xs ${groupLeft ? 'text-amber-700' : 'text-green-700'}`}>{groupLeft ? t('nLeft', { n: groupLeft }) : t('reportsAllDone')}</span>
                        <ArrowRight size={13} className="ml-auto text-slate-300 group-hover:text-pra-blue" />
                      </Link>
                    </td>
                  </tr>
                  {/* Unfinished areas first. */}
                  {[...g.areas].sort((a, b) => finished(a) - finished(b)).map((a) => <AreaRow key={a.key} area={a} t={t} />)}
                </tbody>
              )
            })}
          </table>
        </>
      )}
    </Section>
  )
}

/** Today's register and the report writing, side by side when both are there. */
function WorkRow({ attendance, reports }) {
  if (!attendance && reports.hidden) return null
  return (
    <div className={`grid items-start gap-6 ${attendance && !reports.hidden ? 'xl:grid-cols-2' : ''}`}>
      {attendance}
      {!reports.hidden && <ReportWorkCard period={reports.period} work={reports.work} />}
    </div>
  )
}

/** The classes on this person's Teachers row: each year group with its learning areas and what they need. */
function ClassesCard({ byGroup, homerooms, settings }) {
  const { t } = useT()
  const subjectName = (k) => (settings?.subjects || []).find((s) => s.key === k)?.name || k
  const groups = Object.keys(byGroup).sort(byLevel)
  return (
    <Section icon={Users} tone="bg-emerald-100 text-emerald-700" title={t('yourClasses')} subtitle={t('yourClassesHint')}>
      <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {groups.map((g) => (
          <li key={g} className="rounded-xl border border-slate-200 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-slate-800">{g}</span>
              {homerooms.includes(g) && <span className="chip bg-amber-100 text-amber-800">{t('homeroomTeacher')}</span>}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {byGroup[g].map((s) => <span key={s} className="chip gap-1 bg-slate-100 text-slate-700">{subjectName(s)} <WritingTags settings={settings} subjectKey={s} compact size={11} /></span>)}
              {!byGroup[g].length && <span className="text-xs text-slate-400">{t('homeroomComment')}</span>}
            </div>
          </li>
        ))}
      </ul>
    </Section>
  )
}

// ---------------------------------------------------------------------------
// Pages

export default function Home() {
  const { isOffice } = useAuth()
  return isOffice ? <OfficeHome /> : <TeacherHome />
}

/** The pages the office opens most: a row of four buttons, two by two on a phone. */
function Shortcut({ to, icon: Icon, title }) {
  return (
    <Link to={to} className="card flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-semibold leading-snug text-slate-800 transition-colors hover:border-pra-blue hover:text-pra-navy">
      <Icon size={18} className="flex-none text-pra-blue" /><span className="min-w-0">{title}</span>
    </Link>
  )
}

/**
 * Today's lessons for `me` from the schedule, or the next class day's when there are no classes today
 * (`closed`), and whether they appear on it at all this week.
 * That day's room bookings move a lesson's room, and the person's own bookings are added.
 */
function useTodayLessons({ off, day: today }) {
  const { schedule, calendar } = useData()
  const { me } = useAuth()
  const date = off ? nextClassDay(calendar, today) : today
  const day = date ? todayIndex(new Date(`${date}T00:00:00`)) : -1
  const [bookings, setBookings] = useState([])
  useEffect(() => {
    if (!me || day < 0) return undefined
    let live = true
    // Nothing to show while the booking table is not set up, or for an account that cannot read it.
    db.roomBookings.between(date, date).then((list) => { if (live) setBookings(list || []) }, () => { if (live) setBookings([]) })
    return () => { live = false }
  }, [me, day, date])
  const mine = (b) => (!!me?.email && (b.created_by || '').toLowerCase() === me.email.toLowerCase()) || splitWho(b.who).some((n) => sameTeacher(n, me?.name))
  const items = schedule && me?.name && day >= 0 ? teacherDayOn(schedule, me.name, day, { date, bookings, mine }) : []
  const onSchedule = !!(schedule && me?.name && day >= 0 && [0, 1, 2, 3, 4].some((d) => teacherDay(schedule, me.name, d).length))
  return { items, onSchedule, date, closed: off }
}

function OfficeHome() {
  const { t, lang } = useT()
  const data = useData()
  const { me } = useAuth()
  const offDays = useOffDays()
  const [invoices, setInvoices] = useState(null) // null until they are in; the page does not wait for them
  const [noInvoices, setNoInvoices] = useState(false) // they could not be read
  const [leadRows, setLeadRows] = useState(null)
  const [webWaiting, setWebWaiting] = useState(0)
  const [forms, setForms] = useState(null)
  const [todos, setTodos] = useState(null)
  const [pickups, setPickups] = useState(null) // { rows, checks } of the Authorized pickups page
  const [toApprove, setToApprove] = useState(0)
  const [mailer, setMailer] = useState(null)
  const [unread, setUnread] = useState([]) // what could not be read: said on the card, not taken for nothing to do
  const missed = (key) => setUnread((list) => (list.includes(key) ? list : [...list, key]))
  const trialTpl = useTrialTemplate()
  const toast = useToast()
  const today = useTodayAttendance(data.students, data.travel, data.calendar)
  const reports = useReportWork()
  const lessons = useTodayLessons(today)
  const requests = useLessonCounts()
  // Set to Enrolled / Didn't join on the trial card: the status only, the trial days stay (lib/trial.js).
  // Enrolled moves the family's lead to Enrolled, as a save in the student window does (pages/Students.jsx);
  // the student is saved even when the lead cannot be read or changed, and that is said.
  const setTrialOutcome = async (s, status) => {
    const name = s.nickname || s.full_name
    if (!confirm(t(status === 'active' ? 'trialSetEnrolledConfirm' : 'trialSetPastConfirm', { name }))) return
    try { await db.students.patch(s.id, { status }) } catch (e) { toast.error(e.message || String(e)); return }
    let lead = null
    let leadError = null
    if (status === 'active' && s.lead_id) {
      try {
        lead = await db.leads.get(s.lead_id)
        if (lead && (lead.stage !== 'enrolled' || lead.archived)) await db.leads.patch(lead.id, { stage: 'enrolled', archived: false, updated_by: me?.email || null })
      } catch (e) { leadError = e }
    }
    await data.refresh(true)
    toast(t('studentSaved', { name }))
    if (leadError) {
      const error = leadError.message || String(leadError)
      toast.error(lead ? t('leadEnrolledFailed', { name: lead.family, error }) : t('leadEnrolledUnread', { name, error }))
    }
  }

  useEffect(() => { db.invoices.list().then(setInvoices).catch(() => setNoInvoices(true)) }, [])
  useEffect(() => { db.leads.list().then(setLeadRows).catch(() => missed('leadsNav')) }, [])
  useEffect(() => { db.webMessages.list({ done_at: null }).then((ms) => setWebWaiting(ms.length)).catch(() => missed('hmWeb')) }, [])
  useEffect(() => { db.enrollments.list().then(setForms).catch(() => missed('enrollNav')) }, [])
  useEffect(() => { Promise.all([db.pickups.list(), db.pickups.checks()]).then(([rows, checks]) => setPickups({ rows, checks })).catch(() => missed('puNav')) }, [])
  const leads = leadRows ? summarize(leadRows) : null
  const formsToCheck = (forms || []).filter((f) => !f.checked_at).length

  useEffect(() => { db.todos.list().then((ts) => setTodos(summarizeTodos(ts, me?.email || ''))).catch(() => missed('todoNav')) }, [me?.email])
  // The emails The Current sends: newsletters for Seth and Bowen to approve,
  // and emails stuck because the mailer script in admin@ is not running.
  useEffect(() => {
    if (isApprover(me)) listNewsletterJobs().then((m) => setToApprove(Object.values(m).filter((j) => j.status === 'waiting').length)).catch(() => setToApprove(0))
    mailerStatus().then((st) => setMailer(withAge(st))).catch(() => setMailer(null))
  }, [me])
  const mailStuck = mailer && !mailer.offline && mailer.ready > 0 && (mailer.mins === null || mailer.mins > MAILER_LATE_MINUTES)

  if (data.loading) return <Spinner />

  const live = (invoices || []).filter((i) => i.status !== 'void')
  const invoiced = live.reduce((s, i) => s + (Number(i.total) || 0), 0)
  const collected = live.reduce((s, i) => s + (Number(i.paid) || 0), 0)
  const outstanding = invoiced - collected
  const overdue = live.filter((i) => owed(i, today.day).late).length
  const recent = [...live].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')).slice(0, 8)
  const enrolled = data.students.filter(isEnrolled)
  // A class with only a trial student in it today still has a register to take.
  const groups = [...new Set([...enrolled, ...data.students.filter((s) => onTrial(s, todayIso()))].map((s) => s.level).filter(Boolean))].sort(byLevel)
  const att = today.rows(groups)
  const trials = trialsFor(data.students)
  // Trial families whose trial-day email is due (lib/trialMail.js): counted here, written on the trial card.
  const trialMailDue = trialFamilies(data.students, data.families, { flagDays: flagDaysOf(trialTpl) }).filter((g) => g.urgent).length
  const toRegister = att.filter((x) => x.total && x.marked < x.total).length
  // Enrolled students expected to finish by the end of this quarter: the line opens them on the Students page.
  const finishing = finishingThisQuarter(data.students, data.calendar).students.length
  // New students with steps still open on their checklist: the line opens them on the Students page.
  const newSteps = !invoices && !noInvoices ? 0 : withOpenSteps(data.students, { families: data.families, invoices, enrollments: forms, leads: leadRows, schoolYear: data.fees?.schoolYear }).length

  // Enrolled students with nobody named to collect them but their parents (lib/pickups.js); it needs the forms too.
  const noPickup = !pickups || !forms ? 0 : enrolled.filter((s) => pickupList(s, {
    family: data.families.find((f) => f.id === s.family_id), form: formOf(forms, s.id), rows: pickups.rows, check: pickups.checks.find((c) => c.student_id === s.id), today: today.day,
  }).status === 'ask').length

  const stat = (label, value, cls = '') => (
    <div className="px-5 py-3 first:pt-4 last:pb-4 sm:py-4"><div className="text-xs font-semibold text-slate-500">{label}</div><div className={`mt-0.5 text-xl font-black tabular-nums ${cls}`}>{invoices ? fmt(value) : noInvoices ? '—' : '…'} <span className="text-sm font-semibold text-slate-400">VND</span></div></div>
  )

  // What waits for a person, most pressing first. Each label is given its number: "1 Lead", "2 Leads".
  const words = (n, key) => t(key, { n })
  const waiting = [
    mailStuck && { id: 'mailer', icon: MailWarning, to: '/emails', n: mailer.ready, label: words(mailer.ready, 'hmMailStuck'), detail: t('hmMailStuckHint'), alert: true },
    formsToCheck > 0 && { id: 'forms', icon: FileSignature, to: '/enrollments', n: formsToCheck, label: words(formsToCheck, 'hmForms') },
    overdue > 0 && { id: 'overdue', icon: Receipt, to: '/invoices?status=overdue', n: overdue, label: words(overdue, 'hmOverdue') },
    trialMailDue > 0 && { id: 'trialmail', icon: Mail, onClick: () => document.getElementById('home-trials')?.scrollIntoView({ behavior: 'smooth' }), n: trialMailDue, label: words(trialMailDue, 'hmTrialMail'), detail: t('hmTrialMailHint') },
    leads && (leads.due || leads.new) > 0 && { id: 'leads', icon: Sprout, to: '/leads', n: leads.due || leads.new, label: words(leads.due || leads.new, leads.due ? 'hmLeadsDue' : 'hmLeadsNew'), detail: leads.due && leads.new ? t('ldNewShort', { n: leads.new }) : '' },
    webWaiting > 0 && { id: 'web', icon: Globe, to: '/leads', n: webWaiting, label: words(webWaiting, 'hmWeb') },
    newSteps > 0 && { id: 'steps', icon: ClipboardCheck, to: '/students?steps=1', n: newSteps, label: words(newSteps, 'hmSteps') },
    noPickup > 0 && { id: 'pickups', icon: DoorOpen, to: '/pickups?show=ask', n: noPickup, label: t('hmPickups') },
    toApprove > 0 && { id: 'approve', icon: ShieldCheck, to: '/newsletter', n: toApprove, label: words(toApprove, 'hmApprove') },
    todos && (todos.mine || todos.late || todos.check) > 0 && {
      id: 'todo', icon: ListTodo, to: '/todo', n: todos.mine || todos.late || todos.check, label: words(todos.mine || todos.late || todos.check, todos.mine ? 'hmTodoMine' : todos.late ? 'hmTodoLate' : 'hmTodoCheck'),
      detail: [todos.mine && todos.late && t('tdHomeLate', { n: todos.late }), (todos.mine || todos.late) && todos.check && t('tdHomeCheck', { n: todos.check })].filter(Boolean).join(' · '),
    },
    requests?.questions > 0 && { id: 'lessonask', icon: Presentation, to: '/lessons', n: requests.questions, label: words(requests.questions, 'hmLessonsAsk') },
    requests?.ready > 0 && { id: 'lessonready', icon: Presentation, to: '/lessons', n: requests.ready, label: words(requests.ready, 'hmLessonsReady') },
    requests?.toBuild > 0 && { id: 'lessonqueue', icon: Presentation, to: '/lessons', n: requests.toBuild, label: words(requests.toBuild, 'hmLessonsQueue') },
    finishing > 0 && { id: 'finishing', icon: CalendarX, to: '/students?ending=1', n: finishing, label: words(finishing, 'hmFinishing') },
  ].filter(Boolean)
  const reading = [['leadsNav', leadRows], ['enrollNav', forms], ['todoNav', todos], ['puNav', pickups]].some(([key, v]) => !v && !unread.includes(key))

  return (
    <div className="space-y-6">
      <Hero name={me?.name} subtitle={`${data.fees?.schoolYear} · ${t('studentsCount', { n: enrolled.length })}${invoices ? ` · ${t('nInvoices', { n: live.length })}` : ''}`}
        facts={[
          today.off && closedFact(nextClassDay(data.calendar, today.day), t, lang),
          today.makeup && { icon: CalendarOff, text: t('hmMakeup') },
          att[0]?.loaded && !today.off && !today.makeup && { icon: CalendarCheck, to: '/attendance', text: toRegister ? t(toRegister === 1 ? 'classToRegister' : 'classesToRegister', { n: toRegister }) : t('allRegistered') },
          !reports.hidden && reports.work && !reports.work.error && reports.work.total > 0 && { icon: ClipboardList, to: '/reports', text: `${quarterWord(reports.period.label, lang)}: ${reports.work.total - reports.work.done ? t('nLeft', { n: reports.work.total - reports.work.done }) : t('reportsAllDone')}` },
          birthdayFact(data.students, t),
          !today.off && trialFact(trials, t),
          travelFact(data.travel, data.students, t, lang),
          ecaFact(data.eca, offDays, { email: me?.email, office: true }, t, lang),
        ]} />

      <BackupLine />

      <nav aria-label={t('hmShortcuts')} className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-4">
        <Shortcut to="/attendance" icon={CalendarCheck} title={t('takeAttendance')} />
        <Shortcut to="/invoices/new" icon={PlusCircle} title={t('newInvoice')} />
        <Shortcut to="/students" icon={Users} title={t('students')} />
        <Shortcut to="/reports" icon={ClipboardList} title={t('reports')} />
      </nav>

      <WaitingCard items={waiting} loading={reading} failed={unread} />

      <TodayCard {...lessons} />

      <HomeCoverCard />

      <HomeFormsCard forms={forms} />

      <HomeBirthdays homerooms={me?.homeroom_groups} />

      <TrialDays students={data.students} office onOutcome={setTrialOutcome} mail={{ tpl: trialTpl, students: data.students, families: data.families, enrollments: forms, teachers: data.teachers, me, onSent: () => data.refresh(true) }} />

      <WorkRow attendance={groups.length > 0 && !today.off && <AttendanceCard rows={att} />} reports={reports} />

      <div className="card grid divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {stat(t('invoicedTotal'), invoiced)}
        {stat(t('paidTotal'), collected, 'text-green-700')}
        {stat(t('outstanding'), outstanding, outstanding > 0 ? 'text-amber-700' : '')}
      </div>

      <Card title={t('recent')} actions={<Link to="/invoices" className="btn-ghost flex-none whitespace-nowrap text-xs">{t('viewAll')} <ArrowRight size={14} /></Link>}>
        {noInvoices ? <p className="text-sm text-red-600">{t('errorLoad')}</p> : !invoices ? <Spinner /> : recent.length === 0 ? <Empty text={t('noData')} /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr><th className="th">{t('number')}</th><th className="th">{t('student')}</th><th className="th hidden sm:table-cell">{t('period')}</th><th className="th hidden md:table-cell">{t('issued')}</th><th className="th !text-right">{t('total')}</th><th className="th !text-right">{t('balance')}</th><th className="th pl-3">{t('status')}</th></tr></thead>
              <tbody>
                {recent.map((i) => (
                  <tr key={i.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="td whitespace-nowrap"><Link className="font-semibold text-pra-blue" to={`/invoices/${i.id}`}>{i.number}</Link></td>
                    <td className="td">{i.student_names}</td>
                    <td className="td hidden sm:table-cell">{periodText(i, lang)}</td>
                    <td className="td hidden whitespace-nowrap md:table-cell">{fmtDate(i.issue_date, lang)}</td>
                    <td className="td text-right tabular-nums">{fmt(i.total)}</td>
                    <td className="td text-right tabular-nums">{fmt((i.total || 0) - (i.paid || 0))}</td>
                    <td className="td pl-3"><StatusChip status={i.status} t={t} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}

function TeacherHome() {
  const { t, lang } = useT()
  const data = useData()
  const { me, displayName, isHead, myYearGroups } = useAuth()
  const offDays = useOffDays()
  const today = useTodayAttendance(data.students, data.travel, data.calendar)
  const reports = useReportWork()
  const lessons = useTodayLessons(today)
  if (data.loading) return <Spinner />

  // year group -> subject keys, plus the homeroom groups with no subjects
  const byGroup = {}
  ;(me?.subjects || []).forEach((k) => { const [s, g] = splitSubjectKey(k); if (g) (byGroup[g] ||= []).push(s) })
  const homerooms = (me?.homeroom_groups || []).filter((g) => g !== '*')
  homerooms.forEach((g) => { byGroup[g] ||= [] })
  const groups = Object.keys(byGroup).sort(byLevel)
  const att = today.rows(groups)
  const toRegister = att.filter((x) => x.total && x.marked < x.total).length
  const work = reports.work && !reports.work.error ? reports.work : null
  const partsLeft = work ? work.total - work.done : null
  // Trial students in this person's classes (every class for the head teacher).
  const trials = trialsFor(data.students, { groups: myYearGroups })

  return (
    <div className="space-y-6">
      <Hero name={displayName}
        subtitle={`${data.reportSettings?.schoolYear || ''}${isHead ? ` · ${lang === 'vi' ? ACCESS_ROLES.head.label_vi : ACCESS_ROLES.head.label}` : groups.length ? ` · ${t(groups.length === 1 ? 'hmClass' : 'hmClasses', { n: groups.length })}` : ''}`}
        facts={[
          today.off && closedFact(nextClassDay(data.calendar, today.day), t, lang),
          today.makeup && { icon: CalendarOff, text: t('hmMakeup') },
          !today.off && lessons.onSchedule && { icon: CalendarDays, to: '/schedule', text: lessons.items.length === 1 ? t('lessonToday') : lessons.items.length ? t('lessonsToday', { n: lessons.items.length }) : t('noLessonsToday') },
          groups.length > 0 && att[0]?.loaded && !today.off && !today.makeup && { icon: CalendarCheck, to: '/attendance', text: toRegister ? t(toRegister === 1 ? 'classToRegister' : 'classesToRegister', { n: toRegister }) : t('allRegistered') },
          birthdayFact(data.students.filter((s) => groups.includes(s.level)), t),
          !today.off && trialFact(trials, t),
          travelFact(data.travel, data.students.filter((s) => groups.includes(s.level)), t, lang),
          ecaFact(data.eca, offDays, { email: me?.email, office: false }, t, lang),
          !reports.hidden && work && { icon: ClipboardList, to: '/reports', text: work.total ? `${quarterWord(reports.period.label, lang)}: ${partsLeft ? t('nLeft', { n: partsLeft }) : t('reportsAllDone')}` : t('noReportsYet') },
        ]} />

      <HomeLessonsCard queue={isHead} />

      <TodayCard {...lessons} />

      {/* The register is due by 8:45, so it comes before everything that can wait. */}
      {groups.length > 0 && !today.off && <AttendanceCard rows={att} homerooms={homerooms} />}

      <HomeCoverCard />

      <HomeBirthdays homerooms={homerooms} />

      <TrialDays students={data.students} groups={myYearGroups} />

      <CornerReminder />

      {!groups.length ? <Empty text={isHead ? '' : t('noClassesToTake')} /> : (
        <>
          {!reports.hidden && <ReportWorkCard period={reports.period} work={reports.work} />}
          <ClassesCard byGroup={byGroup} homerooms={homerooms} settings={data.reportSettings} />
        </>
      )}
    </div>
  )
}
