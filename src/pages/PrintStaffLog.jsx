import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { db } from '../lib/db'
import { useData } from '../lib/DataContext'
import { useAuth } from '../lib/AuthContext'
import { tFor } from '../lib/i18n'
import { noClassDays } from '../lib/studentDates'
import { PrintShell, Masthead, layout, usePrintLang, H, mm, bodyWidth } from '../components/print/Sheets'
import {
  useW, today, monthKey, addMonths, monthDates, wdShort, monthTitle, isoWeekday, timeValue, STAFF_STATUSES, STATUS_OF, STATUS_LONG,
  lateBy, staffName, jobLabel, sortStaff, monthTotals, daysText, staffError,
} from '../lib/staffLog'

// The staff log on paper (A4 landscape): the month for everyone on one grid,
// then each person's month as on Ms. Hien's sheet (Bảng chấm công): the day,
// the mark, the time in and out, the notes and the totals.

const MM = { gridHead: 9, gridRow: 5.4, legend: 6, personTitle: 7, personGrid: 23.5, personTotals: 5, noteLine: 3.6, gap: 5 }
// A line of notes holds about 240 letters: enough lines for all of them, so a long note is neither cut nor over the next person.
const notesText = (notes) => notes.map((m) => `${Number(m.on_date.slice(8))}: ${m.note}`).join('  ·  ')
const noteLines = (notes) => (notes.length ? Math.min(20, Math.ceil((notesText(notes).length + 10) / 210)) : 0)
const W = (lang) => (en, vi) => (lang === 'vi' ? vi : en)

export default function PrintStaffLog() {
  const { L, lang: appLang } = useW()
  const { calendar } = useData()
  const { displayName } = useAuth()
  const [params, setParams] = useSearchParams()
  const { lang, setLang, setParam } = usePrintLang(params, setParams)
  const T = useMemo(() => tFor(lang), [lang])
  const w = W(lang)
  const month = /^\d{4}-\d{2}$/.test(params.get('month') || '') ? params.get('month') : monthKey(today())
  const detail = params.get('detail') !== 'no'
  const dates = useMemo(() => monthDates(month), [month])
  const [data, setData] = useState({ key: '', staff: null, marks: null, error: null })
  useEffect(() => {
    let alive = true
    Promise.all([db.staff.list(), db.staff.days.between(dates[0], dates.at(-1))])
      .then(([staff, marks]) => alive && setData({ key: month, staff: sortStaff(staff), marks, error: null }))
      .catch((e) => alive && setData({ key: month, staff: [], marks: [], error: e }))
    return () => { alive = false }
  }, [month, dates])
  const ready = data.key === month && data.staff
  const closed = useMemo(() => noClassDays(calendar), [calendar])

  const people = useMemo(() => {
    if (!ready) return []
    const byPerson = new Map()
    for (const m of data.marks) byPerson.set(m.staff_id, [...(byPerson.get(m.staff_id) || []), m])
    return data.staff.filter((p) => p.active !== false || byPerson.has(p.id)).map((p) => {
      const marks = byPerson.get(p.id) || []
      return { p, byDate: Object.fromEntries(marks.map((m) => [m.on_date, m])), tot: monthTotals(p, marks), notes: marks.filter((m) => m.note).sort((a, b) => a.on_date.localeCompare(b.on_date)) }
    })
  }, [ready, data])

  const sheets = useMemo(() => {
    if (!people.length) return []
    const blocks = [{ type: 'masthead', h: H.masthead }]
    blocks.push({ type: 'grid', rows: people, keep: true, min: 3, row: MM.gridRow, head: () => MM.gridHead, tail: (last) => (last ? MM.legend + MM.gap : 0) })
    if (detail) {
      people.forEach((x, i) => {
        blocks.push({ type: 'person', x, newSheet: i === 0 ? 'always' : false, h: MM.personTitle + MM.personGrid + MM.personTotals + noteLines(x.notes) * MM.noteLine + MM.gap })
      })
    }
    return layout(blocks)
  }, [people, detail])

  const title = w(`Staff log · ${monthTitle(month, 'en')}`, `Bảng chấm công · ${monthTitle(month, 'vi')}`)
  const renderBlock = (b) => {
    if (b.type === 'masthead') return <Masthead overline={w('Palm River Academy English Center', 'Trung tâm Anh ngữ Palm River Academy')} title={w('Staff log', 'Bảng chấm công')} sub={`${monthTitle(month, lang)} · ${w(`from 1 to ${dates.length}`, `từ ngày 01 đến ngày ${dates.length}`)} · ${people.length} ${w('people', 'nhân viên')}`} />
    if (b.type === 'grid') return <Grid b={b} dates={dates} closed={closed} lang={lang} />
    return <Person x={b.x} dates={dates} closed={closed} lang={lang} month={month} />
  }
  const controls = (
    <>
      <select className="input w-auto !py-1.5" value={month} onChange={(e) => setParam('month', e.target.value)}>
        {[-3, -2, -1, 0, 1].map((n) => addMonths(monthKey(today()), n)).concat(month).filter((v, i, a) => a.indexOf(v) === i).sort().map((k) => <option key={k} value={k}>{monthTitle(k, appLang)}</option>)}
      </select>
      <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={detail} onChange={(e) => setParam('detail', e.target.checked ? '' : 'no')} /> {L("Each person's times", 'Giờ của từng người')}</label>
    </>
  )
  return (
    <PrintShell T={T} lang={lang} setLang={setLang} back={`/staff?view=month&month=${month}`} controls={controls} docTitle={title} running={title} by={displayName}
      loading={!ready} error={data.error ? staffError(data.error, L) : ''} sheets={sheets} renderBlock={renderBlock} empty={L('Nobody is on the staff log yet.', 'Chưa có ai trong danh sách chấm công.')} />
  )
}

