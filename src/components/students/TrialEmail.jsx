import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { AlertTriangle, LoaderCircle, Mail, Paperclip, Send, FlaskConical, CheckCircle2, ExternalLink, CalendarClock } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { useToast } from '../../lib/toast'
import { useData } from '../../lib/DataContext'
import { normalizeSchedule } from '../../lib/schedule'
import { noClassDays } from '../../lib/studentDates'
import { listTemplates } from '../../lib/mail'
import { trialTemplate, flagDaysOf, trialMailFamilies, draftTrialMail, mailFrom, gapsIn, sendTrialMail, trialMailNews, andList, trialDayText, withTimetable } from '../../lib/trialMail'
import { callName } from '../../lib/supplyCheck'
import { whoName } from '../../lib/todos'
import { fmtDay } from '../../lib/leads'
import { Modal, Segmented } from '../ui'
import EmailSlip from '../EmailSlip'

// The trial-day email (lib/trialMail.js): the window that writes it for one family, the
// office's list of trial families on Home, and the chip that says where it stands.

const L2 = (lang) => (en, vi) => (lang === 'vi' && vi ? vi : en)

/** Where the trial email stands for one child (trialMailState), as a small chip; nothing when there is nothing to say. */
export function TrialMailChip({ m, className = '' }) {
  const { lang } = useT()
  const L = L2(lang)
  if (!m) return null
  const [text, tone] = m.sent ? [L('email sent', 'đã gửi email'), 'bg-green-50 text-green-800']
    : m.moved ? [L('dates moved: email again', 'đổi ngày: gửi lại email'), 'bg-amber-100 text-amber-800']
      : m.soon ? [L('email to send', 'cần gửi email'), 'bg-amber-100 text-amber-800']
        : [L('email not sent yet', 'chưa gửi email'), 'bg-slate-100 text-slate-600']
  return <span className={`chip whitespace-nowrap !text-[11px] ${tone} ${className}`} title={L('Trial day email', 'Email học thử')}><Mail size={11} className="mr-0.5 inline" />{text}</span>
}

/**
 * The email for one trial family (`group` from trialFamilies), filled in from the wording.
 * The office changes anything, then sends a test to itself or sends it to the family.
 * `ctx` = { students, enrollments, teachers }. `onSent()` after a real send. The timetable for the
 * trial days comes from the Schedule page and the closed days from the academic calendar.
 */
