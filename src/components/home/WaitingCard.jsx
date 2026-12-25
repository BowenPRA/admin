import { Link } from 'react-router-dom'
import { ArrowRight, CircleCheck } from 'lucide-react'
import { useT } from '../../lib/i18n'

/**
 * The office's list of what waits for a person, one line each with its number, and where to do it.
 * items = [{ id, icon, n, label, detail, to | onClick, alert }]. `loading` while the lists are being read;
 * `failed` names the ones that could not be, so a missing line is not taken for nothing to do.
 */
export default function WaitingCard({ items, loading, failed = [] }) {
  const { t } = useT()
  const cls = 'group flex h-full w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-slate-50'
  const inside = ({ icon: Icon, n, label, detail, alert }) => (<>
    <Icon size={18} className={`flex-none ${alert ? 'text-red-600' : 'text-slate-400 group-hover:text-pra-blue'}`} />
    <span className={`min-w-[1.75rem] flex-none text-right text-xl font-black tabular-nums ${alert ? 'text-red-600' : 'text-pra-navy'}`}>{n}</span>
    <span className="min-w-0 flex-1">
      <span className="block text-sm font-semibold leading-snug text-slate-800">{label}</span>
      {detail && <span className="block text-xs text-slate-500">{detail}</span>}
    </span>
    <ArrowRight size={15} className="flex-none text-slate-300 group-hover:text-pra-blue" />
  </>)
  return (
    <section className="card p-3 sm:p-4">
      <h2 className="px-3 pb-1.5 pt-1 text-base font-bold text-slate-800">{t('hmWaiting')}</h2>
      {items.length > 0 && (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,16.5rem),1fr))] gap-x-3">
          {items.map((it) => <li key={it.id}>{it.to ? <Link to={it.to} className={cls}>{inside(it)}</Link> : <button type="button" onClick={it.onClick} className={cls}>{inside(it)}</button>}</li>)}
        </ul>
      )}
      {!items.length && !loading && !failed.length && <p className="flex items-center gap-2 px-3 py-3 text-sm text-slate-600"><CircleCheck size={18} className="text-pra-green" />{t('hmNothing')}</p>}
      {loading && <p className="px-3 py-1.5 text-xs text-slate-500">{t('loading')}</p>}
      {failed.length > 0 && <p className="px-3 py-1.5 text-xs font-semibold text-red-600">{t('hmFailed', { what: failed.map((k) => t(k)).join(', ') })}</p>}
    </section>
  )
}
