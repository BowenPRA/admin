import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, ChevronRight, Clock, Footprints, Mail, TriangleAlert } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { partialFrom } from '../../lib/studentRecords'
import { trialDay, trialDayLabel, trialNote } from '../../lib/trial'
import { flagDaysOf, trialMailFamilies } from '../../lib/trialMail'
import { allergyOf, homeDays } from '../../lib/homeTrials'
import { photoSrc } from '../../lib/report/photo'
import { TrialEmailModal } from '../students/TrialEmail'
import { useToday } from '../attendance/useToday'
import { Avatar } from '../ui'

const nameOf = (s) => s.nickname || s.full_name

/** One child on one day. `email` (office): { group, with } the family's trial email, `with` naming the brother or sister whose row has the button. */
function ChildRow({ x, today, email, onWrite, onOutcome }) {
  const { t, lang } = useT()
  const { s, tr, kind } = x
  const day = tr && kind === 'trial' && x.day === today ? trialDay(tr, today) : null
  const what = kind === 'start' ? t('hmFirstDay')
    : kind === 'ended' ? t('trialEnded', { date: trialDayLabel(tr.to, lang) })
      : day ? (day.of > 1 ? t('trialDayOf', day) : t('trialDayOne'))
        : tr.to > tr.from ? t('hmTrialTo', { date: trialDayLabel(tr.to, lang) }) : t('hmTrialOne')
  const time = tr ? trialNote(s) : ''
  const allergy = allergyOf(s)
  const decide = !!onOutcome && (kind === 'ended' || (kind === 'trial' && tr.to === today))
  const urgent = email?.group.needs && (email.group.urgent || email.group.moved)
  return (
    <li className={`grid items-center gap-x-4 gap-y-1.5 border-t border-slate-100 px-3 py-2 hover:bg-slate-50 sm:px-4 ${email !== undefined ? decide ? 'sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]' : 'sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_10rem]' : 'sm:grid-cols-2'}`}>
      <Link to={`/students?student=${s.id}`} className="group flex min-w-0 items-center gap-3 rounded-lg">
        <Avatar src={photoSrc(s.photo)} name={s.full_name} size={36} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-slate-800 group-hover:text-pra-blue">{nameOf(s)}</span>
          <span className="block truncate text-xs text-slate-500">{[s.level, what].filter(Boolean).join(' · ')}</span>
        </span>
      </Link>
      {(time || partialFrom(s) || allergy) && (
        <span className="min-w-0 space-y-0.5 pl-12 text-xs sm:col-start-2 sm:pl-0">
          {(time || partialFrom(s)) && <span className="flex items-center gap-1.5 text-slate-600" title={time || t('partialDay')}><Clock size={13} className="flex-none text-slate-400" /><span className="truncate">{time || t('fromTime', { time: partialFrom(s) })}</span></span>}
          {allergy && <span className="flex items-center gap-1.5 font-semibold text-red-700" title={allergy}><TriangleAlert size={13} className="flex-none" /><span className="truncate">{t('hmAllergy')}: {allergy}</span></span>}
        </span>
      )}
      {(email || decide) && (
        <span className="flex min-w-0 flex-wrap items-center gap-1.5 pl-12 sm:col-start-3 sm:justify-end sm:pl-0">
          {decide && <button type="button" className="btn-secondary !px-2.5 !py-1 text-xs" onClick={() => onOutcome(s, 'active')}><Check size={13} /> {t('trialSetEnrolled')}</button>}
          {decide && <button type="button" className="btn-ghost !px-2.5 !py-1 text-xs" onClick={() => onOutcome(s, 'inactive')}>{t('trialNotJoined')}</button>}
          {email && (email.with ? <span className="truncate text-xs text-slate-500">{t('hmSameEmail', { name: email.with })}</span>
            : email.group.needs ? (
              <button type="button" className={`btn-secondary !px-2.5 !py-1 text-xs ${urgent ? '!border-amber-400 !bg-amber-50 !text-amber-900' : ''}`} title={email.group.moved ? t('hmEmailMoved') : urgent ? t('hmEmailDue') : t('hmEmailNot')} onClick={() => onWrite(email.group)}>
                <Mail size={13} /> {t(email.group.moved ? 'hmEmailAgain' : 'obTrialMailButton')}
              </button>
            ) : <button type="button" className="btn-ghost !px-2.5 !py-1 text-xs !font-semibold !text-green-700" title={t('obTrialMailAgain')} onClick={() => onWrite(email.group)}><Check size={13} /> {t('hmEmailSent')}</button>)}
        </span>
      )}
    </li>
  )
}

