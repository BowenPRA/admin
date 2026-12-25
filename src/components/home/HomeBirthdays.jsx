import { Link } from 'react-router-dom'
import { ArrowRight, Cake } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { useData } from '../../lib/DataContext'
import { birthdaysBetween, classLevels, lastOfMonth, monthAfter } from '../../lib/birthdays'
import { photoSrc } from '../../lib/report/photo'
import { useToday } from '../attendance/useToday'
import { Avatar } from '../ui'
import { dayWords, monthWords } from '../birthdays/words'

/**
 * A homeroom teacher's birthdays this month, on Home: the ones that have been are faded, today's
 * stands out, and in the last ten days of the month (or when nobody is left) the next month follows.
 * `homerooms`: the year groups on their Teachers row. Hidden for anyone with no homeroom.
 */
export default function HomeBirthdays({ homerooms }) {
  const { t, lang } = useT()
  const { students, schedule } = useData()
  const today = useToday()
  const groups = (homerooms || []).filter((g) => g !== '*')
  if (!groups.length) return null
  const levels = classLevels(schedule, groups)
  const kids = students.filter((s) => levels.includes(s.level))
  const month = today.slice(0, 7)
  const next = monthAfter(month)
  const now = birthdaysBetween(kids, `${month}-01`, lastOfMonth(month))
  const later = birthdaysBetween(kids, `${next}-01`, lastOfMonth(next))
  const showNext = later.length > 0 && (Number(lastOfMonth(month).slice(8)) - Number(today.slice(8)) < 10 || !now.some((b) => b.date >= today))
  // Nobody this month or next: the first one after that, so the card still says when.
  const first = !now.length && !later.length ? birthdaysBetween(kids, today, `${Number(today.slice(0, 4)) + 1}${today.slice(4)}`)[0] : null

  const list = (rows) => (
    <ul className="flex flex-wrap gap-x-5 gap-y-3">
      {rows.map((b) => {
        const isToday = b.date === today
        return (
          <li key={`${b.s.id}${b.date}`}>
            <Link to={`/students?student=${b.s.id}`} className={`group flex items-center gap-2.5 rounded-xl ${isToday ? 'bg-pink-50 py-1.5 pl-1.5 pr-3.5 ring-1 ring-pink-200' : 'py-1'} ${b.date < today ? 'opacity-60' : ''}`}>
              <Avatar src={photoSrc(b.s.photo)} name={b.s.full_name} size={40} />
              <span className="min-w-0 text-sm">
                <span className="block font-semibold text-slate-800 group-hover:text-pra-blue">{b.s.nickname || b.s.full_name}</span>
                <span className={`block text-xs ${isToday ? 'font-semibold text-pink-700' : 'text-slate-500'}`}>{[isToday ? t('today') : dayWords(b.date, lang), b.age != null && t(b.date < today ? 'bdTurned' : 'bdTurns', { n: b.age })].filter(Boolean).join(' · ')}</span>
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )

  return (
    <section className="card p-4 sm:p-5">
      <div className="mb-3 flex items-center gap-2">
        <span className="flex h-8 w-8 flex-none items-center justify-center rounded-xl bg-pink-100 text-pink-700"><Cake size={17} /></span>
        <h2 className="mr-auto min-w-0 text-base font-bold leading-snug text-slate-800">{t('bdHomeTitle', { month: monthWords(month, lang) })} <span className="text-sm font-normal text-slate-500">{groups.join(', ')}</span></h2>
        <Link to="/birthdays" className="btn-ghost flex-none !px-2.5 !py-1.5 text-xs">{t('bdAll')} <ArrowRight size={14} /></Link>
      </div>
      {now.length ? list(now) : <p className="text-sm text-slate-500">{t('bdNoneMonth')}{first && ` ${t('bdNextIs', { name: first.s.nickname || first.s.full_name, date: dayWords(first.date, lang) })}`}</p>}
      {showNext && <><h3 className="mb-2 mt-4 text-xs font-semibold text-slate-500">{monthWords(next, lang)}</h3>{list(later)}</>}
    </section>
  )
}
