import { useMemo, useState } from 'react'
import { X } from 'lucide-react'
import { foldName } from '../../lib/names'
import { photoSrc } from '../../lib/report/photo'
import { statusOf as studentStatus } from '../../lib/studentRecords'
import { LEVELS } from '../../lib/fees'
import { label, severityOf, statusOfIncident, studentName, typeLabel, typeOf } from '../../lib/incidents'
import { Avatar } from '../ui'

// Small pieces of the Incidents page and window: the chips, and the box that picks students.

export function TypeChip({ x, lang }) {
  return <span className={`chip ${typeOf(x.type).tone}`}>{typeLabel(x, lang)}</span>
}

export function SeverityChip({ id, lang }) {
  const sv = severityOf(id)
  return sv ? <span className={`chip ${sv.tone}`}>{label(sv, lang)}</span> : null
}

export function StatusChip({ id, lang }) {
  const st = statusOfIncident(id)
  return <span className={`chip gap-1.5 ${st.tone}`}><span className={`h-2 w-2 rounded-full ${st.dot}`} />{label(st, lang)}</span>
}

/** A student as a chip: photo or initials, name, year group, and an × to take them off. */
function StudentChip({ s, onRemove, t }) {
  const name = studentName(s)
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 py-0.5 pl-0.5 pr-2 text-sm ring-1 ring-sky-200">
      <Avatar src={photoSrc(s.photo)} name={name} size={24} />
      <span className="font-semibold text-slate-800">{name}</span>
      {s.level && <span className="text-xs text-slate-500">{s.level}</span>}
      {onRemove && <button type="button" onClick={onRemove} aria-label={t('remove')} className="ml-0.5 rounded-full p-0.5 text-slate-400 hover:bg-white hover:text-red-600"><X size={13} /></button>}
    </span>
  )
}

/**
 * Picks one or more students: type part of a name (with or without accents) or a year
 * group, then click. Enrolled and pending students are offered; students who have left
 * only when nobody else matches.
 */
export function StudentPicker({ value, onChange, students, t }) {
  const [q, setQ] = useState('')
  const picked = value.map((id) => students.find((s) => s.id === id)).filter(Boolean)
  const matches = useMemo(() => {
    const needle = foldName(q)
    if (!needle) return []
    const hit = (s) => !value.includes(s.id) && [s.nickname, s.full_name, s.level].some((v) => foldName(v).includes(needle))
    const order = (a, b) => (LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level)) || studentName(a).localeCompare(studentName(b))
    const current = students.filter((s) => studentStatus(s) !== 'inactive' && hit(s)).sort(order)
    return (current.length ? current : students.filter(hit).sort(order)).slice(0, 8)
  }, [q, students, value])
  const add = (s) => { onChange([...value, s.id]); setQ('') }

  return (
    <div className="space-y-2">
      {picked.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {picked.map((s) => <StudentChip key={s.id} s={s} t={t} onRemove={() => onChange(value.filter((id) => id !== s.id))} />)}
        </div>
      )}
      <div className="relative">
        <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={picked.length ? t('incAddAnother') : t('incFindStudent')}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (matches[0]) add(matches[0]) } }} aria-label={t('incStudents')} />
        {matches.length > 0 && (
          <ul className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
            {matches.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => add(s)} className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-sm hover:bg-sky-50">
                  <Avatar src={photoSrc(s.photo)} name={studentName(s)} size={28} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-slate-800">{studentName(s)}</span>
                    {s.nickname && s.full_name && <span className="block truncate text-xs text-slate-500">{s.full_name}</span>}
                  </span>
                  <span className="flex-none text-xs text-slate-500">{s.level}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

/** The students on an incident, read-only. */
export function StudentChips({ list, t }) {
  return <div className="flex flex-wrap gap-1.5">{list.map((s) => <StudentChip key={s.id} s={s} t={t} />)}</div>
}
