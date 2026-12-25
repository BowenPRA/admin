import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CalendarDays, Check, ChevronRight, CircleDot, Eye, Globe, MessageSquareText, Newspaper, PencilLine, Plus, ShieldCheck, Users } from 'lucide-react'
import { useAuth } from '../../lib/AuthContext'
import { useData } from '../../lib/DataContext'
import { useToast } from '../../lib/toast'
import { EDITIONS, HIDDEN_PARTS, TONES } from '../../lib/newsletter/constants'
import { issueChecks, statusOf, sortParts } from '../../lib/newsletter/payload'
import { plain } from '../../lib/newsletter/text'
import { listIssues, listParts, listViews, sumViews, createIssue } from '../../lib/newsletter/data'
import { issueLabel, longDay, todayHoiAn, enDay } from '../../lib/newsletter/dates'
import { academicCalendar } from '../../lib/newsletter/calendarFeed'
import { newIssue, nextFreeFriday, openFriday } from '../../lib/newsletter/newIssue'
import { Empty, Modal, PageHeader, Segmented, Spinner } from '../../components/ui'
import { useL } from '../../components/newsletter/bits'
import { StatusChips, ownsCorner } from '../../components/newsletter/status'
import { cornerCount } from '../../components/newsletter/EditorBits'
import { JobChip, fmtWhen } from '../../components/newsletter/ScheduleBits'
import { listNewsletterJobs, isApprover } from '../../lib/mail'
import { listAnswers, answerId } from '../../lib/newsletter/eyAnswers'
import { EY_CLASSES, EY_CLASS_KEYS, classAnswers, progress } from '../../lib/newsletter/eyQuestions'
import EyQuestions from './EyQuestions'

export default function Newsletters() {
  const { isOffice } = useAuth()
  return isOffice ? <OfficeList /> : <TeacherList />
}

/** "Nursery 8/11 · Kindergarten 5/12": how much of a week's Early Years questions is answered. */
function eyProgress(answers, week) {
  if (!answers) return null
  const get = (ck) => classAnswers(ck, (c, k) => answers.get(answerId(week, c, k))?.answer)
  return EY_CLASS_KEYS.map((ck) => ({ name: EY_CLASSES[ck].name, ...progress(ck, get(ck)) }))
}