const TOTALS = [['worked', ['Days', 'Công']], ['late', ['Late', 'Trễ']], ['leave', ['P', 'P']], ['sick', ['Ô', 'Ô']], ['unpaid', ['KL', 'KL']], ['absent', ['V', 'V']]]

function Grid({ b, dates, closed, lang }) {
  const w = W(lang)
  const nameW = 40
  const totW = 9
  const dayW = (bodyWidth('landscape') - nameW - totW * TOTALS.length) / dates.length
  const cols = `${mm(nameW)} repeat(${dates.length}, ${mm(dayW)}) repeat(${TOTALS.length}, ${mm(totW)})`
  const tint = (d) => (isoWeekday(d) > 5 ? '#eef1f5' : closed.has(d) ? '#f6f8fa' : undefined)
  return (
    <div>
      <div className="att-grid" style={{ gridTemplateColumns: cols }}>
        <div className="att-gh justify-start pl-[2mm]" style={{ height: mm(MM.gridHead) }}>{w('Name', 'Họ tên')}</div>
        {dates.map((d) => <div key={d} className="att-gh flex-col" style={{ height: mm(MM.gridHead), background: tint(d) }}><span className="text-[5.5pt] font-semibold">{wdShort(d, lang)}</span><span>{Number(d.slice(8))}</span></div>)}
        {TOTALS.map(([k, [en, vi]], i) => <div key={k} className={`att-gh ${i === 0 ? 'att-tot' : ''}`} style={{ height: mm(MM.gridHead) }}>{w(en, vi)}</div>)}
        {b.rows.map(({ p, byDate, tot }, r) => (
          <Row key={p.id} r={r}>
            <div className={`att-c justify-start truncate pl-[2mm] font-semibold ${r % 2 ? 'att-zebra' : ''}`} style={{ height: mm(MM.gridRow) }}>{staffName(p)}</div>
            {dates.map((d) => {
              const m = byDate[d]
              const s = STATUS_OF[m?.status]
              return <div key={d} className="att-c relative" style={{ height: mm(MM.gridRow), background: tint(d) }}><span style={{ fontWeight: 800, fontSize: '6.5pt', color: s ? CODE_COLOR[s.key] : '#cbd5e1' }}>{s ? s.code : ''}</span>{lateBy(p, m) > 0 && <span className="absolute bottom-[0.5mm] left-1/2 h-[0.9mm] w-[0.9mm] -translate-x-1/2 rounded-full" style={{ background: '#f59e0b' }} />}</div>
            })}
            {TOTALS.map(([k], i) => <div key={k} className={`att-c justify-end pr-[1.5mm] tabular-nums ${i === 0 ? 'att-tot font-bold' : ''}`} style={{ height: mm(MM.gridRow), color: tot[k] || i === 0 ? '#1f2937' : '#cbd5e1' }}>{k === 'worked' ? daysText(tot[k], lang) : tot[k]}</div>)}
          </Row>
        ))}
      </div>
      {b.last !== false && <LegendLine lang={lang} />}
    </div>
  )
}
const Row = ({ children }) => <>{children}</>

const CODE_COLOR = { in: '#15803d', half: '#4d7c0f', leave: '#0369a1', sick: '#6d28d9', unpaid: '#b45309', absent: '#b91c1c', off: '#94a3b8' }

