import { ChevronDown, ChevronUp, Footprints, MoreHorizontal, UtensilsCrossed, Utensils } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { PROGRAMS } from '../../lib/fees'
import { ageOf, endDateOf, isEnrolled, isPast, isPending, partialFrom, startsLater } from '../../lib/studentRecords'
import { nearDay } from '../../lib/shortStay'
import { programReason } from '../../lib/program'
import { isTrial, trialLine, trialMailState, trialNote, trialOf, trialShort } from '../../lib/trial'
import { needsCodeUpdate, normalizeCode } from '../../lib/studentIds'
import Face from './Face'
import Popover from './Popover'
import { TrialMailChip } from './TrialEmail'
import { allergyText } from '../../lib/allergies'

// The student list and the Faces view (pages/Students.jsx). `x` is what the page knows and can do:
// { today, canEdit, busy, famById, familyOptions, programs, openSteps, flagDays, onOpen(s, at),
//   onFamily(family), onMeals(s, value), onMove(s, familyId), onTrial(s) }.

const programWords = (id, lang) => { const p = PROGRAMS.find((q) => q.id === id); return p ? (lang === 'vi' ? p.vi : p.en) : id }

/** Where a student stands, in words: "Until 22 Jan", "Starts 5 Jan", "Trial 5–7 Jan". Amber when it asks for a look. */
export function WhenText({ s, today, showStatus = false }) {
  const { t, lang } = useT()
  const start = String(s.start_date || '').slice(0, 10)
  const end = endDateOf(s)
  const parts = []
  if (isTrial(s)) parts.push([t('stTrial', { dates: trialShort(trialOf(s), lang) }), 'text-teal-800', `${trialLine(trialOf(s), lang)}${trialNote(s) ? ` · ${trialNote(s)}` : ''}`])
  if (isPending(s) && !isTrial(s)) parts.push(start ? [t('stStarts', { date: nearDay(start, lang) }), start < today ? 'text-amber-700' : 'text-slate-700'] : [t('stNoFirstDay'), 'text-amber-700'])
  if (isPending(s) && isTrial(s) && start && start !== trialOf(s).from) parts.push([t('stStarts', { date: nearDay(start, lang) }), 'text-slate-500'])
  if (startsLater(s, today)) parts.push([t('stEnrolledStarts', { date: nearDay(start, lang) }), 'font-semibold text-amber-700', t('startsLaterLong', { date: nearDay(start, lang) })])
  if (end) parts.push([t(end < today ? 'stFinished' : 'stUntil', { date: nearDay(end, lang) }), end < today && !isPast(s) ? 'font-semibold text-amber-700' : isPast(s) ? '' : 'text-slate-700', t('endDate')])
  if (partialFrom(s) && !isPast(s)) parts.push([t('fromTime', { time: partialFrom(s) }), 'text-slate-500', t('partialDay')])
  if (showStatus && !isEnrolled(s)) parts.unshift([t(isPending(s) ? 'pending' : 'past'), 'text-slate-500'])
  return parts.map(([text, tone, title], i) => <span key={i} className={`block ${tone}`} title={title}>{text}</span>)
}

/** The small marks at the end of a row: steps to finish, and the trial email once it is due (before that it is one of the steps). */
function Marks({ s, x }) {
  const { t, lang } = useT()
  const steps = x.openSteps.get(s.id)
  const mail = x.canEdit ? trialMailState(s, { today: x.today, flagDays: x.flagDays }) : null
  return (<>
    {mail && !mail.sent && (mail.soon || mail.moved) && <TrialMailChip m={mail} />}
    {steps > 0 && (
      <button type="button" className="rounded px-1.5 py-0.5 text-[11px] font-semibold text-pra-navy hover:bg-sky-100 hover:underline" title={`${t('obTitle')}: ${t(steps === 1 ? 'stepsOpenOne' : 'stepsOpen', { n: steps })}`}
        onClick={(e) => { e.stopPropagation(); x.onOpen(s, { part: 'steps' }) }}>{t('stSteps', { n: steps })}</button>
    )}
    {needsCodeUpdate(s) && <span className="text-[11px] text-sky-700" title={`→ ${normalizeCode(s.student_code)}`}>{lang === 'vi' ? 'mã cũ' : 'old ID'}</span>}
  </>)
}

