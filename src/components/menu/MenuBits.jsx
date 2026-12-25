// The parts of the Weekly menu page around the grid: the kitchen's file with Ask Claude to read it,
// what Claude left to confirm, where the email stands, and the Preview, test and schedule windows.

import { useRef, useState } from 'react'
import { AlertTriangle, CalendarClock, Check, CircleCheck, CircleX, Eye, FileText, Hourglass, LoaderCircle, Mail, MailCheck, Paperclip, RotateCcw, Sparkles, Undo2, Users } from 'lucide-react'
import { Modal } from '../ui'
import { fmtWhen, fromInput, toLocalInput } from '../newsletter/ScheduleBits'
import { addDays } from '../../lib/newsletter/dates'
import { DAY_NAMES, MEAL_NAMES } from '../../lib/menu/week'
import { claudeStale, claudeState, fileUrl, MENU_ACCEPT, toConfirm } from '../../lib/menu/data'
import { gmailLink, mayHaveGone, MAY_HAVE_GONE, openMail, retryMail, unscheduleMenu } from '../../lib/mail'

const who = (email) => { const n = String(email || '').split('@')[0].split('.')[0]; return n ? n[0].toUpperCase() + n.slice(1) : '' }
const box = 'rounded-2xl border px-4 py-3 text-sm'

/** The kitchen's menu: attach it (a click, or drop it here), open it, ask Claude to read it. */
export function KitchenFile({ menu, busy, locked, onFile, onAsk, L, toast }) {
  const input = useRef(null)
  const [over, setOver] = useState(false)
  const file = menu?.file
  const pick = (list) => { const f = [...(list || [])][0]; if (f) onFile(f) }
  const open = async () => {
    const tab = window.open('', '_blank')
    try { const url = await fileUrl(file); if (tab) tab.location.href = url; else window.open(url, '_blank') } catch (e) { tab?.close(); toast.error(e.message) }
  }
  return (
    <section onDragOver={(e) => { if (!locked) { e.preventDefault(); setOver(true) } }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); if (!locked) pick(e.dataTransfer.files) }}
      className={`flex flex-wrap items-center gap-x-3 gap-y-2 ${box} ${over ? 'border-pra-blue bg-sky-50' : file ? 'border-slate-200 bg-white' : 'border-dashed border-slate-300 bg-white'}`}>
      <FileText size={20} className="flex-none text-slate-400" />
      <div className="min-w-0 flex-1 basis-56">
        <b className="block text-slate-800">{L('The kitchen\'s menu', 'Thực đơn của nhà bếp')}</b>
        {file ? <button type="button" className="max-w-full truncate text-left text-pra-blue underline-offset-2 hover:underline" onClick={open}>{file.name}</button>
          : <span className="text-slate-500">{L('Attach the PDF or a picture of it, or drop it here. Claude can then fill in the week.', 'Đính kèm file PDF hoặc ảnh chụp, hoặc kéo thả vào đây. Sau đó Claude có thể điền cả tuần.')}</span>}
      </div>
      {!locked && (
        <div className="flex flex-wrap gap-2">
          <input ref={input} type="file" accept={MENU_ACCEPT} className="hidden" aria-label={L('The kitchen\'s menu', 'Thực đơn của nhà bếp')} onChange={(e) => { pick(e.target.files); e.target.value = '' }} />
          <button type="button" className="btn-secondary" disabled={!!busy} onClick={() => input.current.click()}>{busy === 'file' ? <LoaderCircle size={16} className="animate-spin" /> : <Paperclip size={16} />}{file ? L('Replace', 'Thay file') : L('Attach the menu', 'Đính kèm thực đơn')}</button>
          {file && <button type="button" className={claudeState(menu) === 'done' ? 'btn-secondary' : 'btn-primary'} disabled={!!busy} onClick={onAsk}>{busy === 'ask' ? <LoaderCircle size={16} className="animate-spin" /> : <Sparkles size={16} />}{claudeState(menu) === 'done' ? L('Read it again', 'Đọc lại') : L('Ask Claude to read it', 'Nhờ Claude đọc')}</button>}
        </div>
      )}
    </section>
  )
}