function LegendLine({ lang }) {
  const w = W(lang)
  return (
    <div className="flex flex-wrap items-center gap-x-[4mm] pt-[1.8mm] text-[6.5pt] text-slate-500" style={{ height: mm(MM.legend) }}>
      {STAFF_STATUSES.map((s) => <span key={s.key}><b style={{ color: CODE_COLOR[s.key] }}>{s.code}</b> {w(...STATUS_LONG[s.key])}</span>)}
      <span><span className="mr-[0.8mm] inline-block h-[1.2mm] w-[1.2mm] rounded-full align-middle" style={{ background: '#f59e0b' }} />{w('late', 'đi trễ')}</span>
      <span>{w('Days: a half day counts 0.5', 'Công: nửa ngày tính 0,5')}</span>
    </div>
  )
}

/** One person's month, as on Ms. Hien's sheet. */
function Person({ x: { p, byDate, tot, notes }, dates, closed, lang, month }) {
  const w = W(lang)
  const labelW = 24
  const dayW = (bodyWidth('landscape') - labelW) / dates.length
  const cols = `${mm(labelW)} repeat(${dates.length}, ${mm(dayW)})`
  const tint = (d) => (isoWeekday(d) > 5 ? '#eef1f5' : closed.has(d) ? '#f6f8fa' : undefined)
  const rowH = [4, 4.5, 5, 5, 5]
  const last = dates.at(-1)
  const range = lang === 'vi' ? `Từ ngày 01/${month.slice(5)}/${month.slice(0, 4)} đến ngày ${last.slice(8)}/${month.slice(5)}/${month.slice(0, 4)}` : `1 to ${Number(last.slice(8))} ${monthTitle(month, 'en')}`
  const lines = [
    { label: w('Day', 'Thứ'), cell: (d) => wdShort(d, lang), cls: 'text-[5.5pt] text-slate-500' },
    { label: w('Date', 'Ngày'), cell: (d) => Number(d.slice(8)), cls: 'font-bold text-slate-700' },
    { label: w('Mark', 'Ký hiệu'), cell: (d) => { const s = STATUS_OF[byDate[d]?.status]; return s ? <span style={{ color: CODE_COLOR[s.key], fontWeight: 800 }}>{s.code}</span> : '' } },
    { label: w('Time in', 'Giờ đến'), cell: (d) => { const m = byDate[d]; return m?.time_in ? <span style={{ color: lateBy(p, m) > 0 ? '#b45309' : undefined, fontWeight: lateBy(p, m) > 0 ? 700 : 400 }}>{timeValue(m.time_in)}</span> : '' }, cls: 'text-[6pt] tabular-nums' },
    { label: w('Time out', 'Giờ về'), cell: (d) => (byDate[d]?.time_out ? timeValue(byDate[d].time_out) : ''), cls: 'text-[6pt] tabular-nums' },
  ]
  const noteText = notesText(notes)
  return (
    <div style={{ marginBottom: mm(MM.gap) }}>
      <div className="flex items-baseline gap-[3mm]" style={{ height: mm(MM.personTitle) }}>
        <span className="text-[10pt] font-black text-pra-navy">{staffName(p)}</span>
        <span className="text-[7.5pt] text-slate-500">{[jobLabel(p.job, lang), p.usual_in && `${timeValue(p.usual_in)}–${timeValue(p.usual_out)}`].filter(Boolean).join(' · ')}</span>
        <span className="ml-auto text-[7.5pt] italic text-slate-500">{range}</span>
      </div>
      <div className="att-grid" style={{ gridTemplateColumns: cols }}>
        {lines.map((ln, i) => (
          <Row key={ln.label}>
            <div className={`att-c justify-start pl-[1.5mm] text-[6.5pt] font-semibold text-slate-600 ${i === 0 ? 'bg-slate-100' : ''}`} style={{ height: mm(rowH[i]) }}>{ln.label}</div>
            {dates.map((d) => <div key={d} className={`att-c ${ln.cls || ''}`} style={{ height: mm(rowH[i]), background: tint(d) || (i === 0 ? '#f1f5f9' : undefined), borderLeft: '0.15mm solid #eef2f6' }}>{ln.cell(d)}</div>)}
          </Row>
        ))}
      </div>
      <div className="flex items-center gap-[4mm] text-[7.5pt]" style={{ height: mm(MM.personTotals) }}>
        <span><b>{daysText(tot.worked, lang)}</b> {w('days worked', 'ngày công')}</span>
        {['late', 'leave', 'sick', 'unpaid', 'absent'].map((k) => <span key={k} className={tot[k] ? '' : 'text-slate-400'}>{k === 'late' ? w('Late', 'Đi trễ') : w(...STATUS_LONG[k])}: <b>{tot[k]}</b></span>)}
      </div>
      {noteText && <div className="overflow-hidden text-[6.5pt] leading-[3.6mm] text-slate-600" style={{ height: mm(noteLines(notes) * MM.noteLine) }}><b>{w('Notes', 'Ghi chú')}:</b> {noteText}</div>}
    </div>
  )
}
