import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Shuffle, ArrowRight } from 'lucide-react'
import { db } from '../../lib/db'
import { useAuth } from '../../lib/AuthContext'
import { sameTeacher } from '../../lib/schedule'
import { coversBy, coverCount, sortSlots, slotTitle, slotWhere } from '../../lib/cover'
import { useW, today, addDays, shortDay, staffTablesMissing } from '../../lib/staffLog'
import { Card } from '../ui'

// Home: cover in the coming week (pages/Cover.jsx). What you cover, who covers
// your classes while you are away, and for the office and the head every
// cover still being filled. Nothing shows when there is none, or while the
// table is not set up.

export default function HomeCoverCard() {
  const { L, lang } = useW()
  const { me, isOffice, isHead } = useAuth()
  const [covers, setCovers] = useState(null)
  const [unread, setUnread] = useState(false)
  useEffect(() => {
    let alive = true
    // Read again when the page is looked at again: cover is often arranged at 7:30 for the same morning. A read that
    // failed says so (a table that is not set up yet does not): "no cover" would send nobody to the class.
    const look = () => db.covers.between(today(), addDays(today(), 7)).then((list) => { if (alive) { setCovers(list || []); setUnread(false) } }, (e) => { if (alive) { setCovers((cur) => cur || []); setUnread(!staffTablesMissing(e)) } })
    look()
    const onShow = () => { if (document.visibilityState === 'visible') look() }
    document.addEventListener('visibilitychange', onShow)
    return () => { alive = false; document.removeEventListener('visibilitychange', onShow) }
  }, [])
  if (unread && !covers?.length) return <p role="alert" className="card px-5 py-3 text-sm font-semibold text-red-700">{L('Cover could not be read. Open the Cover page to see whether you cover a class.', 'Không đọc được lịch dạy thay. Hãy mở trang Dạy thay để xem bạn có dạy thay lớp nào không.')}</p>
  if (!covers?.length) return null

  const name = me?.name || ''
  const mine = name ? coversBy(covers, name).sort((a, b) => a.cover.on_date.localeCompare(b.cover.on_date)) : []
  const myAway = name ? covers.filter((c) => sameTeacher(c.absent, name)).sort((a, b) => a.on_date.localeCompare(b.on_date)) : []
  const editor = isOffice || isHead
  const all = editor ? [...covers].sort((a, b) => a.on_date.localeCompare(b.on_date)) : []
  if (!mine.length && !myAway.length && !all.length) return null

  const when = (d) => (d === today() ? L('Today', 'Hôm nay') : d === addDays(today(), 1) ? L('Tomorrow', 'Ngày mai') : shortDay(d, lang))
  return (
    <Card title={<span className="flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-700"><Shuffle size={16} /></span>{L('Cover', 'Dạy thay')}</span>}
      actions={<Link to="/cover" className="btn-ghost text-xs">{L('All cover', 'Tất cả lịch dạy thay')} <ArrowRight size={14} /></Link>}>
      <div className="space-y-4">
        {mine.length > 0 && (
          <div>
            <h3 className="label">{L('You cover', 'Bạn dạy thay')}</h3>
            <ul className="space-y-2">
              {mine.map(({ cover: c, slots }) => (
                <li key={c.id}>
                  <Link to={`/cover?date=${c.on_date}`} className="text-sm font-semibold text-slate-800 hover:text-pra-blue">{when(c.on_date)} · {L(`for ${c.absent}`, `thay ${c.absent}`)}</Link>
                  <ul className="mt-1 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                    {slots.map((s) => (
                      <li key={s.id} className="flex items-center gap-3 rounded-lg border border-green-200 bg-green-50 px-3 py-1.5 text-sm text-green-900">
                        <span className="w-[5.5rem] flex-none text-xs font-semibold tabular-nums opacity-70">{s.time}</span>
                        <span className="min-w-0"><span className="block truncate font-semibold">{slotTitle(s, L)}</span><span className="block truncate text-[11px] opacity-75">{slotWhere(s)}{s.knock ? ` · ${L(`${s.usual}'s lesson`, `tiết của ${s.usual}`)}` : ''}</span></span>
                      </li>
                    ))}
                  </ul>
                  {c.note && <p className="mt-1 text-xs text-slate-500">{c.note}</p>}
                </li>
              ))}
            </ul>
          </div>
        )}
        {myAway.length > 0 && (
          <div>
            <h3 className="label">{L('Your classes while you are away', 'Lớp của bạn khi bạn vắng')}</h3>
            <ul className="space-y-1 text-sm">
              {myAway.map((c) => (
                <li key={c.id}>
                  <Link to={`/cover?date=${c.on_date}`} className="font-semibold text-slate-800 hover:text-pra-blue">{when(c.on_date)}</Link>
                  <span className="text-slate-600">: {sortSlots(c.slots || []).filter((s) => !s.knock).map((s) => `${s.time.split('–')[0]} ${slotTitle(s, L)} → ${s.none ? L('no cover', 'không cần') : s.cover || '?'}`).join(' · ')}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {all.length > 0 && (
          <div>
            <h3 className="label">{L('Away this week', 'Vắng trong tuần')}</h3>
            <ul className="flex flex-wrap gap-2">
              {all.map((c) => {
                const n = coverCount(c)
                return (
                  <li key={c.id}>
                    <Link to={`/cover?date=${c.on_date}`} className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm hover:border-pra-blue ${n.done < n.total ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-white'}`}>
                      <span className="font-semibold text-slate-800">{when(c.on_date)} · {c.absent}</span>
                      <span className={`chip ${n.done < n.total ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'}`}>{n.done}/{n.total}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>
    </Card>
  )
}
