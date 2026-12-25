import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BookOpenCheck, Check, ChevronLeft, CircleDot, ClipboardCopy, ListChecks, Star } from 'lucide-react'
import { useAuth } from '../../lib/AuthContext'
import { useData } from '../../lib/DataContext'
import { useToast } from '../../lib/toast'
import { useLeaveGuard } from '../../lib/useLeaveGuard'
import { ANSWER_BY, EY_CLASSES, EY_CLASS_KEYS, EY_FORMS, answered, answersText, areaName, areaText, holderOf, progress, questionKey, quarterWeeks, weekRange, writersOf } from '../../lib/newsletter/eyQuestions'
import { answerId, answerWeek, listAnswers, newestAnswers, saveAnswer } from '../../lib/newsletter/eyAnswers'
import { todayHoiAn } from '../../lib/newsletter/dates'
import { PageHeader, Segmented, Spinner } from '../../components/ui'
import { useL, Note } from '../../components/newsletter/bits'
import { SaveLine } from '../../components/newsletter/EditorBits'
import { TONES, CLASS_TONES } from '../../lib/newsletter/constants'

const nameOf = (t) => `${t.title ? `${t.title} ` : ''}${t.name}`

/** "Wed 22 Oct, 14:05" in Hội An time. */
function when(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false })
}