/**
 * Trial children and new students on Home, a day at a time: the trials that are over and wait for an
 * answer, today, and the next day are open (for a teacher, when it is within a week); later days are one line each until clicked. `groups` keeps a
 * teacher to their own classes. For the office `mail` = { tpl, students, families, enrollments, teachers,
 * me, onSent } gives the trial-day email on each family's first row, and `onOutcome(s, status)` the Set to
 * Enrolled and Didn't join buttons. Hidden when there is nobody.
 */
export default function TrialDays({ students, groups = null, office = false, mail = null, onOutcome = null }) {
  const { t, lang } = useT()
  const today = useToday()
  const [turned, setTurned] = useState({}) // days opened or folded by hand
  const [writing, setWriting] = useState(null)
  const days = homeDays(students, { groups, today, withEnded: office })
  if (!days.length) return null

  const families = mail ? trialMailFamilies(mail.students, mail.families, { today, flagDays: flagDaysOf(mail.tpl) }) : []
  // Not a child whose own trial has started without the email (`m` null): it is too late for theirs.
  const familyOf = new Map(families.flatMap((g) => g.kids.filter((k) => k.m).map((k) => [k.s.id, g])))
  const firstLater = days.find((d) => d.id !== 'ended' && d.id !== today)?.id
  const inAWeek = (iso) => (new Date(`${iso}T00:00:00`) - new Date(`${today}T00:00:00`)) / 86400000 <= 7
  const isOpen = (d) => turned[d.id] ?? (d.id === 'ended' || d.id === today || (d.id === firstLater && (office || inAWeek(d.id))))

  return (
    <section id="home-trials" className="card scroll-mt-20 overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3.5 sm:px-5">
        <span className="flex h-8 w-8 flex-none items-center justify-center rounded-xl bg-teal-100 text-teal-700"><Footprints size={17} /></span>
        <h2 className="mr-auto min-w-0 text-base font-bold leading-snug text-slate-800">{t('hmTrialsTitle')}</h2>
        <Link to="/trials" className="btn-ghost flex-none !px-2.5 !py-1.5 text-xs">{t('tcCalendarLink')} <ArrowRight size={14} /></Link>
        <Link to={office ? '/students?trial=1' : '/attendance'} className="btn-ghost !hidden !py-1.5 text-xs sm:!inline-flex">{office ? t('students') : t('takeAttendance')} <ArrowRight size={14} /></Link>
      </div>
      {days.map((d) => {
        const open = isOpen(d)
        const seen = new Map() // a family's email button stands once a day, on the first child
        const mailOf = (x) => {
          const group = x.kind === 'trial' ? familyOf.get(x.s.id) : null
          if (!group) return null
          const first = seen.get(group.key)
          if (!first) seen.set(group.key, nameOf(x.s))
          return { group, with: first || '' }
        }
        const toWrite = new Set(d.rows.map((x) => (x.kind === 'trial' ? familyOf.get(x.s.id) : null)).filter((g) => g?.needs)).size
        const label = d.id === 'ended' ? t('hmEnded') : d.id === today ? `${t('today')}, ${trialDayLabel(d.id, lang)}` : trialDayLabel(d.id, lang)
        return (
          <div key={d.id} className="border-t border-slate-200">
            <h3>
              <button type="button" aria-expanded={open} onClick={() => setTurned((v) => ({ ...v, [d.id]: !open }))}
                className={`flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm sm:px-4 ${d.id === 'ended' ? 'bg-amber-50 hover:bg-amber-100/70' : open ? 'bg-slate-50 hover:bg-slate-100' : 'hover:bg-slate-50'}`}>
                <ChevronRight size={16} className={`flex-none text-slate-400 transition-transform ${open ? 'rotate-90' : ''}`} />
                <span className="flex-none font-bold text-slate-800">{label}</span>
                <span className="flex-none text-slate-500">{t(d.rows.length === 1 ? 'hmChild' : 'hmChildren', { n: d.rows.length })}</span>
                {!open && <span className="hidden min-w-0 flex-1 truncate pl-2 text-xs text-slate-500 sm:block">{d.rows.map((x) => nameOf(x.s)).join(', ')}</span>}
                {toWrite > 0 && <span className="ml-auto flex-none pl-2 text-xs text-slate-500">{t(toWrite === 1 ? 'hmToWriteOne' : 'hmToWrite', { n: toWrite })}</span>}
              </button>
            </h3>
            {open && <ul>{d.rows.map((x) => <ChildRow key={x.s.id} x={x} today={today} email={mail ? mailOf(x) : undefined} onWrite={setWriting} onOutcome={onOutcome} />)}</ul>}
          </div>
        )
      })}
      {writing && createPortal(
        <TrialEmailModal group={writing} ctx={{ students: mail.students, enrollments: mail.enrollments, teachers: mail.teachers }} me={mail.me} onClose={() => setWriting(null)} onSent={mail.onSent} />,
        document.body,
      )}
    </section>
  )
}
