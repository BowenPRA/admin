import { Undo2 } from 'lucide-react'
import { useT } from '../lib/i18n'
import { fmt } from '../lib/money'
import { dayEcho } from '../lib/invoiceDates'
import { agreedTerms } from '../lib/invoiceCopy'

/**
 * At the top of the builder on a copy (Duplicate): what was left behind from the old invoice, each
 * with a link that puts it back, the agreed prices that came along, and the period the copy is
 * still for until another is chosen. The rules are in lib/invoiceCopy.js.
 */
export default function InvoiceCopyNote({ number, inputs, cleared, onPutBack, period }) {
  const { t, lang } = useT()
  const onInvoice = new Set(inputs.students.map((e) => e.student.id))
  // Nothing to say about a student who has been taken off the copy since.
  const items = cleared.filter((x) => !x.studentId || onInvoice.has(x.studentId))
  const kept = agreedTerms(inputs)
  // The number it has now, which follows the period when another is chosen.
  const now = (x, key) => inputs.students.find((e) => e.student.id === x.studentId)?.opts[key]
  const quarter = (q) => t('ibCopyQuarterDays', { n: q.qid.slice(1), days: q.days, full: q.full })
  const text = (x) => {
    switch (x.kind) {
      case 'deduction': return t('ibCopyDeduction', { label: x.label || '—', amount: fmt(x.amount) })
      case 'note': return t('ibCopyNote', { text: x.text })
      case 'admission': return `${x.name}: ${t('newStudentFee')} (${fmt(x.amount)})`
      case 'trial': return `${x.name}: ${t('ibCopyTrial', { n: x.days, amount: fmt(x.amount) })}`
      case 'dates': return `${x.name}: ${[x.startOn && `${t('prorateFirstDay')} ${dayEcho(x.startOn, lang)}`, x.endOn && `${t('prorateLastDay')} ${dayEcho(x.endOn, lang)}`, ...x.quarters.map(quarter)].filter(Boolean).join(', ')}`
      case 'mealDays': return `${x.name}: ${t('ibCopyMealDays', { from: x.from, to: now(x, 'mealDays') })}`
      case 'months': return `${x.name}: ${t('ibCopyMonths', { from: x.from, to: now(x, 'transportMonths') })}`
      default: return ''
    }
  }
  const term = (x) => (x.kind === 'cash' ? t('ibCopyCash') : `${x.name}: ${x.kind === 'price' ? t('ibCopyPrice', { amount: fmt(x.amount) }) : t('ibCopyDiscount', { pct: x.pct })}`)
  if (!items.length && !kept.length && !period) return null
  return (
    <section className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950" aria-label={t('ibCopyCleared', { number })}>
      {period && <p className="font-semibold">{t('ibCopyPeriod', { period })}</p>}
      {items.length > 0 && (
        <div>
          <div className="font-semibold">{t('ibCopyCleared', { number })}</div>
          <ul className="mt-1 divide-y divide-amber-200/70">
            {items.map((x) => (
              <li key={x.id} className="flex items-baseline gap-3 py-1">
                <span className="min-w-0 flex-1 break-words">{text(x)}</span>
                <button type="button" className="inline-flex flex-none items-center gap-1 text-xs font-semibold text-pra-blue hover:underline" onClick={() => onPutBack(x)}><Undo2 size={12} /> {t('ibCopyPutBack')}</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {kept.length > 0 && <p><span className="font-semibold">{t('ibCopyKept')}</span> {kept.map(term).join('; ')}.</p>}
    </section>
  )
}
