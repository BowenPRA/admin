import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PlusCircle, Users, CalendarCheck, CalendarDays, CalendarX, ClipboardList, ClipboardCheck, ArrowRight, Check, Sun, Sprout, FileSignature, ListTodo, Plane, Shapes, ShieldCheck, MailWarning, Footprints, Mail, MapPin, CalendarPlus } from 'lucide-react'
import { db } from '../lib/db'
import { useT } from '../lib/i18n'
import { useData } from '../lib/DataContext'
import { useAuth } from '../lib/AuthContext'
import { useToast } from '../lib/toast'
import { fmt, fmtDate } from '../lib/money'
import { LEVELS } from '../lib/fees'
import { splitSubjectKey } from '../data/staff'
import { isEnrolled, activeFamilies, notExpected, partialFrom } from '../lib/studentRecords'
import { onTrial, trialsFor, trialDay, trialLine, trialDayLabel, trialNote, trialMailState } from '../lib/trial'
import { trialFamilies, flagDaysOf, useTrialTemplate } from '../lib/trialMail'
import { TrialEmailList, TrialMailChip } from '../components/students/TrialEmail'
import { photoSrc } from '../lib/report/photo'
import { finishingThisQuarter, isClassDay } from '../lib/studentDates'
import { withOpenSteps } from '../lib/onboarding'
import { summarize } from '../lib/leads'
import { summarizeTodos } from '../lib/todos'
import { listNewsletterJobs, mailerStatus, withAge, isApprover, MAILER_LATE_MINUTES } from '../lib/mail'
import { tripOn, statusOn, travelingOn, tripLine, TRAVEL } from '../lib/travel'
import { useOffDays, sessionsToday, sameEmail, activityName, timeText, currentTerm } from '../lib/eca'
import { teacherDay, teacherDayOn, todayIndex, isNow, subjectTone, splitWho, sameTeacher } from '../lib/schedule'
import { isoDate } from '../lib/roomBookings'
import { currentPeriod, reportWork, studentSections, HOMEROOM_PART, WRITING } from '../lib/report/utils'
import { Card, StatusChip, Empty, Spinner, Avatar } from '../components/ui'
import { WritingTags, WRITING_PARTS } from '../components/report/WritingTags'
import CornerReminder from '../components/newsletter/CornerReminder'
import HomeLessonsCard from '../components/lessons/HomeLessonsCard'
import HomeCoverCard from '../components/cover/HomeCoverCard'
import BackupLine from '../components/BackupLine'
import { useToday } from '../components/attendance/useToday'
import { savesSettled } from '../lib/report/autosave'

// The home page. A teacher sees, in this order: today's lessons, then
// attendance and report writing side by side (each its own card, nothing
// mixed), then a plain list of the classes they teach. The office sees the
// invoice figures plus the same attendance and report cards.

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
 * unless someone has been marked: a make-up day that is used.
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
  const off = !isClassDay(calendar, day) && !marks?.size
  return (groups) => groups.map((g) => {
    const markOf = (k) => marks?.get(k.id)
    // Before a start date or after an expected end date a student is not expected, unless someone marked them (as on the register).
    const kids = students.filter((s) => (isEnrolled(s) || onTrial(s, day)) && s.level === g && (!notExpected(s, day) || markOf(s)))
    const states = kids.map((k) => statusOn(markOf(k), tripOn(trips, k.id, day))).filter(Boolean)
    return { g, total: kids.length, marked: states.length, absent: states.filter((st) => st === 'absent' || st === TRAVEL).length, travel: states.filter((st) => st === TRAVEL).length, loaded: !!marks, failed, off }
  })
}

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
    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-pra-navy via-pra-blue to-pra-green px-6 py-6 text-white shadow-sm">
      <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10" />
      <div className="pointer-events-none absolute -bottom-20 right-24 h-44 w-44 rounded-full bg-white/10" />
      <div className="relative">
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