/** A text box that grows with what is typed. */
function AnswerBox({ value, onChange, onBlur, placeholder, label }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.max(64, el.scrollHeight + 2)}px`
  }, [value])
  return <textarea ref={ref} className="input resize-none leading-relaxed" rows={2} value={value} placeholder={placeholder} aria-label={label} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} />
}

/**
 * The answers of one quarter, loaded once and saved box by box. Each box saves a moment
 * after the typing stops, and at once when it loses focus. What someone else saved
 * comes in when the window gets focus again; a box still being typed in keeps its text.
 * One save of a box is on its way at a time, so an older one can never land last. A box not
 * saved yet is kept under its own quarter, so choosing another quarter cannot show it, or
 * save it, there.
 */
function useAnswers(school_year, quarter, toast) {
  // The answers with the quarter they belong to, so switching quarters shows nothing until the new ones are in.
  const [loaded, setLoaded] = useState({ key: '', rows: null })
  const key = `${school_year}|${quarter}`
  const rows = loaded.key === key ? loaded.rows : null
  const [error, setError] = useState('')
  const [drafts, setDrafts] = useState({})
  const draftsRef = useRef({})
  const meta = useRef({})
  const timers = useRef({})
  const flying = useRef(new Set())
  const [save, setSave] = useState('idle')
  const [failed, setFailed] = useState([])

  const fetchRows = useCallback(() => listAnswers({ school_year, quarter })
    .then((list) => ({ key: `${school_year}|${quarter}`, rows: new Map(list.map((r) => [answerId(r.week, r.class_key, r.question), r])) })), [school_year, quarter])
  useEffect(() => {
    let on = true
    // Answers that could not be read stay unread: empty boxes would invite typing over what is saved.
    fetchRows().then((v) => { if (on) { setLoaded(v); setError('') } })
      .catch((e) => { if (on) setError(e.message || String(e)) })
    return () => { on = false }
  }, [fetchRows])
  useEffect(() => {
    let on = true
    const onFocus = () => fetchRows().then((v) => { if (on) { setLoaded((old) => (old.key === v.key ? { key: v.key, rows: newestAnswers(old.rows, v.rows) } : v)); setError('') } }).catch(() => {})
    window.addEventListener('focus', onFocus)
    return () => { on = false; window.removeEventListener('focus', onFocus) }
  }, [fetchRows])
  // An answer that could not be saved: a link in The Current and quick find ask first.
  useLeaveGuard(failed.length > 0, 'An answer here is not saved yet. Leave this page and lose it?', { tab: false })
  // Closing the tab with something not saved yet asks first.
  useEffect(() => {
    const warn = (e) => { if (Object.keys(draftsRef.current).length) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])

  const setDraft = (id, text) => {
    const next = { ...draftsRef.current }
    if (text === undefined) delete next[id]; else next[id] = text
    draftsRef.current = next
    setDrafts(next)
  }
  const draftId = (week, classKey, question) => `${key}|${answerId(week, classKey, question)}`
  const flush = async (id) => {
    clearTimeout(timers.current[id])
    const text = draftsRef.current[id]
    if (text === undefined || flying.current.has(id)) return // the save on its way sends the newest words after it
    const m = meta.current[id]
    flying.current.add(id)
    setSave('saving')
    let ok = false
    try {
      const row = await saveAnswer({ school_year: m.school_year, quarter: m.quarter, week: m.week, class_key: m.classKey, question: m.question, answer: text })
      ok = true
      // Only into the quarter it belongs to: another one may be on screen by now.
      setLoaded((old) => (old.key === m.key ? { key: old.key, rows: new Map(old.rows || []).set(answerId(m.week, m.classKey, m.question), row) } : old))
      if (draftsRef.current[id] === text) setDraft(id, undefined)
      setFailed((f) => f.filter((x) => x !== id))
      setSave(Object.keys(draftsRef.current).length ? 'saving' : 'synced')
    } catch (e) {
      setFailed((f) => (f.includes(id) ? f : [...f, id]))
      setSave(typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'error')
      toast.error(e.message || String(e))
    } finally {
      flying.current.delete(id)
    }
    if (ok && draftsRef.current[id] !== undefined) flush(id)
  }
  // A shared section (Cooking) has one answer for both classes: the class it is kept under. A box
  // being typed in stays where it is, even while it is empty.
  const holder = (week, classKey, question) => holderOf(classKey, question, (ck) => drafts[draftId(week, ck, question)] !== undefined
    || !!String(rows?.get(answerId(week, ck, question))?.answer || '').trim())
  const edit = (week, forClass, question, text) => {
    const classKey = holder(week, forClass, question)
    const id = draftId(week, classKey, question)
    meta.current[id] = { key, school_year, quarter, week, classKey, question }
    setDraft(id, text)
    clearTimeout(timers.current[id])
    timers.current[id] = setTimeout(() => flush(id), 900)
  }
  const value = (week, forClass, question) => {
    const classKey = holder(week, forClass, question)
    return drafts[draftId(week, classKey, question)] ?? rows?.get(answerId(week, classKey, question))?.answer ?? ''
  }
  const row = (week, classKey, question) => rows?.get(answerId(week, holder(week, classKey, question), question)) || null
  /** Saves one box now (when it loses focus). */
  const leave = (week, classKey, question) => flush(draftId(week, holder(week, classKey, question), question))
  const retry = () => failed.forEach((id) => flush(id))
  return { rows, error, value, row, edit, leave, save, unsaved: Object.keys(drafts).length, retry }
}

export default function EyQuestions() {
  const { L, lang } = useL()
  const { me, isOffice } = useAuth()
  const { calendar, teachers, reportSettings, loading } = useData()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const today = todayHoiAn()
  const schoolYear = calendar?.schoolYear || '2026-2027'
  const now = answerWeek(today, calendar)
  const quarter = Number(params.get('q')) || now.quarter
  const weeks = useMemo(() => quarterWeeks(calendar, quarter), [calendar, quarter])
  const thisWeek = quarter === now.quarter ? Math.min(now.week, weeks.length || now.week) : 1
  const week = Math.min(Number(params.get('w')) || thisWeek, weeks.length || 1)
  // A Kindergarten teacher starts on Kindergarten, everyone else on Nursery.
  const mineEy = [...(me?.homeroom_groups || []), ...(me?.subjects || []).map((s) => String(s).split(':')[1])]
  const defaultClass = mineEy.includes('Kindergarten') && !mineEy.includes('Nursery') ? 'kindergarten' : 'nursery'
  const classKey = EY_CLASS_KEYS.includes(params.get('c')) ? params.get('c') : defaultClass
  const view = params.get('view') === 'area' ? 'area' : 'week'
  const set = (patch) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) { if (v == null || v === '') next.delete(k); else next.set(k, String(v)) }
    setParams(next, { replace: true })
  }
  const ans = useAnswers(schoolYear, quarter, toast)

  if (!loading && calendar && !ans.rows && ans.error) return <Note tone="red" action={<button type="button" className="btn-secondary !py-1 text-xs" onClick={() => window.location.reload()}>{L('Reload', 'Tải lại')}</button>}>{L('The answers could not be loaded:', 'Không tải được câu trả lời:')} {ans.error}</Note>
  if (loading || !calendar || !ans.rows) return <Spinner />
  const cls = EY_CLASSES[classKey]
  const form = EY_FORMS[classKey]
  const w = weeks.find((x) => x.week === week)
  const getter = (wk, ck) => (k) => ans.value(wk, ck, k)
  const p = progress(classKey, getter(week, classKey))
  const tone = TONES[CLASS_TONES[classKey]]
  const quarters = (calendar.quarters || []).map((x) => Number(String(x.id || '').replace(/\D/g, ''))).filter(Boolean)
  const copy = async (text, what) => {
    try { await navigator.clipboard.writeText(text); toast(L(`Copied ${what}.`, `Đã sao chép ${what}.`)) } catch { toast.error(L('The browser did not allow copying.', 'Trình duyệt không cho sao chép.')) }
  }
  const title = `${cls.name} · ${L(`Quarter ${quarter} · Week ${week}`, `Quý ${quarter} · Tuần ${week}`)}${w ? ` (${weekRange(w, lang === 'vi' ? 'vi' : 'en')})` : ''}`

  return (
    <div className="space-y-4">
      {isOffice && <Link to="/newsletter" className="inline-flex items-center gap-1 text-sm font-semibold text-pra-blue"><ChevronLeft size={16} />{L('Newsletter', 'Bản tin')}</Link>}
      <PageHeader title={L('Early Years weekly questions', 'Câu hỏi hằng tuần Early Years')}
        subtitle={L(`Each week the Nursery and Kindergarten teachers answer these about their class, by ${ANSWER_BY.en}. Mr. Seth writes the Early Years newsletter from the answers. The sections follow the Early Years report, so at the end of the quarter "By report area" shows each area week by week.`,
          `Mỗi tuần, giáo viên Nursery và Kindergarten trả lời các câu hỏi này về lớp mình, trước ${ANSWER_BY.vi}. Thầy Seth viết bản tin Early Years từ các câu trả lời. Các mục theo đúng báo cáo Early Years, nên cuối quý mục "Theo lĩnh vực" cho xem từng lĩnh vực qua các tuần.`)}>
        <SaveLine save={ans.save} unsaved={ans.unsaved} onRetry={ans.retry} L={L} />
      </PageHeader>

      <div className="card space-y-3 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented value={classKey} onChange={(v) => set({ c: v })} options={EY_CLASS_KEYS.map((k) => ({ value: k, label: `${EY_CLASSES[k].emoji} ${EY_CLASSES[k].name}` }))} />
          <Segmented value={view} onChange={(v) => set({ view: v === 'week' ? null : v })} options={[{ value: 'week', label: L('Week by week', 'Theo tuần') }, { value: 'area', label: L('By report area', 'Theo lĩnh vực') }]} />
          {quarters.length > 1 && (
            <select className="input ml-auto !w-auto !py-1.5 text-sm" value={quarter} onChange={(e) => set({ q: e.target.value, w: null })} aria-label={L('Quarter', 'Quý')}>
              {quarters.map((n) => <option key={n} value={n}>{L(`Quarter ${n}`, `Quý ${n}`)}</option>)}
            </select>
          )}
        </div>
        {view === 'week' && (
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {weeks.map((x) => {
              const pr = progress(classKey, getter(x.week, classKey))
              const on = x.week === week
              const current = quarter === now.quarter && x.week === thisWeek
              const dot = pr.done === 0 ? 'bg-slate-300' : pr.done >= pr.total ? 'bg-green-500' : 'bg-amber-400'
              return (
                <button key={x.week} type="button" onClick={() => set({ w: x.week })} aria-pressed={on}
                  className={`flex min-w-[92px] flex-none flex-col items-start rounded-lg border px-2.5 py-1.5 text-left text-xs ${on ? 'border-pra-blue bg-sky-50' : 'border-slate-200 hover:border-slate-300'} ${current && !on ? 'ring-1 ring-pra-sky' : ''}`}>
                  <span className="flex items-center gap-1.5 font-bold text-slate-800"><span className={`h-2 w-2 rounded-full ${dot}`} />{L(`Week ${x.week}`, `Tuần ${x.week}`)}</span>
                  <span className="text-slate-500">{weekRange(x, lang === 'vi' ? 'vi' : 'en')}</span>
                  <span className="tabular-nums text-slate-400">{pr.done}/{pr.total}{current ? ` · ${L('now', 'tuần này')}` : ''}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {view === 'week' ? (
        <>
          <section className="flex flex-wrap items-center gap-3 rounded-2xl border p-4" style={{ background: tone.pale, borderColor: tone.edge }}>
            <span className="text-2xl" aria-hidden>{cls.emoji}</span>
            <div className="min-w-0 flex-1 basis-56">
              <b className="block text-slate-800">{title}</b>
              <span className="text-sm text-slate-600">{L(`${p.done} of ${p.total} sections answered. Please keep answers brief: one or two sentences, or bullet points.`, `Đã trả lời ${p.done}/${p.total} mục. Vui lòng trả lời ngắn gọn: một hai câu, hoặc gạch đầu dòng.`)}</span>
            </div>
            <button type="button" className="btn-secondary" disabled={!p.done} onClick={() => copy(answersText(classKey, getter(week, classKey), `${cls.emoji} ${title}`), L('the answers', 'câu trả lời'))}><ClipboardCopy size={16} />{L('Copy for the newsletter', 'Sao chép cho bản tin')}</button>
          </section>
          {form.map((s) => <SectionCard key={s.key} section={s} cls={cls} week={week} ans={ans} teachers={teachers} reportSettings={reportSettings} me={me} L={L} lang={lang} />)}
        </>
      ) : (
        <AreaView classKey={classKey} cls={cls} quarter={quarter} weeks={weeks} ans={ans} reportSettings={reportSettings} L={L} lang={lang} copy={copy} onWeek={(n) => set({ view: null, w: n })} params={params} set={set} />
      )}
    </div>
  )
}

function SectionCard({ section: s, cls, week, ans, teachers, reportSettings, me, L, lang }) {
  const writers = writersOf(s, cls.yearGroup, teachers)
  const mine = !!me?.email && writers.some((t) => String(t.email || '').toLowerCase() === String(me.email).toLowerCase())
  const done = answered(s, (k) => ans.value(week, cls.key, k))
  const area = areaName(s.area, reportSettings, lang === 'vi' ? 'vi' : 'en', true)
  const who =(email) => {
    if (!email) return ''
    if (email === 'Google Doc') return L('from the Google Doc', 'từ Google Doc')
    const t = (teachers || []).find((x) => String(x.email || '').toLowerCase() === String(email).toLowerCase())
    return t ? nameOf(t) : email === 'offline' ? L('this browser', 'trình duyệt này') : email.split('@')[0]
  }
  return (
    <section className={`card overflow-hidden ${mine ? 'ring-1 ring-pra-sky' : ''}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-slate-100 px-4 py-2.5">
        <span className="text-lg" aria-hidden>{s.emoji}</span>
        <b className="text-slate-800">{L(s.en, s.vi)}</b>
        {done ? <Check size={16} className="text-green-600" aria-label={L('Answered', 'Đã trả lời')} /> : <CircleDot size={15} className="text-slate-300" aria-hidden />}
        <span className="ml-auto flex flex-wrap items-center gap-1.5 text-xs">
          {mine && <span className="chip bg-sky-100 text-sky-800"><Star size={11} className="mr-1" />{L('Yours', 'Của bạn')}</span>}
          {writers.length > 0 && <span className="text-slate-500">{writers.map(nameOf).join(', ')}</span>}
          {s.shared && <span className="chip bg-amber-50 text-amber-800" title={L('Write it under either class: it shows and counts under both.', 'Viết ở lớp nào cũng được: câu trả lời hiện và được tính cho cả hai lớp.')}>{L('One answer for both classes', 'Một câu trả lời cho cả hai lớp')}</span>}
          {area ? <span className="chip bg-slate-100 text-slate-600" title={L('Where this goes on the Early Years report', 'Mục này thuộc phần nào trên báo cáo Early Years')}><BookOpenCheck size={11} className="mr-1" />{L(`Report: ${area}`, `Báo cáo: ${area}`)}</span>
            : <span className="chip bg-green-50 text-green-800">{L('Newsletter only', 'Chỉ cho bản tin')}</span>}
        </span>
      </div>
      <div className="space-y-4 p-4">
        {s.questions.map((qq) => {
          const k = questionKey(s, qq)
          const row = ans.row(week, cls.key, k)
          return (
            <div key={k} className="space-y-1.5">
              <div className="text-sm font-semibold text-slate-800">{qq.en}
                {lang === 'vi' && qq.vi && <span className="block text-xs font-normal text-slate-500">{qq.vi}</span>}
                {qq.hint && <span className="block text-xs font-normal text-slate-500">{L(qq.hint, qq.hintVi)}</span>}
              </div>
              <AnswerBox value={ans.value(week, cls.key, k)} label={qq.en} placeholder={L('In English, briefly', 'Bằng tiếng Anh, ngắn gọn')}
                onChange={(v) => ans.edit(week, cls.key, k, v)} onBlur={() => ans.leave(week, cls.key, k)} />
              {row?.updated_at && String(row.answer || '').trim() && <div className="text-[11px] text-slate-400">{L(`Saved by ${who(row.updated_by)}, ${when(row.updated_at)}`, `${who(row.updated_by)} lưu lúc ${when(row.updated_at)}`)}</div>}
            </div>
          )
        })}
      </div>
    </section>
  )
}

