// The week as boxes to write in: each day a column (a card on a phone), each meal a row, and in
// every box the English above its Vietnamese, one dish to a line, so a mismatch is easy to see.

import { useLayoutEffect, useRef } from 'react'
import { DAY_NAMES, LANGS, MEALS, MEAL_NAMES, menuLabels } from '../../lib/menu/week'

/** A text box as tall as what is in it. */
function Dishes({ value, onChange, onBlur, disabled, label, lang }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + 2}px`
  }, [value])
  return (
    <textarea ref={ref} rows={2} lang={lang} aria-label={label} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} onBlur={onBlur}
      placeholder={lang === 'en' ? 'English' : 'Tiếng Việt'}
      className={`block w-full resize-none overflow-hidden rounded-md border border-transparent bg-transparent px-1.5 py-1 text-[13px] leading-5 placeholder:text-slate-300 focus:border-pra-blue focus:bg-white focus:outline-none enabled:hover:border-slate-300 ${lang === 'vi' ? 'text-slate-600' : 'text-slate-900'}`} />
  )
}

/**
 * `text(lang, meal, day)` and `onText(lang, meal, day, value)`: what each box shows and its changes.
 * `flags`: what to look at (menuChecks and Claude's lines), each with its day, meal and words.
 */
export default function MenuGrid({ menu, text, onText, onBlur, flags, disabled, L, lang }) {
  const labels = menuLabels(menu)
  const flagsAt = (day, meal) => flags.filter((f) => f.day === day && (f.meal || 'lunch') === meal)
  return (
    <div className="space-y-4 lg:grid lg:grid-cols-[84px_repeat(5,minmax(0,1fr))] lg:grid-rows-[repeat(4,auto)] lg:gap-0 lg:space-y-0 lg:overflow-hidden lg:rounded-2xl lg:border lg:border-slate-200 lg:bg-white">
      <div className="hidden lg:row-span-4 lg:grid lg:grid-rows-subgrid" aria-hidden="true">
        <div className="border-b border-slate-200 bg-sky-50" />
        {MEALS.map((meal) => (
          <div key={meal} className={`border-b border-slate-100 px-2.5 py-3 text-xs font-bold last:border-b-0 ${meal === 'lunch' ? 'bg-green-100/70 text-green-900' : 'bg-slate-50 text-pra-navy'}`}>{MEAL_NAMES[meal][lang === 'vi' ? 'vi' : 'en']}</div>
        ))}
      </div>
      {DAY_NAMES.en.map((name, day) => (
        <section key={name} aria-label={L(name, DAY_NAMES.vi[day])} className="overflow-hidden rounded-2xl border border-slate-200 bg-white lg:row-span-4 lg:grid lg:grid-rows-subgrid lg:rounded-none lg:border-0 lg:border-l">
          <h2 className="border-b border-slate-200 bg-sky-50 px-3 py-2 text-sm font-bold text-pra-navy lg:text-center">
            {L(name, DAY_NAMES.vi[day])} <span className="block text-xs font-normal text-slate-500 max-lg:inline">{L(labels.day_dates[day], labels.day_dates_vi[day])}</span>
          </h2>
          {MEALS.map((meal) => {
            const here = flagsAt(day, meal)
            const stop = here.some((f) => f.level === 'stop')
            return (
              <div key={meal} data-box={`${meal}-${day}`} className={`border-b border-slate-100 p-1.5 last:border-b-0 ${stop ? 'bg-red-50' : here.length ? 'bg-amber-50' : meal === 'lunch' ? 'bg-green-50/60' : ''}`}>
                <div className="px-1.5 pt-0.5 text-[11px] font-bold text-slate-500 lg:hidden">{MEAL_NAMES[meal][lang === 'vi' ? 'vi' : 'en']}</div>
                {LANGS.map((l, i) => (
                  <div key={l} className={i ? 'mt-1 border-t border-dashed border-slate-200 pt-1' : ''}>
                    <Dishes lang={l} value={text(l, meal, day)} disabled={disabled} onBlur={onBlur} onChange={(v) => onText(l, meal, day, v)}
                      label={`${DAY_NAMES.en[day]}, ${MEAL_NAMES[meal].en}, ${l === 'en' ? 'English' : 'Vietnamese'}`} />
                  </div>
                ))}
                {here.map((f, i) => <p key={i} className={`px-1.5 pt-1 text-[11px] leading-4 ${f.level === 'stop' ? 'text-red-800' : 'text-amber-900'}`}>{L(f.en, f.vi)}</p>)}
              </div>
            )
          })}
        </section>
      ))}
    </div>
  )
}
