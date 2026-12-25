import { Ban, Copy, Mail, Phone } from 'lucide-react'
import { ageOf, contactsOf, endDateOf, statusOf } from '../../lib/studentRecords'
import { nearDay } from '../../lib/shortStay'
import { isTrial, trialOf, trialShort } from '../../lib/trial'
import { useToast } from '../../lib/toast'
import Face from './Face'
import { allergyText } from '../../lib/allergies'

const TONE = { active: 'bg-green-100 text-green-800', pending: 'bg-amber-100 text-amber-800', inactive: 'bg-slate-200 text-slate-700' }

/**
 * The top of the student window: the photo, who they are, and what people open the window for (age, class,
 * first and last day, homeroom, allergy, parents). Everything is a span: it sits in the window's heading.
 * `photo` replaces the picture (the office's, which can be changed), `links` stands after the parents.
 * `banned` (office): the people who must not collect the child, from Authorized pickups; null when that could not be read.
 */
export default function StudentHeader({ s, fam, kids, homeroom, photo, links, banned = [], t, lang }) {
  const toast = useToast()
  const status = statusOf(s)
  const age = ageOf(s.dob)
  const start = String(s.start_date || '').slice(0, 10)
  const end = endDateOf(s)
  const facts = [
    [t('stClass'), [s.level, s.class_group && s.class_group !== s.level ? s.class_group : ''].filter(Boolean).join(' · ')],
    [t('age'), age != null && String(age)],
    [t('stFirstDay'), start && nearDay(start, lang)],
    [t('stLastDay'), end && nearDay(end, lang)],
    [t('trialRow'), isTrial(s) && trialShort(trialOf(s), lang)],
    [t('stHomeroom'), homeroom],
  ].filter(([, v]) => v)
  const contacts = (fam ? contactsOf(fam, kids) : contactsOf({}, [s])).filter((c) => c.name || c.email || c.phone)
  const copy = async (what) => { try { await navigator.clipboard.writeText(what); toast(t('stCopied', { what })) } catch { toast.error(t('copyFailed')) } }
  const reach = (href, Icon, what) => (
    <span className="inline-flex min-w-0 items-center gap-1">
      <a href={href} className="inline-flex min-w-0 items-center gap-1 truncate rounded text-slate-700 hover:text-pra-blue hover:underline"><Icon size={13} className="flex-none text-slate-400" /><span className="truncate">{what}</span></a>
      <button type="button" className="flex-none rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-pra-sky" aria-label={t('stCopy', { what })} title={t('stCopy', { what })} onClick={() => copy(what)}><Copy size={12} /></button>
    </span>
  )
  return (
    <span className="flex items-start gap-4 sm:gap-5">
      {photo || <Face student={s} size={84} />}
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="text-xl font-extrabold leading-tight text-slate-900">{s.full_name || '—'}</span>
          <span className={`chip ${TONE[status]}`}>{t(status === 'active' ? 'enrolled' : status === 'pending' ? 'pending' : 'past')}</span>
        </span>
        <span className="mt-0.5 block text-sm font-normal text-slate-500">{[s.nickname && `“${s.nickname}”`, s.student_code || t('noId')].filter(Boolean).join(' · ')}</span>
        <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-sm sm:gap-x-6 font-normal">
          {facts.map(([label, v]) => <span key={label} className={label === t('stHomeroom') ? 'hidden sm:block' : ''}><span className="block text-[11px] leading-4 text-slate-500">{label}</span><span className="block font-semibold leading-5 text-slate-800">{v}</span></span>)}
          {allergyText(s.allergies) && <span className="min-w-0 max-w-xs"><span className="block text-[11px] leading-4 text-slate-500">{t('stAllergy')}</span><span className="line-clamp-2 font-semibold leading-5 text-red-700" title={s.allergies}>{s.allergies}</span></span>}
        </span>
        {!banned && <span className="mt-2 block text-[13px] font-semibold leading-5 text-red-700">{t('puUnread')}</span>}
        {banned?.length > 0 && (
          <span className="mt-2 flex items-start gap-1.5 text-[13px] font-semibold leading-5 text-red-700"><Ban size={14} className="mt-[3px] flex-none" /><span>{t('puBanned')}: {banned.map((p) => `${p.name}${p.relation ? ` (${p.relation})` : ''}`).join(', ')}</span></span>
        )}
        <span className="mt-2 hidden flex-col gap-0.5 text-[13px] font-normal leading-5 sm:flex">
          {contacts.slice(0, 2).map((c, i) => (
            <span key={i} className="flex flex-wrap items-center gap-x-4">
              {(c.name || c.relation) && <span className="font-semibold text-slate-700">{c.name || t(String(c.relation).toLowerCase())}{c.name && c.relation ? <span className="font-normal text-slate-500"> ({['mother', 'father', 'guardian', 'other'].includes(c.relation.toLowerCase()) ? t(c.relation.toLowerCase()).toLowerCase() : c.relation})</span> : ''}</span>}
              {c.email && reach(`mailto:${c.email}`, Mail, c.email)}
              {c.phone && reach(`tel:${String(c.phone).replace(/[^\d+]/g, '')}`, Phone, c.phone)}
            </span>
          ))}
          {!contacts.length && <span className="text-amber-700">{t('stNoContact')}</span>}
        </span>
        {links && <span className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] font-semibold empty:hidden">{links}</span>}
      </span>
    </span>
  )
}