/** What this person teaches (and their duties) today, from the schedule. Hidden for people who are not on it. */
function TodayCard({ items, onSchedule }) {
  const { t } = useT()
  if (!onSchedule) return null
  return (
    <Section icon={Sun} tone="bg-sky-100 text-sky-700" title={t('today')} action={<Link to="/schedule" className="btn-ghost text-xs">{t('fullSchedule')} <ArrowRight size={14} /></Link>}>
      {!items.length ? <p className="text-sm text-slate-500">{t('noLessonsToday')}</p> : (
        <ul className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((x, i) => (
            <li key={i} className={`flex items-center gap-3 rounded-lg border px-3 py-1.5 text-sm ${x.kind === 'homeroom' ? 'border-slate-200 bg-slate-50 text-slate-600' : subjectTone(x.s)} ${isNow(x.time) ? 'ring-2 ring-pra-green' : ''}`}>
              <span className="w-[5.5rem] flex-none text-xs font-semibold tabular-nums opacity-70">{x.time}</span>
              <span className="min-w-0">
                <span className="flex min-w-0 items-center gap-1">
                  <span className="truncate font-semibold">{x.s || (x.booking ? t('roomBooked') : '')}</span>
                  {(x.moved || x.booking) && <span className="flex-none rounded bg-amber-200 p-0.5 text-amber-900" title={x.moved ? t('roomMovedShort') : t('roomBooked')} aria-label={x.moved ? t('roomMovedShort') : t('roomBooked')}>{x.moved ? <MapPin size={11} /> : <CalendarPlus size={11} />}</span>}
                </span>
                {/* A changed room comes first, in bold, so it is not the part cut off. */}
                {(x.classes.length > 0 || x.booking) && (
                  <span className="block truncate text-[11px] opacity-75">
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

/**
 * Trial students (lib/trial.js) in these classes: in class today, starting later, and for the office
 * those whose trial ended in the last two weeks and who are still Pending. Hidden when there are none.
 * The time or note shows under the dates. `mail` (office only): the trial-day emails, a chip on each
 * child and the list of families under the cards (components/students/TrialEmail.jsx).
 * `onOutcome(s, status)` (office only, 30 Nov 2026): Set to Enrolled and Didn't join on a trial that
 * has ended or is on its last day; the trial days stay on the student either way.
 */
function TrialCard({ trials, office, mail = null, onOutcome = null }) {
  const { t, lang } = useT()
  const today = todayIso()
  const rows = [...trials.today.map((x) => ({ ...x, when: 'today' })), ...trials.coming.map((x) => ({ ...x, when: 'coming' })), ...trials.ended.map((x) => ({ ...x, when: 'ended' }))]
  if (!rows.length) return null
  return (
    <Section icon={Footprints} tone="bg-teal-100 text-teal-700" title={t('trialCardTitle')} subtitle={t(office ? 'trialCardHintOffice' : 'trialCardHint')}
      action={<span className="flex flex-wrap items-center gap-1">
        <Link to="/trials" className="btn-ghost text-xs">{t('tcCalendarLink')} <ArrowRight size={14} /></Link>
        <Link to={office ? '/students?trial=1' : '/attendance'} className="btn-ghost text-xs">{office ? t('students') : t('takeAttendance')} <ArrowRight size={14} /></Link>
      </span>}>
      <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map(({ s, tr, when }) => {
          const day = trialDay(tr, today)
          const chip = when === 'today' ? { text: day.of > 1 ? t('trialToday', day) : t('trialTodayOne'), tone: 'bg-teal-600 text-white' }
            : when === 'coming' ? { text: t('trialStarts', { date: trialDayLabel(tr.from, lang) }), tone: 'bg-slate-100 text-slate-600' }
            : { text: t('trialEnded', { date: trialDayLabel(tr.to, lang) }), tone: 'bg-amber-100 text-amber-800' }
          const decide = !!onOutcome && (when === 'ended' || (when === 'today' && tr.to === today))
          return (
            <li key={s.id} className={`overflow-hidden rounded-xl border transition-colors hover:border-pra-blue ${when === 'today' ? 'border-teal-300 bg-teal-50/50' : 'border-slate-200'}`}>
              <Link to={`/students?student=${s.id}`} className="flex items-center gap-3 px-3 py-2.5">
                <Avatar src={photoSrc(s.photo)} name={s.full_name} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-1.5"><span className="truncate font-semibold text-slate-800">{s.nickname || s.full_name}</span><span className="flex-none text-xs text-slate-500">{s.level}</span></span>
                  <span className="block truncate text-xs text-slate-500">{trialLine(tr, lang)}</span>
                  {trialNote(s) && <span className="block truncate text-xs font-semibold text-teal-800" title={trialNote(s)}>{trialNote(s)}</span>}
                  <span className="mt-1 flex flex-wrap gap-1">
                    <span className={`chip !text-[11px] ${chip.tone}`}>{chip.text}</span>
                    {mail && <TrialMailChip m={trialMailState(s, { today, flagDays: flagDaysOf(mail.tpl) })} />}
                    {s.allergies && <span className="chip max-w-full truncate bg-red-50 !text-[11px] text-red-700" title={s.allergies}>{lang === 'vi' ? 'dị ứng' : 'allergy'}: {s.allergies}</span>}
                    {partialFrom(s) && <span className="chip bg-amber-50 !text-[11px] text-amber-700" title={t('partialDay')}>{t('fromTime', { time: partialFrom(s) })}</span>}
                  </span>
                </span>
              </Link>
              {decide && (
                <div className="flex flex-wrap gap-1.5 border-t border-slate-100 px-3 py-2">
                  <button type="button" className="btn-secondary !py-1 text-xs" onClick={() => onOutcome(s, 'active')}><Check size={13} /> {t('trialSetEnrolled')}</button>
                  <button type="button" className="btn-ghost !py-1 text-xs text-slate-600" onClick={() => onOutcome(s, 'inactive')}>{t('trialNotJoined')}</button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {mail && <TrialEmailList {...mail} />}
    </Section>
  )
}

/** Today's register, one row per class: how many are marked, who is absent, and whether it is done. One line on a day with no classes. */
function AttendanceCard({ rows: all, homerooms = [] }) {
  const { t } = useT()
  // Only classes with someone to register; a year group with no enrolled students is left out.
  const rows = all.filter((r) => r.total > 0)
  const loaded = all[0]?.loaded
  const off = !!all[0]?.off
  const marked = rows.reduce((n, r) => n + r.marked, 0)
  const total = rows.reduce((n, r) => n + r.total, 0)
  const status = (r) => {
    if (!r.total) return { label: t('noStudentsYet'), tone: 'bg-slate-100 text-slate-500' }
    if (r.marked >= r.total) return { label: t('registerDone'), tone: 'bg-green-100 text-green-800', done: true }
    if (r.marked > 0) return { label: t('registerInProgress'), tone: 'bg-amber-100 text-amber-800' }
    return { label: t('registerNotTaken'), tone: 'bg-slate-100 text-slate-600' }
  }
  return (
    <Section icon={CalendarCheck} tone="bg-amber-100 text-amber-700" title={t('attendanceToday')}
      subtitle={loaded && !off ? t('markedOf', { done: marked, total }) : undefined}
      action={<Link to="/attendance" className="btn-ghost text-xs">{t('takeAttendance')} <ArrowRight size={14} /></Link>}>
      {all[0]?.failed ? <p className="text-sm text-red-600">{t('errorLoad')}</p> : !loaded ? <Spinner /> : off ? <p className="text-sm text-slate-500">{t('noClassesToday')}</p> : !rows.length ? <p className="text-sm text-slate-500">{t('noStudentsYet')}</p> : (
        <ul className="divide-y divide-slate-100">
          {rows.map((r) => {
            const s = status(r)
            return (
              <li key={r.g}>
                <Link to="/attendance" className="group -mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-slate-50">
                  <span className="w-28 flex-none">
                    <span className="block font-semibold text-slate-800">{r.g}</span>
                    {homerooms.includes(r.g) && <span className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">{t('homeroomTeacher')}</span>}
                  </span>
                  <span className="min-w-0 flex-1">
                    <Bar value={r.marked} total={r.total} tone={s.done ? 'bg-pra-green' : 'bg-amber-400'} />
                    <span className="mt-1 block text-xs tabular-nums text-slate-500">
                      {r.marked}/{r.total} {t('students').toLowerCase()}{r.absent ? ` · ${t('nAbsent', { n: r.absent })}` : ''}
                    </span>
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
      <td className="py-1.5 pr-3 text-right text-sm tabular-nums">
        {a.total === 0 ? <span className="text-slate-300">—</span> : studentsDone
          ? <span className="font-semibold text-green-700"><Check size={13} className="mr-0.5 inline" />{a.done}/{a.total}</span>
          : <span className="font-semibold text-amber-700">{a.done}/{a.total} <span className="font-normal text-slate-400">{unit}</span></span>}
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
  const subtitle = `${period.label} · ${days > 1 ? t('periodEndsIn', { date: end, days }) : days >= 0 ? t('periodEndsSoon', { date: end }) : t('periodEnded', { date: end })}`
  const left = work ? work.total - work.done : 0
  const pct = work?.total ? Math.round((work.done / work.total) * 100) : 0
  return (
    <Section icon={ClipboardList} tone="bg-indigo-100 text-indigo-700" title={t('yourReports')} subtitle={subtitle}
      action={<Link to="/reports" className="btn-ghost text-xs">{t('openReports')} <ArrowRight size={14} /></Link>}>
      {!work ? <Spinner /> : work.error ? <p className="text-sm text-red-600">{t('errorLoad')}</p> : !work.total ? (
        <p className="text-sm text-slate-500">{t('reportsNotCreated', { period: period.label })}</p>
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
                <th className="pb-1 pr-3 text-right font-semibold"><span className="inline-flex items-center gap-1"><CommentIcon size={12} className="text-violet-600" />{t('eachStudent')}</span></th>
                <th className="pb-1 text-right font-semibold"><span className="inline-flex items-center gap-1"><DescriptionIcon size={12} className="text-emerald-600" />{t('writingDescription')}</span></th>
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

function QuickLink({ to, icon: Icon, tone, title, hint }) {
  return (
    <Link to={to} className="card group flex items-center gap-3 p-4 transition-colors hover:border-pra-blue">
      <span className={`flex h-10 w-10 flex-none items-center justify-center rounded-xl ${tone}`}><Icon size={20} /></span>
      <span className="min-w-0 flex-1"><span className="block font-bold text-slate-800">{title}</span><span className="block truncate text-xs text-slate-500">{hint}</span></span>
      <ArrowRight size={16} className="text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-pra-blue" />
    </Link>
  )
}

/**
 * Today's lessons for `me` from the schedule, and whether they appear on it at all this week.
 * Today's room bookings move a lesson's room, and the person's own bookings are added.
 */
function useTodayLessons() {
  const { schedule } = useData()
  const { me } = useAuth()
  const day = todayIndex()
  const date = isoDate()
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
  return { items, onSchedule }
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
  const [toApprove, setToApprove] = useState(0)
  const [mailer, setMailer] = useState(null)
  const trialTpl = useTrialTemplate()
  const toast = useToast()
  const today = useTodayAttendance(data.students, data.travel, data.calendar)
  const reports = useReportWork()
  const lessons = useTodayLessons()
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
  // Until supabase/updates-2026-09-30-leads.sql has run there is no leads table; the line is then left out.
  useEffect(() => { db.leads.list().then(setLeadRows).catch(() => setLeadRows(null)) }, [])
  // The same goes for messages from the website (updates-2026-09-30-website-forms.sql).
  useEffect(() => { db.webMessages.list({ done_at: null }).then((ms) => setWebWaiting(ms.length)).catch(() => setWebWaiting(0)) }, [])
  // And for enrollment forms from the website (updates-2026-09-30-enrollments.sql).
  useEffect(() => { db.enrollments.list().then(setForms).catch(() => setForms(null)) }, [])
  const leads = leadRows ? summarize(leadRows) : null
  const formsToCheck = (forms || []).filter((f) => !f.checked_at).length

  // And for the To-Do tab (updates-2026-10-01-todos.sql).
  useEffect(() => { db.todos.list().then((ts) => setTodos(summarizeTodos(ts, me?.email || ''))).catch(() => setTodos(null)) }, [me?.email])
  // And for the emails The Current sends (updates-2026-10-22-mail.sql): newsletters for Seth and Bowen to approve,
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
  const recent = [...live].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')).slice(0, 8)
  const enrolled = data.students.filter(isEnrolled)
  // A class with only a trial student in it today still has a register to take.
  const groups = [...new Set([...enrolled, ...data.students.filter((s) => onTrial(s, todayIso()))].map((s) => s.level).filter(Boolean))].sort(byLevel)
  const att = today(groups)
  const trials = trialsFor(data.students, { withEnded: true })
  // Trial families whose trial-day email is due (lib/trialMail.js): in the band, and listed on the trial card.
  const trialMailDue = trialFamilies(data.students, data.families, { flagDays: flagDaysOf(trialTpl) }).filter((g) => g.urgent).length
  const toRegister = att.filter((x) => x.total && x.marked < x.total).length
  // Enrolled students expected to finish by the end of this quarter: the chip opens them on the Students page.
  const finishing = finishingThisQuarter(data.students, data.calendar).students.length
  // New students with steps still open on their checklist: the chip opens them on the Students page.
  const newSteps = !invoices && !noInvoices ? 0 : withOpenSteps(data.students, { families: data.families, invoices, enrollments: forms, leads: leadRows, schoolYear: data.fees?.schoolYear }).length

  const stat = (label, value, cls = '') => (
    <div className="card p-5"><div className="label">{label}</div><div className={`text-2xl font-black tabular-nums ${cls}`}>{invoices ? fmt(value) : noInvoices ? '—' : '…'} <span className="text-sm font-semibold text-slate-400">VND</span></div></div>
  )

  return (
    <div className="space-y-6">
      <Hero name={me?.name} subtitle={`${data.fees?.schoolYear} · ${enrolled.length} ${t('students').toLowerCase()}${invoices ? ` · ${live.length} ${t('invoiceCount')}` : ''}`}
        facts={[
          att[0]?.loaded && !att[0].off && { icon: CalendarCheck, text: toRegister ? t(toRegister === 1 ? 'classToRegister' : 'classesToRegister', { n: toRegister }) : t('allRegistered') },
          !reports.hidden && reports.work && !reports.work.error && reports.work.total > 0 && { icon: ClipboardList, text: `${reports.period.label}: ${reports.work.total - reports.work.done ? t('nLeft', { n: reports.work.total - reports.work.done }) : t('reportsAllDone')}` },
          leads && (leads.new || leads.due || webWaiting) && { icon: Sprout, to: '/leads', text: `${t('leadsNav')}: ${[leads.new && t('ldNewShort', { n: leads.new }), leads.due && t('ldDueShort', { n: leads.due }), webWaiting && t('ldWebShort', { n: webWaiting })].filter(Boolean).join(' · ')}` },
          trialFact(trials, t),
          trialMailDue > 0 && { icon: Mail, text: trialMailDue === 1 ? t('trialMailHomeOne') : t('trialMailHome', { n: trialMailDue }) },
          travelFact(data.travel, data.students, t, lang),
          ecaFact(data.eca, offDays, { email: me?.email, office: true }, t, lang),
          finishing > 0 && { icon: CalendarX, to: '/students?ending=1', text: t('endingHome', { n: finishing }) },
          newSteps > 0 && { icon: ClipboardCheck, to: '/students?steps=1', text: t(newSteps === 1 ? 'stepsHomeOne' : 'stepsHome', { n: newSteps }) },
          formsToCheck > 0 && { icon: FileSignature, to: '/enrollments', text: t('enHomeShort', { n: formsToCheck }) },
          toApprove > 0 && { icon: ShieldCheck, to: '/newsletter', text: t('nlApproveHome', { n: toApprove }) },
          mailStuck && { icon: MailWarning, to: '/emails', text: t('mailStuckHome', { n: mailer.ready }) },
          todos && (todos.mine || todos.late || todos.check) > 0 && { icon: ListTodo, to: '/todo', text: `${t('todoNav')}: ${[todos.mine && t('tdHomeMine', { n: todos.mine }), todos.late && t('tdHomeLate', { n: todos.late }), todos.check && t('tdHomeCheck', { n: todos.check })].filter(Boolean).join(' · ')}` },
        ]} />

      <BackupLine />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <QuickLink to="/invoices/new" icon={PlusCircle} tone="bg-green-100 text-green-700" title={t('newInvoice')} hint={t('quickStart')} />
        <QuickLink to="/attendance" icon={CalendarCheck} tone="bg-amber-100 text-amber-700" title={t('attendance')} hint={t('takeAttendance')} />
        <QuickLink to="/students" icon={Users} tone="bg-sky-100 text-sky-700" title={t('students')} hint={`${enrolled.length} ${t('enrolled').toLowerCase()} · ${t('activeFamiliesCount', { n: activeFamilies(data.families, data.students).length })}`} />
        <QuickLink to="/reports" icon={ClipboardList} tone="bg-indigo-100 text-indigo-700" title={t('reports')} hint={data.reportSettings?.schoolYear || ''} />
      </div>

      <HomeLessonsCard queue />

      <TodayCard items={lessons.items} onSchedule={lessons.onSchedule} />

      <HomeCoverCard />

      <TrialCard trials={trials} office onOutcome={setTrialOutcome} mail={{ tpl: trialTpl, students: data.students, families: data.families, enrollments: forms, teachers: data.teachers, me, onSent: () => data.refresh(true) }} />

      <div className={`grid gap-6 ${reports.hidden ? '' : 'xl:grid-cols-2'}`}>
        {groups.length > 0 && <AttendanceCard rows={att} />}
        {!reports.hidden && <ReportWorkCard period={reports.period} work={reports.work} />}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stat(t('invoicedTotal'), invoiced)}
        {stat(t('paidTotal'), collected, 'text-green-700')}
        {stat(t('outstanding'), outstanding, outstanding > 0 ? 'text-amber-700' : '')}
      </div>

      <Card title={t('recent')} actions={<Link to="/invoices" className="btn-ghost text-xs">{t('viewAll')} <ArrowRight size={14} /></Link>}>
        {noInvoices ? <p className="text-sm text-red-600">{t('errorLoad')}</p> : !invoices ? <Spinner /> : recent.length === 0 ? <Empty text={t('noData')} /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs uppercase text-slate-500"><th className="py-2">{t('number')}</th><th>{t('student')}</th><th className="hidden sm:table-cell">{t('period')}</th><th className="hidden md:table-cell">{t('issued')}</th><th className="text-right">{t('total')}</th><th className="text-right">{t('balance')}</th><th className="pl-3">{t('status')}</th></tr></thead>
              <tbody>
                {recent.map((i) => (
                  <tr key={i.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="py-2"><Link className="font-semibold text-pra-blue" to={`/invoices/${i.id}`}>{i.number}</Link></td>
                    <td>{i.student_names}</td>
                    <td className="hidden sm:table-cell">{i.period_label}</td>
                    <td className="hidden md:table-cell">{fmtDate(i.issue_date, lang)}</td>
                    <td className="text-right tabular-nums">{fmt(i.total)}</td>
                    <td className="text-right tabular-nums">{fmt((i.total || 0) - (i.paid || 0))}</td>
                    <td className="pl-3"><StatusChip status={i.status} t={t} /></td>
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
  const lessons = useTodayLessons()
  if (data.loading) return <Spinner />

  // year group -> subject keys, plus the homeroom groups with no subjects
  const byGroup = {}
  ;(me?.subjects || []).forEach((k) => { const [s, g] = splitSubjectKey(k); if (g) (byGroup[g] ||= []).push(s) })
  const homerooms = (me?.homeroom_groups || []).filter((g) => g !== '*')
  homerooms.forEach((g) => { byGroup[g] ||= [] })
  const groups = Object.keys(byGroup).sort(byLevel)
  const att = today(groups)
  const toRegister = att.filter((x) => x.total && x.marked < x.total).length
  const work = reports.work && !reports.work.error ? reports.work : null
  const partsLeft = work ? work.total - work.done : null
  // Trial students in this person's classes (every class for the head teacher).
  const trials = trialsFor(data.students, { groups: myYearGroups })

  return (
    <div className="space-y-6">
      <Hero name={displayName}
        subtitle={`${data.reportSettings?.schoolYear || ''}${isHead ? ' · Head teacher' : groups.length ? ` · ${groups.length} ${groups.length === 1 ? 'class' : 'classes'}` : ''}`}
        facts={[
          lessons.onSchedule && { icon: CalendarDays, text: lessons.items.length === 1 ? t('lessonToday') : lessons.items.length ? t('lessonsToday', { n: lessons.items.length }) : t('noLessonsToday') },
          groups.length > 0 && att[0]?.loaded && !att[0].off && { icon: CalendarCheck, text: toRegister ? t(toRegister === 1 ? 'classToRegister' : 'classesToRegister', { n: toRegister }) : t('allRegistered') },
          trialFact(trials, t),
          travelFact(data.travel, data.students.filter((s) => groups.includes(s.level)), t, lang),
          ecaFact(data.eca, offDays, { email: me?.email, office: false }, t, lang),
          !reports.hidden && work && { icon: ClipboardList, text: work.total ? `${reports.period.label}: ${partsLeft ? t('nLeft', { n: partsLeft }) : t('reportsAllDone')}` : t('noReportsYet') },
        ]} />

      <HomeLessonsCard queue={isHead} />

      <TodayCard items={lessons.items} onSchedule={lessons.onSchedule} />

      <HomeCoverCard />

      <TrialCard trials={trials} />

      <CornerReminder />

      {!groups.length ? <Empty text={isHead ? '' : t('noClassesToTake')} /> : (
        <>
          <div className={`grid gap-6 ${reports.hidden ? '' : 'xl:grid-cols-2'}`}>
            <AttendanceCard rows={att} homerooms={homerooms} />
            {!reports.hidden && <ReportWorkCard period={reports.period} work={reports.work} />}
          </div>
          <ClassesCard byGroup={byGroup} homerooms={homerooms} settings={data.reportSettings} />
        </>
      )}
    </div>
  )
}
