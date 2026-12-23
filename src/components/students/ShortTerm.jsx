import { Link } from 'react-router-dom'
import { useT } from '../../lib/i18n'
import { ageOf, isPast } from '../../lib/studentRecords'
import { trialLine, trialNote, trialShort } from '../../lib/trial'
import { missingFor, nearDay, shortTitle } from '../../lib/shortStay'
import { stayLength } from '../../lib/report/utils'
import Face from './Face'
import { allergyText } from '../../lib/allergies'

/**
 * Students > Short-term: everyone on a short stay, by when they come (lib/shortStay.js). `groups`
 * from shortStayGroups, `quarter` the quarter's name for the finished ones, `ctx` = { students,
 * families, enrollments }, `x` as in StudentRows. What is still missing is shown to the office only.
 */
export default function ShortTerm({ groups, quarter, ctx, x }) {
  const { t, lang } = useT()
  const title = (g) => shortTitle(g, t, lang, quarter)
  return (
    <div className="divide-y divide-slate-200">
      {groups.map((g) => (
        <section key={g.id} aria-label={title(g)} className="pb-2">
          <div className="px-4 pb-1 pt-4">
            <h2 className="text-base font-bold text-slate-900">{title(g)} <span className="font-semibold text-slate-400">· {g.items.length}</span></h2>
            {g.kind === 'dates' && x.canEdit && <p className="mt-0.5 max-w-2xl text-xs text-slate-500">{t('stDatesMissingHint')}</p>}
          </div>
          <table className="w-full table-fixed text-sm">
            <thead>
              <tr>
                <th className="th pl-4">{t('student')}</th>
                <th className="th hidden w-24 sm:table-cell">{t('stFirstDay')}</th>
                <th className="th hidden w-24 sm:table-cell">{t('stLastDay')}</th>
                <th className="th hidden w-24 lg:table-cell">{t(g.kind === 'here' ? 'stDaysLeft' : 'stLength')}</th>
                <th className="th hidden w-28 md:table-cell">{t('trialRow')}</th>
                {x.canEdit && <th className="th w-[38%] pr-4 md:w-[27%]">{t('stStillMissing')}</th>}
              </tr>
            </thead>
            <tbody>
              {g.items.map(({ s, stay }, i) => {
                const next = g.items[i + 1]?.s
                const prev = g.items[i - 1]?.s
                const withPrev = !!s.family_id && prev?.family_id === s.family_id
                const sibling = withPrev || (!!s.family_id && next?.family_id === s.family_id)
                const age = ageOf(s.dob)
                const gone = isPast(s)
                const none = <span className="text-slate-300">—</span>
                const length = stayLength(s, lang)
                const left = stay.left == null ? none : stay.left === 0 ? t('stLastDayToday') : stay.left === 1 ? t('stDayLeft') : t('stNDays', { n: stay.left })
                const missing = x.canEdit ? missingFor(s, stay, ctx, x.today) : []
                return (
                  <tr key={s.id} onClick={() => x.onOpen(s)} className={`cursor-pointer align-top transition-colors hover:bg-sky-50/60 ${withPrev ? '' : 'border-t border-slate-100'} ${gone ? 'text-slate-500' : 'text-slate-700'}`}>
                    <td className="relative py-2 pl-4 pr-3">
                      {/* Brothers and sisters: one line down the side of their rows. */}
                      {sibling && <span aria-hidden="true" className={`absolute left-1.5 w-0.5 bg-pra-green/60 ${withPrev ? 'top-0' : 'top-3 rounded-t'} ${next?.family_id === s.family_id ? 'bottom-0' : 'bottom-3 rounded-b'}`} />}
                      <div className="flex items-center gap-3">
                        <Face student={s} size={44} className={gone ? 'opacity-70' : ''} />
                        <div className="min-w-0">
                          <button type="button" className="block max-w-full truncate rounded text-left font-semibold text-slate-900 focus-visible:ring-2 focus-visible:ring-pra-sky" title={s.full_name}
                            onClick={(e) => { e.stopPropagation(); x.onOpen(s) }}>{s.full_name}</button>
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <span className="truncate">{[s.nickname, s.level, age != null && t('stYears', { n: age })].filter(Boolean).join(' · ')}</span>
                            {allergyText(s.allergies) && <span className="flex-none font-semibold text-red-700" title={s.allergies}>{t('stAllergy')}</span>}
                          </div>
                          <div className="text-xs text-slate-600 sm:hidden">{[stay.from && nearDay(stay.from, lang), stay.to && nearDay(stay.to, lang)].filter(Boolean).join(' – ')}{stay.left != null ? ` · ${left}` : ''}</div>
                        </div>
                      </div>
                    </td>
                    <td className="hidden py-2 pr-3 pt-3 tabular-nums sm:table-cell">{stay.from ? nearDay(stay.from, lang) : none}</td>
                    <td className="hidden py-2 pr-3 pt-3 tabular-nums sm:table-cell">{stay.to ? nearDay(stay.to, lang) : none}</td>
                    <td className="hidden py-2 pr-3 pt-3 lg:table-cell">{g.kind === 'here' ? <><span className={stay.left <= 7 ? 'font-semibold text-slate-900' : ''}>{left}</span><span className="block text-xs text-slate-500">{length}</span></> : length || none}</td>
                    <td className="hidden py-2 pr-3 pt-3 md:table-cell" title={stay.trial ? `${trialLine(stay.trial, lang)}${trialNote(s) ? ` · ${trialNote(s)}` : ''}` : undefined}>{stay.trial ? trialShort(stay.trial, lang) : none}</td>
                    {x.canEdit && (
                      <td className="py-2 pr-4 pt-3" onClick={(e) => { if (missing.length) e.stopPropagation() }}>
                        {!missing.length ? <span className="text-xs text-green-700">{t('stNothingMissing')}</span> : (
                          <ul className="flex flex-wrap gap-x-1 text-[13px] leading-5">
                            {missing.map((m, j) => {
                              const cls = 'rounded text-pra-blue hover:underline focus-visible:ring-2 focus-visible:ring-pra-sky'
                              const text = t(`stMiss_${m.key}`)
                              return (
                                <li key={m.key}>
                                  {m.form ? <Link className={cls} to={`/enrollments?form=${m.form}`}>{text}</Link>
                                    : <button type="button" className={cls} onClick={() => x.onOpen(s, m)}>{text}</button>}{j < missing.length - 1 ? ',' : ''}
                                </li>
                              )
                            })}
                          </ul>
                        )}
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  )
}