export function TrialEmailModal({ group, ctx, me, onClose, onSent }) {
  const { t, lang } = useT()
  const L = L2(lang)
  const toast = useToast()
  const data = useData()
  const schedule = useMemo(() => normalizeSchedule(data.schedule), [data.schedule])
  const closed = useMemo(() => noClassDays(data.calendar), [data.calendar])
  const [mail, setMail] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [view, setView] = useState('edit')
  const [unread, setUnread] = useState('') // the office's own wording could not be read: what is shown is the built-in one, and it is not sent

  useEffect(() => {
    listTemplates().catch((e) => { setUnread(e.message || String(e)); return null }).then((tpls) => {
      const tpl = trialTemplate(tpls)
      const d = draftTrialMail(group, tpl, { ...ctx, schedule, closed })
      setMail({ ...d, attach: !!d.guidebook, guidebook: d.guidebook || tpl.guidebook })
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (v) => setMail((m) => ({ ...m, [k]: v }))
  // The timetable tick box: takes the timetable out of the text, or puts it back under the trial days.
  const tt = mail?.timetable ? withTimetable(mail.text, mail) : null
  const setTimetable = (on) => setMail((m) => ({ ...m, text: withTimetable(m.text, m, on).text }))
  const names = andList(group.kids.map((k) => callName(k.s) || k.s.full_name))
  const sentKids = group.kids.filter((k) => k.m?.sent)
  const lastRec = group.kids.map((k) => k.m?.rec).filter(Boolean).sort((a, b) => String(b.at).localeCompare(String(a.at)))[0]
  const gaps = mail ? gapsIn(`${mail.subject}\n${mail.text}`) : []
  const out = mail ? mailFrom({ to: mail.to, subject: mail.subject, text: mail.text, guidebook: mail.attach ? mail.guidebook : null }) : null

  const send = async (test) => {
    setError('')
    if (!out.subject || !out.text.trim()) return setError(L('The email is empty.', 'Email đang trống.'))
    if (!test && !out.to) return setError(L('Give the family’s email address.', 'Hãy nhập địa chỉ email của gia đình.'))
    if (!test && gaps.length) return setError(L(`Fill in or take out ${gaps.join(', ')} before sending it to the family.`, `Hãy điền hoặc xóa ${gaps.join(', ')} trước khi gửi cho gia đình.`))
    setBusy(test ? 'test' : 'send')
    try {
      const news = test ? null : await trialMailNews(group)
      if (news) {
        await onSent?.() // the page reads the children again, so the window opens right the next time
        const who = news.rec && (whoName(news.rec.by, ctx.teachers || [], lang) || news.rec.by)
        return setError(news.kind === 'sent'
          ? L(`Not sent: ${who} sent this family the email on ${fmtDay(news.rec.at, lang)}, after this window was opened. To send it again, close the window and open it once more.`, `Chưa gửi: ${who} đã gửi email cho gia đình này ngày ${fmtDay(news.rec.at, lang)}, sau khi bạn mở cửa sổ này. Nếu muốn gửi lại, hãy đóng cửa sổ và mở lại.`)
          : L('Not sent: the trial days or the note were changed after this window was opened. Close the window and open it once more, so the email has the new ones.', 'Chưa gửi: ngày học thử hoặc ghi chú đã được đổi sau khi bạn mở cửa sổ này. Hãy đóng cửa sổ và mở lại để email có thông tin mới.'))
      }
      await sendTrialMail(group, out, { test, me })
      if (test) toast(L(`Test sent to ${me?.email || 'you'}: it arrives within five minutes.`, `Đã gửi thử đến ${me?.email || 'bạn'}: email sẽ đến trong vòng năm phút.`))
      else { toast(L(`Sent to ${out.to}. It leaves admin@ within five minutes.`, `Đã gửi đến ${out.to}. Email rời admin@ trong vòng năm phút.`)); await onSent?.(); onClose() }
    } catch (e) { setError(e.message || String(e)) } finally { setBusy('') }
  }

  return (
    <Modal open wide onClose={onClose} title={L(`Trial day email: ${names}`, `Email học thử: ${names}`)}
      subtitle={[group.fam?.name, L(`first trial day ${trialDayText(group.first)}`, `ngày học thử đầu tiên ${fmtDay(group.first, lang)}`)].filter(Boolean).join(' · ')}
      footer={(<>
        <Link to="/emails?tab=trial_family" className="btn-ghost mr-auto text-xs" onClick={onClose}><ExternalLink size={14} />{L('Change the wording for every family', 'Sửa nội dung chung')}</Link>
        <button type="button" className="btn-secondary" onClick={onClose}>{t('cancel')}</button>
        <button type="button" className="btn-secondary" disabled={!mail || !!busy || !!unread} onClick={() => send(true)}>
          {busy === 'test' ? <LoaderCircle size={16} className="animate-spin" /> : <FlaskConical size={16} />}{L('Send a test to me', 'Gửi thử cho tôi')}
        </button>
        <button type="button" className="btn-primary" disabled={!mail || !!busy || !!unread} onClick={() => send(false)}>
          {busy === 'send' ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />}{sentKids.length ? L('Send again', 'Gửi lại') : L('Send to the family', 'Gửi cho gia đình')}
        </button>
      </>)}>
      {unread && <p role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-800">{t('trialMailUnread')}</p>}
      {!mail ? <div className="flex justify-center py-10"><LoaderCircle className="animate-spin text-slate-400" /></div> : (
        <div className="space-y-3 text-sm">
          {lastRec && (
            <p className={`flex items-start gap-2 rounded-lg border px-3 py-2 ${group.sent ? 'border-green-200 bg-green-50 text-green-900' : 'border-amber-200 bg-amber-50 text-amber-900'}`}>
              {group.sent ? <CheckCircle2 size={16} className="mt-0.5 flex-none" /> : <AlertTriangle size={16} className="mt-0.5 flex-none" />}
              <span>
                {L(`Sent ${fmtDay(lastRec.at, lang)} by ${whoName(lastRec.by, ctx.teachers || [], lang) || lastRec.by} to ${lastRec.to || '?'}`, `Đã gửi ngày ${fmtDay(lastRec.at, lang)}, người gửi ${whoName(lastRec.by, ctx.teachers || [], lang) || lastRec.by}, đến ${lastRec.to || '?'}`)}
                {group.sent ? L('. Sending again sends the family a second email.', '. Gửi lại nghĩa là gia đình nhận thêm một email nữa.')
                  : group.moved ? L(', for other trial days: the dates have changed since.', ', cho ngày học thử khác: ngày đã thay đổi sau đó.')
                    : L(`, for ${andList(sentKids.map((k) => callName(k.s)))} only.`, `, chỉ cho ${andList(sentKids.map((k) => callName(k.s)))}.`)}
              </span>
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-[7rem_1fr] sm:items-center">
            <span className="text-xs font-semibold text-slate-600">{L('To', 'Gửi đến')}</span>
            <div>
              <input className="input" value={mail.to} onChange={(e) => set('to')(e.target.value)} placeholder={L('the parents’ email addresses, separated by commas', 'email phụ huynh, cách nhau bằng dấu phẩy')} />
              {!mail.to.trim() && <p className="mt-1 text-xs font-semibold text-amber-700">{L('No address on the family yet: type it here, or add it to the family on Students.', 'Gia đình chưa có địa chỉ email: nhập ở đây, hoặc thêm vào gia đình trong mục Học viên.')}</p>}
              <EmailSlip value={mail.to} onFix={set('to')} t={t} className="mt-1" />
            </div>
            <span className="text-xs font-semibold text-slate-600">{L('Subject', 'Tiêu đề')}</span>
            <input className="input" value={mail.subject} onChange={(e) => set('subject')(e.target.value)} />
            <span className="text-xs font-semibold text-slate-600">{L('Attached', 'Đính kèm')}</span>
            <label className="flex items-center gap-2 text-slate-700">
              <input type="checkbox" checked={mail.attach} onChange={(e) => set('attach')(e.target.checked)} />
              <Paperclip size={14} className="text-slate-400" />
              <span className="truncate">{mail.guidebook?.name || 'Family Guidebook.pdf'}</span>
              {mail.guidebook?.url && <a href={mail.guidebook.url} target="_blank" rel="noreferrer" className="flex-none text-xs font-semibold text-pra-blue hover:underline">{L('open', 'mở')}</a>}
            </label>
            {tt && (<>
              <span className="text-xs font-semibold text-slate-600">{L('Timetable', 'Thời khóa biểu')}</span>
              <label className={`flex items-center gap-2 ${tt.fixed ? 'text-slate-400' : 'text-slate-700'}`}>
                <input type="checkbox" checked={tt.on} disabled={tt.fixed} onChange={(e) => setTimetable(e.target.checked)} />
                <CalendarClock size={14} className="text-slate-400" />
                <span>{tt.fixed ? L('Changed in the text: edit it there.', 'Đã sửa trong nội dung: hãy sửa trực tiếp ở đó.') : L('The class timetable for the trial days, from the Schedule page', 'Thời khóa biểu của lớp trong những ngày học thử, lấy từ trang Thời khóa biểu')}</span>
              </label>
            </>)}
          </div>
          {gaps.length > 0 && (
            <p className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-amber-900">
              <AlertTriangle size={16} className="mt-0.5 flex-none text-amber-600" />
              <span>{L(`Still to fill in: ${gaps.join(', ')}. Write it, or take it out.`, `Còn chỗ cần điền: ${gaps.join(', ')}. Hãy điền hoặc xóa đi.`)}</span>
            </p>
          )}
          {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 font-semibold text-red-700">{error}</p>}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Segmented value={view} onChange={setView} options={[{ value: 'edit', label: L('Write', 'Soạn') }, { value: 'preview', label: L('What the family gets', 'Gia đình sẽ nhận') }]} />
            <span className="text-xs text-slate-500">{L('Changes here are for this family only.', 'Thay đổi ở đây chỉ cho gia đình này.')}</span>
          </div>
          {view === 'edit'
            ? <textarea className="input font-[inherit] leading-relaxed" rows={18} value={mail.text} onChange={(e) => set('text')(e.target.value)} aria-label={L('The email', 'Nội dung email')} />
            : (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="border-b border-slate-100 bg-slate-50 px-3 py-2 text-xs text-slate-600"><b className="text-slate-800">{out.subject}</b><br />{L('From Palm River Academy, admin@', 'Từ Palm River Academy, admin@')} · {out.to || '—'}{out.attachments.length ? ` · ${out.attachments[0].name}` : ''}</div>
                <div className="max-h-[30rem] overflow-y-auto" dangerouslySetInnerHTML={{ __html: out.html }} />
              </div>
            )}
        </div>
      )}
    </Modal>
  )
}

/**
 * The office's trial families on Home: each family whose trial has not ended, where its
 * email stands, and a button to write it. Families who have had it are listed after the
 * rest; a trial that started with no email sent is not listed. Hidden when there are none. `onSent` reloads the page's data.
 */
export function TrialEmailList({ students, families, enrollments, teachers, me, tpl, onSent }) {
  const { lang } = useT()
  const L = L2(lang)
  const [open, setOpen] = useState(null)
  const groups = trialMailFamilies(students, families, { flagDays: flagDaysOf(tpl) })
  if (!groups.length) return null
  const ordered = [...groups.filter((g) => g.needs), ...groups.filter((g) => !g.needs)]
  return (
    <div className="mt-4 border-t border-slate-100 pt-3">
      <div className="mb-2 flex flex-wrap items-baseline gap-x-2">
        <h4 className="text-sm font-bold text-pra-navy">{L('Trial day emails', 'Email học thử')}</h4>
        <span className="text-xs text-slate-500">{L(`One to each family before the first trial day. The flag turns amber ${flagDaysOf(tpl)} days before.`, `Mỗi gia đình một email trước ngày học thử đầu tiên. Cờ chuyển màu cam ${flagDaysOf(tpl)} ngày trước.`)}</span>
      </div>
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
        {ordered.map((g) => {
          const rec = g.kids.map((k) => k.m?.rec).filter(Boolean).sort((a, b) => String(b.at).localeCompare(String(a.at)))[0]
          const m = g.sent ? { sent: true } : { sent: false, moved: g.moved, soon: g.urgent }
          return (
            <li key={g.key} className="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-semibold text-slate-800">{andList(g.kids.map((k) => callName(k.s) || k.s.full_name))}</span>
                  {g.fam?.name && <span className="text-xs text-slate-500">{g.fam.name}</span>}
                  <TrialMailChip m={m} />
                </div>
                <div className="text-xs text-slate-500">
                  {L(`First trial day ${trialDayText(g.first)}`, `Ngày học thử đầu tiên ${fmtDay(g.first, lang)}`)}
                  {g.sent && rec && L(` · sent ${fmtDay(rec.at, lang)} by ${whoName(rec.by, teachers || [], lang) || rec.by}`, ` · đã gửi ${fmtDay(rec.at, lang)}, ${whoName(rec.by, teachers || [], lang) || rec.by}`)}
                </div>
              </div>
              <button type="button" className={g.needs ? 'btn-primary flex-none text-xs' : 'btn-ghost flex-none text-xs'} onClick={() => setOpen(g)}>
                <Mail size={14} />{g.needs ? L('Write the email', 'Soạn email') : L('See or send again', 'Xem hoặc gửi lại')}
              </button>
            </li>
          )
        })}
      </ul>
      {open && createPortal(
        <TrialEmailModal group={open} ctx={{ students, enrollments, teachers }} me={me} onClose={() => setOpen(null)} onSent={onSent} />,
        document.body,
      )}
    </div>
  )
}