/** Meals, the family and trial days of one student, behind one quiet button on the row (office). Amber while meals are not answered. */
function RowMenu({ s, x }) {
  const { t } = useT()
  const name = s.nickname || s.full_name
  const open = s.meals == null && !isPast(s)
  const word = s.meals === true ? t('stMealsYes') : s.meals === false ? t('stMealsNo') : t('mealsFilter')
  const Icon = s.meals === false ? UtensilsCrossed : s.meals === true || open ? Utensils : MoreHorizontal
  return (
    <Popover label={t('stRowMenu', { name })} title={word} button={<><Icon size={16} />{open && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white" />}</>}
      className="relative flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-pra-sky">
      {(close) => (
        <div className="space-y-3">
          <div>
            <div className="label">{t('mealsAtPra')}</div>
            <div className="seg w-full" role="group" aria-label={t('mealsAtPra')}>
              {[[true, 'mealsYes'], [false, 'mealsNo']].map(([v, k]) => (
                <button key={k} type="button" className="flex-1" disabled={x.busy} aria-pressed={s.meals === v} onClick={() => { if (s.meals !== v) x.onMeals(s, v); close() }}>{t(k)}</button>
              ))}
            </div>
            {s.meals == null && <p className="mt-1 text-xs text-amber-700">{t('mealsUnknown')}</p>}
          </div>
          <label className="block">
            <span className="label">{t('family')}</span>
            <select className="input" value={s.family_id || ''} disabled={x.busy} onChange={(e) => { x.onMove(s, e.target.value); close() }}>
              {x.familyOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
          {isPending(s) && !isTrial(s) && (
            <button type="button" className="btn-secondary w-full justify-center" title={t('makeTrialHint')} onClick={() => { close(); x.onTrial(s) }}><Footprints size={15} /> {t('trialBook')}</button>
          )}
        </div>
      )}
    </Popover>
  )
}

function Head({ col, sort, onSort, children, className = '' }) {
  const on = sort.col === col
  const Arrow = on && sort.dir === 'desc' ? ChevronDown : ChevronUp
  return (
    <th className={`th ${className}`} aria-sort={on ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className="group inline-flex items-center gap-0.5 rounded hover:text-slate-800 focus-visible:ring-2 focus-visible:ring-pra-sky" onClick={() => onSort(col)}>
        <span className="uppercase">{children}</span><Arrow size={13} className={on ? '' : 'opacity-0 group-hover:opacity-40'} />
      </button>
    </th>
  )
}

const GroupHead = ({ g }) => <>{g.title} <span className="font-semibold text-slate-400">· {g.rows.length}</span></>

/** The list: `groups` = [{ id, title, rows }], a heading for each one that has a title. */
export function StudentTable({ groups, sort, onSort, x, showStatus = false }) {
  const { t, lang } = useT()
  return (
    <div className="roster">
    <table className="w-full table-fixed text-sm">
      <thead className="border-b border-slate-100">
        <tr>
          <Head col="name" sort={sort} onSort={onSort} className="pl-4">{t('student')}</Head>
          <Head col="level" sort={sort} onSort={onSort} className="hidden w-28 sm:table-cell">{t('stClass')}</Head>
          <Head col="age" sort={sort} onSort={onSort} className="hidden w-14 md:table-cell">{t('age')}</Head>
          <th className="th hidden w-36 sm:table-cell">{t('stDates')}</th>
          <Head col="family" sort={sort} onSort={onSort} className="roster-family hidden w-[20%] lg:table-cell">{t('family')}</Head>
          <th className="th w-24 sm:w-28 xl:w-36"><span className="sr-only">{t('stStepsPart')}</span></th>
          {x.canEdit && <th className="w-11"><span className="sr-only">{t('mealsCol')}</span></th>}
        </tr>
      </thead>
      {groups.map((g) => (
        <tbody key={g.id}>
          {/* One cell per column, hidden with it: a heading over seven columns squeezed the names on a phone, where only three are shown. */}
          {g.title && (
            <tr className="bg-slate-50/70">
              <th scope="rowgroup" className="whitespace-nowrap px-4 py-1.5 text-left text-xs font-bold text-pra-navy"><GroupHead g={g} /></th>
              {['sm', 'md', 'sm', 'lg'].map((at, i) => <td key={i} className={{ sm: 'hidden sm:table-cell', md: 'hidden md:table-cell', lg: 'roster-family hidden lg:table-cell' }[at]} />)}
              <td />{x.canEdit && <td />}
            </tr>
          )}
          {g.rows.map((s) => {
            const age = ageOf(s.dob)
            const past = isPast(s)
            const info = x.programs.get(s.id)
            const program = info?.program || s.program || 'regular'
            const fam = x.famById[s.family_id]
            return (
              <tr key={s.id} onClick={() => x.onOpen(s)} className={`cursor-pointer border-t border-slate-100 transition-colors hover:bg-sky-50/60 ${past ? 'text-slate-500' : 'text-slate-600'}`}>
                <td className="py-2 pl-4 pr-3">
                  <div className="flex items-center gap-3">
                    <Face student={s} size={40} className={past ? 'opacity-70' : ''} />
                    <div className="min-w-0">
                      <button type="button" className={`block max-w-full truncate rounded text-left font-semibold focus-visible:ring-2 focus-visible:ring-pra-sky ${past ? 'text-slate-600' : 'text-slate-900'}`} title={s.full_name}
                        onClick={(e) => { e.stopPropagation(); x.onOpen(s) }}>{s.full_name}</button>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <span className="truncate">{s.nickname && <span className="font-medium text-slate-600">{s.nickname} · </span>}
                        {s.student_code || <span className="text-amber-700">{t('noId')}</span>}
                        <span className="sm:hidden"> · {s.level}</span></span>
                        {allergyText(s.allergies) && <span className="flex-none font-semibold text-red-700" title={s.allergies}>{t('stAllergy')}</span>}
                      </div>
                      <div className="truncate text-xs sm:hidden"><WhenText s={s} today={x.today} showStatus={showStatus} /></div>
                    </div>
                  </div>
                </td>
                <td className="hidden py-2 pr-3 sm:table-cell">
                  <span className="block">{s.level || '—'}</span>
                  {s.class_group && s.class_group !== s.level && <span className="block truncate text-xs text-slate-500">{s.class_group}</span>}
                  {program !== 'regular' && <span className="block truncate text-xs text-slate-500" title={info?.fromDates ? programReason(info, lang) : undefined}>{programWords(program, lang)}</span>}
                </td>
                <td className="hidden py-2 pr-3 tabular-nums md:table-cell">{age ?? '—'}</td>
                <td className="hidden py-2 pr-3 sm:table-cell"><WhenText s={s} today={x.today} showStatus={showStatus} /></td>
                <td className="roster-family hidden py-2 pr-3 lg:table-cell">
                  {fam ? (x.canEdit
                    ? <button type="button" className="block max-w-full truncate rounded text-left hover:text-pra-blue hover:underline focus-visible:ring-2 focus-visible:ring-pra-sky" title={`${fam.name} · ${t('stOpenFamily')}`} onClick={(e) => { e.stopPropagation(); x.onFamily(fam) }}>{fam.name}</button>
                    : <span className="block truncate" title={fam.name}>{fam.name}</span>)
                    : <span className={past ? '' : 'text-amber-700'}>{t('stNoFamily')}</span>}
                </td>
                <td className="py-2 pr-2"><div className="flex flex-wrap items-center justify-end gap-1"><Marks s={s} x={x} /></div></td>
                {x.canEdit && <td className="py-2 pr-2" onClick={(e) => e.stopPropagation()}><RowMenu s={s} x={x} /></td>}
              </tr>
            )
          })}
        </tbody>
      ))}
    </table>
    </div>
  )
}

/** Everyone's photo with the name under it, a block for each class: for finding a child by face. */
export function StudentFaces({ groups, x, showStatus = false }) {
  const { t } = useT()
  return (
    <div className="space-y-6 p-4">
      {groups.map((g) => (
        <section key={g.id}>
          {g.title && <h2 className="mb-2.5 text-sm font-bold text-pra-navy"><GroupHead g={g} /></h2>}
          <div className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-x-3 gap-y-4 sm:grid-cols-[repeat(auto-fill,minmax(124px,1fr))]">
            {g.rows.map((s) => (
              <button key={s.id} type="button" onClick={() => x.onOpen(s)} title={s.full_name}
                className="group rounded-xl text-left focus-visible:ring-2 focus-visible:ring-pra-sky focus-visible:ring-offset-2">
                <span className="relative block overflow-hidden rounded-xl border border-slate-200 group-hover:border-pra-blue">
                  <Face student={s} square className={isPast(s) ? 'opacity-70' : ''} />
                  {allergyText(s.allergies) && <span className="absolute bottom-1.5 left-1.5 rounded bg-white/95 px-1.5 py-0.5 text-[11px] font-semibold text-red-700" title={s.allergies}>{t('stAllergy')}</span>}
                </span>
                <span className="mt-1.5 block truncate text-sm font-semibold text-slate-900 group-hover:text-pra-blue">{s.nickname || s.full_name}</span>
                <span className="block truncate text-xs text-slate-500">{s.nickname ? s.full_name : s.student_code}</span>
                <span className="block truncate text-xs text-slate-500"><WhenText s={s} today={x.today} showStatus={showStatus} /></span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