function OfficeList() {
  const { L, lang } = useL()
  const { me } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const { calendar, schedule, teachers } = useData()
  const [state, setState] = useState(null)
  const [filter, setFilter] = useState('all')
  const [creating, setCreating] = useState(false)
  const [starting, setStarting] = useState('')

  useEffect(() => {
    let on = true
    ;(async () => {
      try {
        const issues = await listIssues()
        const today = todayHoiAn()
        // Parts only for issues still being worked on, and the latest ones (the list's chips need them).
        const want = issues.filter((i) => i.status !== 'published' || i.issue_date >= today || issues.indexOf(i) < 6).map((i) => i.id)
        // Schedules come from the outbox; before its SQL is run there are none. The same for the Early Years answers.
        const ey = issues.filter((i) => i.edition === 'ey' && i.issue_date >= today).sort((a, b) => a.issue_date.localeCompare(b.issue_date))[0]
        const [parts, views, jobs, answers] = await Promise.all([listParts(want), listViews(issues.filter((i) => i.status === 'published').map((i) => i.slug)), listNewsletterJobs().catch(() => ({})),
          ey ? listAnswers({ school_year: ey.school_year, quarter: ey.quarter }).then((rows) => ({ quarter: Number(ey.quarter), map: new Map(rows.map((r) => [answerId(r.week, r.class_key, r.question), r])) })).catch(() => null) : null])
        if (on) setState({ issues, parts, views, jobs, answers, error: '' })
      } catch (e) { if (on) setState({ issues: [], parts: [], views: [], jobs: {}, answers: null, error: e.message || String(e) }) }
    })()
    return () => { on = false }
  }, [])

  const partsOf = useMemo(() => {
    const m = new Map()
    for (const p of state?.parts || []) m.set(p.newsletter_id, [...(m.get(p.newsletter_id) || []), p])
    return m
  }, [state])

  if (!state) return <Spinner />
  const today = todayHoiAn()
  const issues = state.issues.filter((i) => filter === 'all' || i.edition === filter)
  const upcoming = state.issues.filter((i) => i.issue_date >= today).sort((a, b) => a.issue_date.localeCompare(b.issue_date))
  const nextFriday = upcoming[0]?.issue_date
  const thisWeek = nextFriday ? upcoming.filter((i) => i.issue_date === nextFriday) : []
  const toApprove = isApprover(me) ? state.issues.filter((i) => state.jobs?.[i.id]?.status === 'waiting') : []
  // The coming Friday: each newsletter not started for it yet gets a card that starts it in one click.
  const friday = openFriday(calendar, today) // past the weeks PRA is closed
  const notStarted = Object.values(EDITIONS).filter((ed) => !state.issues.some((i) => i.edition === ed.id && String(i.issue_date).slice(0, 10) === friday))
  const start = async (opts) => {
    try {
      const last = state.issues.filter((i) => i.edition === opts.edition && i.issue_date < opts.date).sort((a, b) => b.issue_date.localeCompare(a.issue_date))[0]
      const [lastParts, events] = await Promise.all([last ? listParts(last.id) : [], academicCalendar()])
      const { issue, parts } = newIssue({ ...opts, last: last ? { issue: last, parts: lastParts } : null, calendar, events, schedule, teachers })
      const made = await createIssue(issue, parts)
      navigate(`/newsletter/${made.issue.id}`)
    } catch (e) { toast.error(e.message || String(e)) }
  }
  const startNow = async (ed) => { setStarting(ed.id); await start({ edition: ed.id, date: friday, from: 'last' }); setStarting('') }
  const byQuarter = []
  for (const i of issues) {
    const k = `${i.school_year} · ${L(`Quarter ${i.quarter}`, `Quý ${i.quarter}`)}`
    const g = byQuarter.find((x) => x.k === k) || (byQuarter.push({ k, rows: [] }), byQuarter[byQuarter.length - 1])
    g.rows.push(i)
  }

  return (
    <div className="space-y-5">
      <PageHeader title={L('Newsletter', 'Bản tin')} subtitle={L('The Palm River Post and the Early Years newsletter. Schedule sends an issue to families at a set time, once Seth or Bowen approves it. Publish puts it on pra.edu.vn now and saves the email in admin@ Drafts.', 'The Palm River Post và bản tin Early Years. Hẹn giờ: số báo được gửi cho gia đình đúng giờ đã chọn, sau khi thầy Seth hoặc thầy Bowen duyệt. Đăng: số báo lên pra.edu.vn ngay và email được lưu trong Thư nháp admin@.')}>
        <Link to="/newsletter/questions" className="btn-secondary"><MessageSquareText size={16} />{L('Early Years questions', 'Câu hỏi Early Years')}</Link>
        <button className="btn-primary" disabled={!!state.error} onClick={() => setCreating(true)}><Plus size={16} />{L('New issue', 'Số mới')}</button>
      </PageHeader>
      {state.error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</div>}
      {toApprove.map((i) => (
        <Link key={i.id} to={`/newsletter/${i.id}`} className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 hover:bg-amber-100/70">
          <ShieldCheck size={18} className="flex-none" />
          <b>{L(`${EDITIONS[i.edition].short}, ${issueLabel(i, 'en')}: waiting for your approval`, `${EDITIONS[i.edition].short}, ${issueLabel(i, 'vi')}: chờ bạn duyệt`)}</b>
          <span>{L(`It is set to go ${fmtWhen(state.jobs[i.id].send_at, L)}. Open it, read the email, then Approve.`, `Hẹn gửi ${fmtWhen(state.jobs[i.id].send_at, L)}. Mở số báo, xem email, rồi bấm Duyệt.`)}</span>
          <ChevronRight size={16} className="ml-auto flex-none" />
        </Link>
      ))}

      {!state.error && (thisWeek.length > 0 || notStarted.length > 0) && (
        <section className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {thisWeek.map((i) => <WeekCard key={i.id} issue={i} parts={partsOf.get(i.id) || []} job={state.jobs?.[i.id]} L={L} lang={lang}
            ey={i.edition === 'ey' && state.answers?.quarter === Number(i.quarter) ? eyProgress(state.answers.map, i.week) : null} />)}
          {notStarted.map((ed) => (
            <div key={ed.id} className="card flex flex-col gap-3 border-dashed p-4">
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-lg" style={{ background: TONES[ed.tone].pale, color: TONES[ed.tone].ink }}><Newspaper size={18} /></span>
                <div className="min-w-0 flex-1"><b className="block text-slate-800">{L(ed.name.en, ed.name.vi)}</b><span className="text-xs text-slate-500">{longDay(friday, lang)} · {L('not started yet', 'chưa bắt đầu')}</span></div>
              </div>
              <p className="text-sm text-slate-600">{HIDDEN_PARTS.includes('class') ? L('It starts with an opening, one section and the closing, as in the Google Doc. Add a section for each heading.', 'Số mới gồm phần mở đầu, một mục và lời kết, như trong Google Doc. Thêm một mục cho mỗi tiêu đề.') : L('Starting it now gives every class an empty corner, so teachers can write theirs during the week. Reminders and dates come from last week and the calendar.', 'Bắt đầu ngay để mỗi lớp có một góc lớp trống, giáo viên viết trong tuần. Ghi nhớ và ngày tháng lấy từ tuần trước và lịch năm học.')}</p>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className="btn-primary" disabled={!!starting} onClick={() => startNow(ed)}><Plus size={16} />{starting === ed.id ? L('Starting…', 'Đang tạo…') : L(`Start ${enDay(friday)}`, `Bắt đầu số ${longDay(friday, 'vi')}`)}</button>
                <button type="button" className="btn-ghost text-sm" disabled={!!starting} onClick={() => setCreating(true)}>{L('Other options…', 'Tùy chọn khác…')}</button>
              </div>
            </div>
          ))}
        </section>
      )}

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-3">
          <Segmented value={filter} onChange={setFilter} options={[{ value: 'all', label: L('All', 'Tất cả') }, { value: 'post', label: 'Palm River Post' }, { value: 'ey', label: 'Early Years' }]} />
          <span className="ml-auto text-xs text-slate-400">{L(`${issues.length} issues`, `${issues.length} số`)}</span>
        </div>
        {!issues.length ? <div className="p-4"><Empty text={L('No issues yet. "New issue" starts the next one.', 'Chưa có số nào. Bấm "Số mới" để bắt đầu số tiếp theo.')} /></div> : byQuarter.map((g) => (
          <section key={g.k}>
            <h2 className="border-b border-slate-100 bg-slate-50/70 px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-500">{g.k}</h2>
            <ul>
              {g.rows.map((i) => {
                const ps = partsOf.get(i.id)
                const v = i.status === 'published' ? sumViews(state.views, i.slug) : null
                return (
                  <li key={i.id}>
                    <Link to={`/newsletter/${i.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-slate-100 px-4 py-3 hover:bg-sky-50/50 sm:flex-nowrap">
                      <span className="chip w-28 flex-none justify-center" style={{ background: TONES[EDITIONS[i.edition].tone].pale, color: TONES[EDITIONS[i.edition].tone].ink }}>{EDITIONS[i.edition].short}</span>
                      <span className="min-w-0 flex-1">
                        <b className="block text-slate-800">{issueLabel(i, lang)}</b>
                        <span className="text-xs text-slate-500">{longDay(i.issue_date, lang)}{i.settings?.subject ? ` · ${i.settings.subject}` : ''}</span>
                      </span>
                      <span className="inline-flex flex-none flex-wrap gap-1">{ps ? <StatusChips issue={i} parts={ps} L={L} /> : i.status === 'published' ? <span className="chip bg-green-100 text-green-800"><Globe size={12} className="mr-1" />{L('Published', 'Đã đăng')}</span> : null}<JobChip job={state.jobs?.[i.id]} L={L} /></span>
                      <span className="w-28 flex-none text-right text-xs text-slate-500">{v ? <span className="inline-flex items-center gap-1" title={L('Page openings counted by the website', 'Số lượt mở trang')}><Eye size={13} />{v.total}</span> : ''}</span>
                      <ChevronRight size={16} className="hidden flex-none text-slate-300 sm:block" />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>

      {creating && <NewIssueModal L={L} issues={state.issues} onClose={() => setCreating(false)} onCreate={start} />}
    </div>
  )
}

/** This Friday's issue: what is left to do, in order. */
function WeekCard({ issue, parts, job, L, lang, ey }) {
  const ed = EDITIONS[issue.edition]
  const st = statusOf(issue, parts)
  const c = issueChecks(issue, parts)
  const corners = cornerCount(parts)
  const steps = [
    ey && { done: ey.every((x) => x.done >= x.total), text: L("Teachers' answers to the Early Years questions", 'Giáo viên trả lời câu hỏi Early Years'), sub: ey.map((x) => `${x.name} ${x.done}/${x.total}`).join(' · ') },
    !HIDDEN_PARTS.includes('class') && { done: corners.total === 0 || corners.done === corners.total, text: L(`Class corners: ${corners.done} of ${corners.total}`, `Góc lớp: ${corners.done}/${corners.total}`), sub: corners.missing.length ? corners.missing.join(', ') : '' },
    { done: issue.status !== 'draft', text: L('English done', 'Xong tiếng Anh'), sub: c.noOpening ? L('no opening yet', 'chưa có mở đầu') : '' },
    { done: issue.status !== 'draft' && !c.needVi.length, text: L(c.needVi.length ? `Vietnamese: ${c.needVi.length} part${c.needVi.length > 1 ? 's' : ''} left` : 'Vietnamese', c.needVi.length ? `Tiếng Việt: còn ${c.needVi.length} phần` : 'Tiếng Việt') },
    job && job.status !== 'cancelled'
      ? { done: ['ready', 'sending', 'sent'].includes(job.status),
        text: job.status === 'waiting' ? L('Scheduled: waiting for Seth or Bowen to approve', 'Đã hẹn giờ: chờ thầy Seth hoặc thầy Bowen duyệt')
          : job.status === 'sent' ? L(`Emailed to families ${fmtWhen(job.sent_at, L)}`, `Đã gửi cho gia đình ${fmtWhen(job.sent_at, L)}`)
            : job.status === 'failed' ? L('The scheduled email was not sent', 'Email đã hẹn chưa gửi được')
              : L(`Approved: goes ${fmtWhen(job.send_at, L)}`, `Đã duyệt: gửi ${fmtWhen(job.send_at, L)}`),
        sub: st === 'changed' ? L('changed since', 'đã sửa sau đó') : '' }
      : { done: issue.status === 'published', text: L('Published or scheduled', 'Đã đăng hoặc hẹn giờ'), sub: st === 'changed' ? L('changed since', 'đã sửa sau đó') : '' },
    !job && { done: !!issue.email?.saved_at, text: L('Email draft saved: send at 16:30', 'Đã lưu thư nháp: gửi lúc 16:30') },
  ].filter(Boolean)
  return (
    <Link to={`/newsletter/${issue.id}`} className="card block p-4 hover:border-pra-sky">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-lg text-white" style={{ background: TONES[ed.tone].main }}><Newspaper size={18} /></span>
        <div className="min-w-0 flex-1 basis-48"><b className="block text-slate-800">{L(ed.name.en, ed.name.vi)}</b><span className="text-xs text-slate-500">{issueLabel(issue, lang)} · {enDay(issue.issue_date)}</span></div>
        <StatusChips issue={issue} parts={parts} L={L} /><JobChip job={job} L={L} />
      </div>
      <ol className="space-y-1">
        {steps.map((s, k) => (
          <li key={k} className="flex items-start gap-2 text-sm">
            {s.done ? <Check size={16} className="mt-0.5 flex-none text-green-600" /> : <CircleDot size={16} className="mt-0.5 flex-none text-slate-300" />}
            <span className={s.done ? 'text-slate-500' : 'text-slate-800'}>{s.text}{s.sub && <span className="text-xs text-slate-400"> · {s.sub}</span>}</span>
          </li>
        ))}
      </ol>
    </Link>
  )
}

function NewIssueModal({ issues, onClose, onCreate, L }) {
  const { calendar } = useData()
  const [edition, setEdition] = useState('post')
  const [date, setDate] = useState(() => nextFreeFriday(issues, 'post', undefined, calendar))
  const [from, setFrom] = useState('last')
  const [busy, setBusy] = useState(false)
  const taken = issues.some((i) => i.edition === edition && String(i.issue_date).slice(0, 10) === date)
  const friday = new Date(`${date}T00:00:00`).getDay() === 5
  return (
    <Modal open onClose={busy ? () => {} : onClose} title={L('New issue', 'Số mới')}
      footer={<><button className="btn-secondary" onClick={onClose} disabled={busy}>{L('Cancel', 'Hủy')}</button><button className="btn-primary" disabled={busy || taken || !date} onClick={async () => { setBusy(true); await onCreate({ edition, date, from }); setBusy(false) }}><Plus size={16} />{busy ? '…' : L('Start the issue', 'Bắt đầu')}</button></>}>
      <div className="space-y-4 text-sm">
        <div className="grid gap-2">
          {Object.values(EDITIONS).map((ed) => (
            <label key={ed.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${edition === ed.id ? 'border-pra-blue bg-sky-50' : 'border-slate-200'}`}>
              <input type="radio" name="ed" className="mt-1" checked={edition === ed.id} onChange={() => { setEdition(ed.id); setDate(nextFreeFriday(issues, ed.id, undefined, calendar)) }} />
              <span><b className="block text-slate-800">{L(ed.name.en, ed.name.vi)}</b><span className="text-xs text-slate-500">{L(ed.readers.en, ed.readers.vi)} · {ed.groups[0]}</span></span>
            </label>
          ))}
        </div>
        <label className="block space-y-1"><span className="label"><CalendarDays size={12} className="mr-1 inline" />{L('Friday it goes out', 'Thứ Sáu gửi đi')}</span>
          <input type="date" className="input sm:w-56" value={date} onChange={(e) => setDate(e.target.value)} />
          {taken && <span className="block text-xs font-semibold text-red-600">{L('There is already an issue of this newsletter for that day.', 'Đã có số của bản tin này cho ngày đó.')}</span>}
          {!taken && date && !friday && <span className="block text-xs text-amber-700">{L('That is not a Friday. It still works, for a special issue.', 'Ngày này không phải thứ Sáu. Vẫn được, nếu là số đặc biệt.')}</span>}
        </label>
        <div className="grid gap-2">
          <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${from === 'last' ? 'border-pra-blue bg-sky-50' : 'border-slate-200'}`}>
            <input type="radio" name="from" className="mt-1" checked={from === 'last'} onChange={() => setFrom('last')} />
            <span><b className="block text-slate-800">{L('Start from last week\'s issue', 'Bắt đầu từ số tuần trước')}</b><span className="text-xs text-slate-500">{L('The "every week" reminders carry over, and a class left out last week is left out again. Every class gets an empty corner for its teacher. Dates come from the academic calendar.', 'Giữ lại các ghi nhớ "hằng tuần"; lớp nào tuần trước không có góc lớp thì tuần này cũng vậy. Mỗi lớp có một góc lớp trống để giáo viên viết. Ngày tháng lấy từ lịch năm học.')}</span></span>
          </label>
          <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${from === 'empty' ? 'border-pra-blue bg-sky-50' : 'border-slate-200'}`}>
            <input type="radio" name="from" className="mt-1" checked={from === 'empty'} onChange={() => setFrom('empty')} />
            <span><b className="block text-slate-800">{L('Start fresh', 'Bắt đầu mới')}</b><span className="text-xs text-slate-500">{L('Class corners and calendar dates, nothing else.', 'Chỉ có góc lớp và ngày từ lịch.')}</span></span>
          </label>
        </div>
      </div>
    </Modal>
  )
}

/**
 * A teacher's view: while class corners are hidden, the Early Years questions for
 * Nursery and Kindergarten teachers; otherwise the coming issues with a class corner of theirs.
 */
function TeacherList() {
  const { myYearGroups } = useAuth()
  const ey = !myYearGroups || myYearGroups.some((g) => ['Nursery', 'Kindergarten'].includes(g))
  if (HIDDEN_PARTS.includes('class') && ey) return <EyQuestions />
  return <CornerList />
}

function CornerList() {
  const { L, lang } = useL()
  const { me } = useAuth()
  const [state, setState] = useState(null)
  useEffect(() => {
    let on = true
    ;(async () => {
      try {
        const today = todayHoiAn()
        const issues = (await listIssues()).filter((i) => i.issue_date >= today || i.status !== 'published').sort((a, b) => a.issue_date.localeCompare(b.issue_date))
        const parts = await listParts(issues.map((i) => i.id))
        if (on) setState({ issues, parts, error: '' })
      } catch (e) { if (on) setState({ issues: [], parts: [], error: e.message || String(e) }) }
    })()
    return () => { on = false }
  }, [])
  if (!state) return <Spinner />
  if (HIDDEN_PARTS.includes('class')) return <div className="space-y-5"><PageHeader title={L('Newsletter', 'Bản tin')} /><Empty text={L('The office writes the newsletter for now. Nothing to do here.', 'Hiện văn phòng viết bản tin. Bạn không cần làm gì ở đây.')}><Link to="/newsletter/questions" className="mt-2 block font-semibold text-pra-blue hover:underline">{L('See the Early Years weekly questions', 'Xem câu hỏi hằng tuần Early Years')}</Link></Empty></div>
  const rows = state.issues.map((i) => ({ i, mine: sortParts(state.parts.filter((p) => p.newsletter_id === i.id && ownsCorner(p, me) && !p.data?.skip)) })).filter((r) => r.mine.length)
  return (
    <div className="space-y-5">
      <PageHeader title={L('Newsletter', 'Bản tin')} subtitle={L('Your class corner for the coming newsletters: a few sentences about the week, a photo or two, the words of the week and one question for families. Please write it by Wednesday.', 'Góc lớp của bạn trong các số sắp tới: vài câu về tuần học, một hai tấm ảnh, từ vựng trong tuần và một câu hỏi cho gia đình. Vui lòng viết trước thứ Tư.')} />
      {state.error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</div>}
      {!rows.length ? <Empty text={L('No newsletter has a class corner for your classes at the moment.', 'Hiện chưa có số nào có góc lớp của bạn.')} /> : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {rows.map(({ i, mine }) => {
            const ed = EDITIONS[i.edition]
            return (
              <Link key={i.id} to={`/newsletter/${i.id}`} className="card block p-4 hover:border-pra-sky">
                <div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-lg text-white" style={{ background: TONES[ed.tone].main }}><Users size={18} /></span>
                  <div><b className="block text-slate-800">{L(ed.name.en, ed.name.vi)}</b><span className="text-xs text-slate-500">{issueLabel(i, lang)} · {longDay(i.issue_date, lang)}</span></div></div>
                <ul className="mt-3 space-y-1.5">
                  {mine.map((p) => {
                    const written = plain(p.data?.en?.body).length > 20
                    return (
                      <li key={p.id} className="flex items-center gap-2 text-sm">
                        {written ? <Check size={16} className="text-green-600" /> : <PencilLine size={16} className="text-amber-600" />}
                        <b>{p.data?.class}</b>
                        <span className="text-xs text-slate-500">{written ? `${(p.data?.photos || []).length} ${L('photos', 'ảnh')} · ${Object.keys(p.data?.words || {}).length} ${L('words', 'từ')}` : L('not written yet', 'chưa viết')}</span>
                      </li>
                    )
                  })}
                </ul>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