/** One report area's answers, week by week, for writing the progress reports. */
function AreaView({ classKey, cls, quarter, weeks, ans, reportSettings, L, lang, copy, onWeek, params, set }) {
  const form = EY_FORMS[classKey]
  // The report areas of this form, in its order (two Kindergarten sections share Understanding the World).
  const areas = []
  for (const s of form) if (s.area && !areas.some((a) => a.area === s.area)) areas.push({ area: s.area, sections: form.filter((x) => x.area === s.area) })
  const pick = areas.find((a) => a.area === params.get('area')) || areas[0]
  const get = (wk, k) => ans.value(wk, classKey, k)
  const filled = weeks.filter((w) => pick.sections.some((s) => answered(s, (k) => get(w.week, k))))
  const name = areaName(pick.area, reportSettings, lang === 'vi' ? 'vi' : 'en')
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {areas.map((a) => (
          <button key={a.area} type="button" aria-pressed={a.area === pick.area} onClick={() => set({ area: a.area })}
            className={`rounded-full border px-3 py-1 text-sm font-semibold ${a.area === pick.area ? 'border-pra-blue bg-pra-blue text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'}`}>
            {a.sections[0].emoji} {areaName(a.area, reportSettings, lang === 'vi' ? 'vi' : 'en', true)}
          </button>
        ))}
      </div>
      <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-sky-200 bg-sky-50/70 p-4">
        <ListChecks size={20} className="flex-none text-pra-blue" />
        <div className="min-w-0 flex-1 basis-56">
          <b className="block text-slate-800">{cls.name} · {name} · {L(`Quarter ${quarter}`, `Quý ${quarter}`)}</b>
          <span className="text-sm text-slate-600">{L(`Answered in ${filled.length} of ${weeks.length} weeks. Read it before writing the ${name} comments on the ${cls.name} reports.`, `Đã trả lời ${filled.length}/${weeks.length} tuần. Đọc phần này trước khi viết nhận xét ${name} trên báo cáo ${cls.name}.`)}</span>
        </div>
        <button type="button" className="btn-secondary" disabled={!filled.length} onClick={() => copy(areaText(classKey, pick.sections.map((s) => s.key), weeks, get), name)}><ClipboardCopy size={16} />{L('Copy all weeks', 'Sao chép mọi tuần')}</button>
      </section>
      {!filled.length ? <Note tone="sky">{L('No answers for this area yet this quarter.', 'Quý này chưa có câu trả lời nào cho lĩnh vực này.')}</Note> : (
        <ol className="space-y-3">
          {filled.map((w) => (
            <li key={w.week} className="card p-4">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <b className="text-slate-800">{L(`Week ${w.week}`, `Tuần ${w.week}`)}</b>
                <span className="text-xs text-slate-500">{weekRange(w, lang === 'vi' ? 'vi' : 'en')}</span>
                <button type="button" className="ml-auto text-xs font-semibold text-pra-blue hover:underline" onClick={() => onWeek(w.week)}>{L('Open this week', 'Mở tuần này')}</button>
              </div>
              <div className="space-y-2">
                {pick.sections.flatMap((s) => s.questions.map((qq) => {
                  const text = String(get(w.week, questionKey(s, qq)) || '').trim()
                  return text ? (
                    <div key={questionKey(s, qq)}>
                      <div className="text-xs text-slate-500">{pick.sections.length > 1 ? `${s.emoji} ${s.en} · ` : ''}{qq.en}</div>
                      <p className="whitespace-pre-line text-sm text-slate-800">{text}</p>
                    </div>
                  ) : null
                }))}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