/** Where Claude is with the menu, and what to confirm with the kitchen once it has read it. */
export function ClaudePanel({ menu, started, locked, onCancel, onAsk, onSettle, L }) {
  const st = claudeState(menu)
  const c = menu?.claude || {}
  if (!st || st === 'cancelled') return null
  if (st === 'requested') {
    const failed = started && !started.ok
    return (
      <section className={`flex flex-wrap items-center gap-x-3 gap-y-2 ${box} ${failed ? 'border-amber-200 bg-amber-50 text-amber-950' : 'border-indigo-200 bg-indigo-50/70 text-indigo-950'}`} aria-live="polite">
        {failed ? <AlertTriangle size={17} className="flex-none" /> : <Hourglass size={17} className="flex-none text-indigo-600" />}
        <div className="min-w-0 flex-1"><b>{failed ? L('Claude could not be started', 'Chưa gọi được Claude') : L('Waiting for Claude', 'Đang chờ Claude')}</b> <span className="opacity-80">· {L('asked by', 'người nhờ')} {who(c.asked_by) || '?'}, {fmtWhen(c.asked_on, L)}</span>
          <div className="text-xs opacity-80">{failed
            ? L('Cancel and ask again, or cancel and type the menu in. If it keeps happening, tell Bowen.', 'Bấm Hủy rồi nhờ lại, hoặc Hủy rồi tự nhập thực đơn. Nếu vẫn không được, hãy báo thầy Bowen.')
            : L('It usually starts within a few minutes and takes about five. Nothing yet after fifteen? Cancel, then ask again or type the menu in.', 'Thường bắt đầu sau vài phút và mất khoảng năm phút. Nếu sau mười lăm phút chưa có gì, hãy bấm Hủy rồi nhờ lại hoặc tự nhập.')}</div></div>
        <button type="button" className="btn-secondary !py-1 text-xs" onClick={onCancel}>{L('Cancel', 'Hủy')}</button>
      </section>
    )
  }
  if (st === 'working' && !claudeStale(menu)) {
    return (
      <section className={`flex items-start gap-3 ${box} border-indigo-200 bg-indigo-50/70 text-indigo-950`} aria-live="polite">
        <Sparkles size={17} className="mt-0.5 flex-none animate-pulse text-indigo-600" />
        <div><b>{L('Claude is reading the menu', 'Claude đang đọc thực đơn')}</b> <span className="opacity-80">· {L('since', 'từ')} {fmtWhen(c.started_on, L)}</span>
          <div className="text-xs opacity-80">{L('The boxes fill in by themselves when it has finished. They cannot be changed until then.', 'Các ô sẽ tự được điền khi Claude xong. Trong lúc này chưa sửa được.')}</div></div>
      </section>
    )
  }
  if (st === 'failed' || st === 'working') {
    if (locked) return null // scheduled or sent: someone typed the menu in
    return (
      <section className={`flex flex-wrap items-start gap-3 ${box} border-red-200 bg-red-50 text-red-800`} aria-live="polite">
        <AlertTriangle size={17} className="mt-0.5 flex-none" />
        <div className="min-w-0 flex-1"><b>{L('Claude could not read this menu', 'Claude chưa đọc được thực đơn này')}</b>
          <div className="text-xs">{st === 'failed' ? c.error : L('It seems to have stopped.', 'Có vẻ Claude đã dừng giữa chừng.')} {L('The boxes are as they were. Ask again, or type the menu in.', 'Các ô vẫn như trước. Bạn có thể nhờ lại hoặc tự nhập.')}</div></div>
        <button type="button" className="btn-secondary !py-1 text-xs" onClick={onAsk}><Sparkles size={13} />{L('Ask again', 'Nhờ lại')}</button>
      </section>
    )
  }
  const lines = toConfirm(menu)
  const open = lines.filter((x) => !x.settled).length
  const fixes = c.fixes || []
  return (
    <section className={`space-y-2 ${box} ${open ? 'border-amber-200 bg-amber-50/80 text-amber-950' : 'border-green-200 bg-green-50/60 text-green-950'}`}>
      <div className="flex items-start gap-2 font-semibold">{open ? <AlertTriangle size={17} className="mt-0.5 flex-none" /> : <CircleCheck size={17} className="mt-0.5 flex-none" />}
        <span>{open ? L(`To confirm with the kitchen: ${open}`, `Cần hỏi lại nhà bếp: ${open}`) : lines.length ? L('Everything on Claude\'s list is settled', 'Đã xong mọi điều Claude ghi lại') : L('Claude has read the menu: the English and the Vietnamese match', 'Claude đã đọc thực đơn: tiếng Anh và tiếng Việt khớp nhau')}
          <span className="font-normal opacity-80"> · {fmtWhen(c.done_on, L)}</span></span></div>
      {lines.length > 0 && (
        <ul className="space-y-1">
          {lines.map((x) => (
            <li key={x.index}>
              <label className={`flex items-start gap-2.5 ${locked ? '' : 'cursor-pointer'}`}>
                <input type="checkbox" className="mt-1" checked={!!x.settled} disabled={locked} onChange={(e) => onSettle(x.index, e.target.checked)} />
                <span className={x.settled ? 'opacity-60 line-through' : ''}><b>{L(DAY_NAMES.en[x.day], DAY_NAMES.vi[x.day])}{x.meal ? `, ${L(MEAL_NAMES[x.meal].en.toLowerCase(), MEAL_NAMES[x.meal].vi.toLowerCase())}` : ''}:</b> {L(x.en, x.vi)}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
      {open > 0 && <p className="text-xs opacity-80">{L('Correct the box, then tick the line. Claude never chooses which language is right.', 'Hãy sửa ô đó rồi đánh dấu dòng này. Claude không tự chọn bản nào đúng.')}</p>}
      {fixes.length > 0 && (
        <details className="text-xs">
          <summary className="cursor-pointer font-semibold">{L(`Small fixes Claude made: ${fixes.length}`, `Lỗi nhỏ Claude đã sửa: ${fixes.length}`)}</summary>
          <ul className="mt-1 space-y-0.5">{fixes.map((f, i) => <li key={i}>{L(DAY_NAMES.en[f.day], DAY_NAMES.vi[f.day])}: <del className="opacity-70">{f.was}</del> → {f.now}</li>)}</ul>
        </details>
      )}
    </section>
  )
}

/** Where the week's email stands, with what can be done about it. */
export function JobCard({ job, me, onJob, onAgain, L, toast }) {
  const [busy, setBusy] = useState(false)
  if (!job) return null
  const act = async (fn, ok) => { setBusy(true); try { onJob(await fn()); toast(ok) } catch (e) { toast.error(e.message) } finally { setBusy(false) } }
  const failed = ['failed', 'skipped'].includes(job.status)
  const sent = job.status === 'sent'
  const Icon = sent ? CircleCheck : failed ? CircleX : CalendarClock
  const notTwice = () => !mayHaveGone(job) || confirm(L(MAY_HAVE_GONE.en, MAY_HAVE_GONE.vi))
  return (
    <section className={`space-y-2 ${box} ${sent ? 'border-green-200 bg-green-50/60' : failed ? 'border-red-200 bg-red-50/70' : 'border-sky-200 bg-sky-50/70'}`}>
      <div className="flex items-center gap-2 font-semibold text-slate-800"><Icon size={17} className="flex-none" />
        {sent ? L(`Sent to families ${fmtWhen(job.sent_at, L)}`, `Đã gửi cho gia đình lúc ${fmtWhen(job.sent_at, L)}`) : failed ? L('The menu was not sent', 'Thực đơn chưa gửi được') : job.status === 'sending' ? L('Being sent now', 'Đang gửi') : L(`Goes to families ${fmtWhen(job.send_at, L)}`, `Gửi cho gia đình lúc ${fmtWhen(job.send_at, L)}`)}</div>
      <p className="text-slate-600">{job.requested_by && L(`Scheduled by ${who(job.requested_by)}. `, `${who(job.requested_by)} hẹn giờ. `)}{failed ? job.error : sent ? L('A correction now goes from Gmail.', 'Nếu cần đính chính, hãy gửi từ Gmail.') : L('To change the menu, cancel the schedule first.', 'Muốn sửa thực đơn, hãy hủy lịch gửi trước.')}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary" onClick={() => openMail(job.id).catch((e) => toast.error(e.message))}><Eye size={16} />{L('See the email', 'Xem email')}</button>
        {sent && job.message_id && <a className="btn-ghost" href={gmailLink(job.message_id)} target="_blank" rel="noreferrer"><Mail size={16} />{L('Open in admin@ Sent', 'Mở trong Thư đã gửi')}</a>}
        {failed && <button type="button" className="btn-secondary" disabled={busy} onClick={() => { if (notTwice()) act(() => retryMail(job.id), L('It goes within five minutes.', 'Email sẽ đi trong vòng năm phút.')) }}><RotateCcw size={16} />{L('Send it again', 'Gửi lại')}</button>}
        {failed && <button type="button" className="btn-secondary" disabled={busy} onClick={() => { if (notTwice()) onAgain() }}><CalendarClock size={16} />{L('Schedule again', 'Hẹn giờ lại')}</button>}
        {job.status === 'ready' && <button type="button" className="btn-ghost text-red-700" disabled={busy} onClick={() => { if (confirm(L('Cancel this schedule? Nothing is sent, and the menu can be changed again.', 'Hủy lịch gửi này? Sẽ không gửi gì và có thể sửa lại thực đơn.'))) act(() => unscheduleMenu(job.id, me), L('The schedule is cancelled.', 'Đã hủy lịch gửi.')) }}><Undo2 size={16} />{L('Cancel the schedule', 'Hủy lịch gửi')}</button>}
      </div>
    </section>
  )
}

/** The email as families get it. Nothing in it can run or load the page around it. */
export function PreviewModal({ mail, onClose, L }) {
  return (
    <Modal open wide onClose={onClose} title={L('How families see it', 'Gia đình sẽ thấy như sau')} subtitle={mail.subject}>
      <iframe title={L('The menu email', 'Email thực đơn')} sandbox="" srcDoc={mail.html} className="h-[70vh] w-full rounded-lg border border-slate-200 bg-white" />
    </Modal>
  )
}

export function TestModal({ me, onSend, onClose, L }) {
  const [to, setTo] = useState(me?.email || '')
  const [busy, setBusy] = useState(false)
  const go = async () => { setBusy(true); try { await onSend(to.trim()) } finally { setBusy(false) } }
  return (
    <Modal open onClose={onClose} title={L('Send a test', 'Gửi thử')}
      footer={<><button type="button" className="btn-secondary" onClick={onClose}>{L('Close', 'Đóng')}</button><button type="button" className="btn-primary" disabled={busy || !to.trim()} onClick={go}>{busy ? <LoaderCircle size={16} className="animate-spin" /> : <MailCheck size={16} />}{L('Send the test', 'Gửi thử')}</button></>}>
      <label className="block space-y-1"><span className="label">{L('Staff addresses, up to six', 'Địa chỉ nhân viên, tối đa sáu')}</span>
        <input className="input" value={to} onChange={(e) => setTo(e.target.value)} placeholder="yvonne@pra.edu.vn, hien.c@pra.edu.vn" /></label>
      <p className="mt-2 text-sm text-slate-500">{L('It arrives within five minutes, with "[Test]" in the subject and a yellow box on top. Families get nothing.', 'Email đến trong vòng năm phút, tiêu đề có "[Test]" và khung vàng ở đầu. Gia đình không nhận được gì.')}</p>
    </Modal>
  )
}

/** The Friday before the week at 16:30, or the next half hour when that has passed. */
function usualTime(monday) {
  const friday = fromInput(`${addDays(monday, -3)}T16:30`)
  if (friday.getTime() > Date.now() + 5 * 60000) return toLocalInput(friday)
  return toLocalInput(new Date(Math.ceil((Date.now() + 5 * 60000) / 1800000) * 1800000))
}

/** The day and time, who gets it, and what is still open. A day or box left empty stops it. */
export function ScheduleModal({ menu, checks, onSchedule, onClose, L }) {
  const [when, setWhen] = useState(() => usualTime(menu.monday))
  const [busy, setBusy] = useState(false)
  const [now] = useState(() => Date.now())
  const stops = checks.filter((c) => c.level === 'stop')
  const open = toConfirm(menu).filter((c) => !c.settled)
  const place = (c) => `${L(DAY_NAMES.en[c.day], DAY_NAMES.vi[c.day])}${c.meal ? `, ${L(MEAL_NAMES[c.meal].en.toLowerCase(), MEAL_NAMES[c.meal].vi.toLowerCase())}` : ''}`
  const at = when ? fromInput(when) : null
  const over = at && at.getTime() >= fromInput(`${addDays(menu.monday, 5)}T00:00`).getTime()
  const go = async () => { setBusy(true); try { await onSchedule(at.toISOString()) } finally { setBusy(false) } }
  return (
    <Modal open onClose={onClose} title={L('Schedule the menu', 'Hẹn giờ gửi thực đơn')}
      footer={<><button type="button" className="btn-secondary" onClick={onClose}>{L('Close', 'Đóng')}</button><button type="button" className="btn-primary" disabled={busy || !at || over || stops.length > 0} onClick={go}>{busy ? <LoaderCircle size={16} className="animate-spin" /> : <CalendarClock size={16} />}{L('Schedule', 'Hẹn giờ')}</button></>}>
      <div className="space-y-3 text-sm text-slate-700">
        {stops.length > 0 && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-red-800"><b>{L('Finish these first', 'Cần hoàn thành trước')}</b>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">{stops.map((c, i) => <li key={i}>{place(c)}: {L(c.en, c.vi)}</li>)}</ul></div>
        )}
        {open.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900"><b>{L('Not settled with the kitchen yet', 'Chưa hỏi lại nhà bếp')}</b>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">{open.map((c) => <li key={c.index}>{place(c)}: {L(c.en, c.vi)}</li>)}</ul></div>
        )}
        <div className="flex flex-wrap items-end gap-3">
          <label className="block"><span className="label">{L('When it goes to families', 'Thời gian gửi cho gia đình')}</span>
            <input type="datetime-local" className="input w-auto" value={when} onChange={(e) => setWhen(e.target.value)} /></label>
          <button type="button" className="btn-ghost text-xs" onClick={() => setWhen(toLocalInput(new Date()))}>{L('Send now', 'Gửi ngay')}</button>
        </div>
        {over ? <p className="text-red-700">{L('That time is after the week of this menu.', 'Thời gian này đã qua tuần của thực đơn.')}</p>
          : at && at.getTime() < now + 60000 && <p className="text-amber-800">{L('It goes within five minutes.', 'Email sẽ đi trong vòng năm phút.')}</p>}
        <p className="flex gap-2"><Users size={16} className="mt-0.5 flex-none text-slate-400" />{L('From admin@ to the families with meals at PRA (parents_menu@) and all staff, in Bcc.', 'Từ admin@ đến các gia đình có con ăn tại PRA (parents_menu@) và toàn thể nhân viên, trong Bcc.')}</p>
        <p className="flex gap-2"><Check size={16} className="mt-0.5 flex-none text-slate-400" />{L('It goes as the menu is now. To change it afterwards, cancel the schedule first.', 'Email gửi đúng thực đơn hiện tại. Muốn sửa sau đó, hãy hủy lịch gửi trước.')}</p>
      </div>
    </Modal>
  )
}
