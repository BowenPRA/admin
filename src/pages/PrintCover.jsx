import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { db } from '../lib/db'
import { useAuth } from '../lib/AuthContext'
import { tFor } from '../lib/i18n'
import { PrintShell, Masthead, layout, usePrintLang, H, mm } from '../components/print/Sheets'
import { sortSlots, slotTitle, coverHeading, coverCount } from '../lib/cover'
import { useW, today, longDay, staffError } from '../lib/staffLog'

// The day's cover on paper (A4 portrait): for each person away, every lesson,
// homeroom and duty with who covers it, for the staff room wall.

const MM = { title: 8, note: 6, head: 6.5, row: 8, gap: 6 }
const COLS = '22mm 1fr 30mm 22mm 46mm'

export default function PrintCover() {
  const { L } = useW()
  const { displayName } = useAuth()
  const [params, setParams] = useSearchParams()
  const { lang, setLang } = usePrintLang(params, setParams)
  const T = useMemo(() => tFor(lang), [lang])
  const w = (en, vi) => (lang === 'vi' ? vi : en)
  const L2 = (en, vi) => w(en, vi)
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get('date') || '') ? params.get('date') : today()
  const [data, setData] = useState({ key: '', covers: null, error: null })
  useEffect(() => {
    let alive = true
    db.covers.between(date, date).then((list) => alive && setData({ key: date, covers: list || [], error: null }), (e) => alive && setData({ key: date, covers: [], error: e }))
    return () => { alive = false }
  }, [date])
  const covers = data.key === date ? data.covers : null

  const sheets = useMemo(() => {
    if (!covers?.length) return []
    const blocks = [{ type: 'masthead', h: H.masthead }]
    covers.forEach((c) => blocks.push({
      type: 'cover', c, rows: sortSlots(c.slots || []), keep: true, min: 3, row: MM.row,
      head: (first) => (first ? MM.title + (c.note ? MM.note : 0) : 0) + MM.head, tail: () => MM.gap,
    }))
    return layout(blocks, 'portrait')
  }, [covers])

  const renderBlock = (b) => {
    if (b.type === 'masthead') {
      const n = covers.reduce((a, c) => { const x = coverCount(c); return { done: a.done + x.done, total: a.total + x.total } }, { done: 0, total: 0 })
      return <Masthead overline={w('Palm River Academy English Center', 'Trung tâm Anh ngữ Palm River Academy')} title={w('Cover', 'Dạy thay')} sub={`${longDay(date, lang)} ${date.slice(0, 4)} · ${w(`${n.done} of ${n.total} covered`, `đã có ${n.done}/${n.total}`)}`} />
    }
    const { c } = b
    return (
      <div style={{ marginBottom: mm(MM.gap) }}>
        {b.first && (
          <>
            <div className="flex items-end text-[11pt] font-black text-pra-navy" style={{ height: mm(MM.title) }}>{coverHeading(c, L2, lang)}</div>
            {c.note && <div className="truncate text-[8.5pt] text-slate-600" style={{ height: mm(MM.note) }}>{w('Note', 'Ghi chú')}: {c.note}</div>}
          </>
        )}
        <div className="ps-thead grid items-end" style={{ gridTemplateColumns: COLS, height: mm(MM.head) }}>
          <span>{w('Time', 'Giờ')}</span><span>{w('Lesson', 'Tiết')}</span><span>{w('Class', 'Lớp')}</span><span>{w('Room', 'Phòng')}</span><span>{w('Covered by', 'Người dạy thay')}</span>
        </div>
        {b.rows.map((s) => (
          <div key={s.id} className="ps-row grid items-center" style={{ gridTemplateColumns: COLS, height: mm(MM.row), background: s.knock ? '#f8fafc' : undefined }}>
            <span className="tabular-nums text-slate-600">{s.time}</span>
            <span className="min-w-0">
              <span className="block truncate font-semibold">{s.knock ? '↳ ' : ''}{slotTitle(s, L2)}</span>
              {(s.knock || s.note) && <span className="block truncate text-[6.5pt] text-slate-500">{[s.knock && w(`for ${s.usual}`, `thay ${s.usual}`), s.note].filter(Boolean).join(' · ')}</span>}
            </span>
            <span className="truncate">{(s.classes || []).join(', ')}</span>
            <span className="truncate">{s.room}</span>
            <span className={`truncate text-[9pt] font-bold ${s.cover || s.none ? 'text-slate-900' : 'text-red-600'}`}>{s.none ? <i className="font-normal text-slate-500">{w('No cover needed', 'Không cần dạy thay')}</i> : s.cover || w('Not covered yet', 'Chưa có người')}</span>
          </div>
        ))}
      </div>
    )
  }

  const title = w(`Cover · ${longDay(date, 'en')}`, `Dạy thay · ${longDay(date, 'vi')}`)
  return (
    <PrintShell T={T} lang={lang} setLang={setLang} orientation="portrait" back={`/cover?date=${date}`} docTitle={title} running={title} by={displayName}
      loading={!covers} error={data.error ? staffError(data.error, L) : ''} sheets={sheets} renderBlock={renderBlock} empty={L('Nobody is away on this day.', 'Không ai vắng trong ngày này.')} />
  )
}
