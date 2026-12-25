// Claude in the newsletter editor (3 December 2026): the "Ask Claude to check" window, the
// panel that says where Claude is with the issue and what it found, its suggestions beside
// a part, and the "Vietnamese by Claude" mark. See src/lib/newsletter/claude.js.

import { useState } from 'react'
import { AlertTriangle, ArrowRight, Check, CheckCircle2, Hourglass, Sparkles, X } from 'lucide-react'
import { Modal } from '../ui'
import { claudeOf, claudeStale, SWEEP, openSuggestions, suggestionStale, nowAt, viCorrected, acceptEdits, keepEdits, viUnread, readEdits, formatUnread, formatUndoable, formatUndoEdits, formatReadEdits } from '../../lib/newsletter/claude'
import { openIdeas } from '../../lib/newsletter/photoIdeas'
import { cleanHtml, diffWords, plain } from '../../lib/newsletter/text'
import { fmtWhen } from './ScheduleBits'

const firstName = (email) => { const n = String(email || '').split('@')[0].split('.')[0]; return n ? n[0].toUpperCase() + n.slice(1) : '' }
const DIFF = '[&_del]:mr-0.5 [&_del]:bg-red-100 [&_del]:text-red-800 [&_ins]:bg-green-100 [&_ins]:text-green-900 [&_ins]:no-underline'

/**
 * The window behind "Ask Claude to check". `ey`: an Early Years issue, which can also be
 * drafted from the teachers' answers (`draftDefault`: ticked when the issue is mostly empty).
 * `photos`: { n, own } checked photos to choose from, and how many are of the issue's own week,
 * { error }, or null while they are counted; `photosDefault`: ticked when the issue has no
 * photos yet (only when its own week has some).
 */
export function AskClaudeModal({ onClose, onAsk, needVi, L, ey = false, draftDefault = false, photos = null, photosDefault = false }) {
  const [draft, setDraft] = useState(ey && draftDefault)
  const [checkEn, setCheckEn] = useState(true)
  const [format, setFormat] = useState(true)
  const [writeVi, setWriteVi] = useState(needVi > 0 || (ey && draftDefault))
  const [note, setNote] = useState('')
  const [wantPhotos, setWantPhotos] = useState(null) // null until someone touches it: then the default counts
  const canPhotos = !!photos?.n
  const suggest = canPhotos && (wantPhotos ?? (photosDefault && photos.own > 0))
  const none = !checkEn && !writeVi && !draft && !format && !suggest
  return (
    <Modal open onClose={onClose} title={L('Ask Claude to check', 'Nhờ Claude kiểm tra')}
      footer={<><button className="btn-secondary" onClick={onClose}>{L('Cancel', 'Hủy')}</button><button className="btn-primary" disabled={none} onClick={() => onAsk({ check_en: checkEn, write_vi: writeVi, draft: ey && draft, format, photos: suggest, note })}><Sparkles size={16} />{L('Ask Claude', 'Nhờ Claude')}</button></>}>
      <div className="space-y-3 text-sm text-slate-700">
        <p>{draft
          ? L('Claude reads the issue and the teachers\' answers for its week. It usually starts within a few minutes and takes about fifteen.', 'Claude đọc số này và câu trả lời của giáo viên trong tuần. Thường bắt đầu sau vài phút và mất khoảng mười lăm phút.')
          : L('Claude reads the whole issue. It usually starts within a few minutes and takes about ten.', 'Claude đọc toàn bộ số này. Thường bắt đầu sau vài phút và mất khoảng mười phút.')}</p>
        {ey && (
          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 p-3 hover:border-pra-blue">
            <input type="checkbox" className="mt-1" checked={draft} onChange={(e) => { setDraft(e.target.checked); if (e.target.checked) setWriteVi(true) }} />
            <span><b className="block text-slate-800">{L('Draft from the teachers\' answers', 'Viết nháp từ câu trả lời của giáo viên')}</b>
              {L('Claude writes the opening, a section for Nursery and one for Kindergarten, Cooking and Family Reminders from this week\'s answers, as in earlier issues. It writes only in empty boxes and new sections: nothing already written is changed.', 'Claude viết phần mở đầu, một mục cho Nursery và một mục cho Kindergarten, mục Nấu ăn và Nhắc nhở cho gia đình từ câu trả lời trong tuần, theo cách các số trước. Claude chỉ viết vào ô trống và mục mới: không sửa phần đã có.')}</span>
          </label>
        )}
        <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 p-3 hover:border-pra-blue">
          <input type="checkbox" className="mt-1" checked={checkEn} onChange={(e) => setCheckEn(e.target.checked)} />
          <span><b className="block text-slate-800">{L('Check the English', 'Kiểm tra tiếng Anh')}</b>
            {L('Spelling, grammar, unclear sentences, dates against the academic calendar, and PRA\'s wording. Its changes come as suggestions beside each part: you use each one or keep yours.', 'Chính tả, ngữ pháp, câu chưa rõ, ngày tháng so với lịch học, và cách dùng từ của PRA. Claude chỉ gợi ý bên cạnh từng phần: bạn chọn dùng gợi ý hoặc giữ bản của mình.')}</span>
        </label>
        <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 p-3 hover:border-pra-blue">
          <input type="checkbox" className="mt-1" checked={format} onChange={(e) => setFormat(e.target.checked)} />
          <span><b className="block text-slate-800">{L('Fix the formatting', 'Sửa định dạng')}</b>
            {L('Bullets, bold for what families must do, lists of dates and paragraphs. Claude changes the formatting itself, in the English and the Vietnamese; the words stay exactly as you wrote them. Each part it changes is marked, with Undo.', 'Gạch đầu dòng, in đậm điều gia đình cần làm, danh sách ngày và đoạn văn. Claude tự sửa định dạng ở cả tiếng Anh và tiếng Việt; chữ giữ nguyên như bạn viết. Mỗi phần Claude sửa sẽ được đánh dấu, có nút Hoàn tác.')}</span>
        </label>
        <label className={`flex items-start gap-2.5 rounded-lg border border-slate-200 p-3 ${canPhotos ? 'cursor-pointer hover:border-pra-blue' : 'bg-slate-50 text-slate-500'}`}>
          <input type="checkbox" className="mt-1" checked={suggest} disabled={!canPhotos} onChange={(e) => setWantPhotos(e.target.checked)} />
          <span><b className={`block ${canPhotos ? 'text-slate-800' : ''}`}>{L('Suggest photos', 'Gợi ý ảnh')}</b>
            {photos?.error ? photos.error
              : !photos ? L('Counting this week\'s photos…', 'Đang đếm ảnh trong tuần…')
                : canPhotos && !photos.own ? <span className="text-amber-800">{L(`This week's photos are not in the Photos tab yet, or not checked against the no-photo list. Add and check them first. If you tick this now, Claude can only choose from last week's ${photos.n}, and most of those have been in a newsletter.`, `Ảnh của tuần này chưa có trong mục Ảnh, hoặc chưa được đối chiếu danh sách không chụp ảnh. Hãy thêm và kiểm ảnh trước. Nếu chọn ngay bây giờ, Claude chỉ có ${photos.n} ảnh của tuần trước, và phần lớn đã có trong bản tin.`)}</span>
                : canPhotos ? L(`Claude looks at the ${photos.own} checked photo${photos.own === 1 ? '' : 's'} of this week in the Photos tab and suggests a cover, photos beside the words they show, and a set for the rest. You use them or keep yours: Claude puts nothing in.`, `Claude xem ${photos.own} ảnh đã kiểm trong tuần ở mục Ảnh, rồi gợi ý ảnh bìa, ảnh đặt cạnh đoạn chữ phù hợp, và một bộ ảnh cho phần còn lại. Bạn chọn dùng hoặc giữ như cũ: Claude không tự thêm ảnh.`)
                  : L('No checked photos for this week yet. Add them in the Photos tab and check them against the no-photo list first.', 'Tuần này chưa có ảnh nào được kiểm. Hãy thêm ảnh ở mục Ảnh và đối chiếu danh sách không chụp ảnh trước.')}</span>
        </label>
        <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 p-3 hover:border-pra-blue">
          <input type="checkbox" className="mt-1" checked={writeVi} onChange={(e) => setWriteVi(e.target.checked)} />
          <span><b className="block text-slate-800">{L('Write the Vietnamese', 'Viết tiếng Việt')}</b>
            {draft
              ? L('For everything Claude drafts, and any other part that needs it. Each part Claude writes is marked for someone to read.', 'Cho mọi phần Claude viết nháp, và các phần khác cần dịch. Mỗi phần Claude viết sẽ được đánh dấu để có người đọc lại.')
              : needVi > 0
              ? L(`For the ${needVi} part${needVi > 1 ? 's' : ''} that need${needVi > 1 ? '' : 's'} it. Vietnamese someone wrote that still fits is left alone. Each part Claude writes is marked for someone to read.`, `Cho ${needVi} phần cần dịch. Phần tiếng Việt đã có và vẫn đúng sẽ được giữ nguyên. Mỗi phần Claude viết sẽ được đánh dấu để có người đọc lại.`)
              : L('Every part has its Vietnamese now. Tick this if the English may change after Claude\'s suggestions are used.', 'Hiện mọi phần đều đã có tiếng Việt. Đánh dấu nếu tiếng Anh có thể thay đổi sau khi dùng gợi ý của Claude.')}</span>
        </label>
        <label className="block space-y-1"><span className="label">{L('Anything Claude should know', 'Điều Claude cần biết')} <span className="font-normal text-slate-400">{L('optional', 'không bắt buộc')}</span></span>
          <textarea className="input min-h-[70px]" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder={L('e.g. Only the opening and the Showcase part. Keep Seth\'s wording where you can.', 'VD: Chỉ phần mở đầu và phần Showcase. Giữ cách viết của thầy Seth khi có thể.')} /></label>
        <p className="text-xs text-slate-500">{L('You can go on working meanwhile: what Claude writes appears here by itself. Whoever asks gets an email when it has finished.', 'Trong lúc đó bạn vẫn làm việc bình thường: phần Claude viết sẽ tự hiện ra ở đây. Người nhờ sẽ nhận email khi Claude xong.')}</p>
      </div>
    </Modal>
  )
}

/** Where Claude is with this issue, and what it found. Office only. */
export function ClaudePanel({ issue, parts, L, started, onAskAgain, onCancel, onJump, onUseSubject }) {
  const c = claudeOf(issue)
  const hideKey = `pra-newsletter-claude-hidden-${issue.id}`
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem(hideKey) || '' } catch { return '' } })
  if (!c.status || c.status === 'cancelled') return null
  const asked = `${L('asked by', 'người nhờ')} ${firstName(c.asked_by) || '?'}, ${fmtWhen(c.asked_on, L)}`

  if (c.status === 'requested') {
    const when = started?.ok ? L('It usually starts within a few minutes.', 'Thường bắt đầu sau vài phút.')
      : started && !started.ok ? L(`It starts at its next check (${SWEEP.en}).`, `Claude sẽ bắt đầu ở lần kiểm tra tới (${SWEEP.vi}).`)
        : L(`It usually starts within a few minutes, or at its next check (${SWEEP.en}).`, `Thường bắt đầu sau vài phút, hoặc ở lần kiểm tra tới (${SWEEP.vi}).`)
    return (
      <section className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-sm text-indigo-950">
        <Hourglass size={17} className="flex-none text-indigo-600" />
        <div className="min-w-0 flex-1"><b>{L('Waiting for Claude', 'Đang chờ Claude')}</b> <span className="text-indigo-800/80">· {asked}</span><div className="text-xs text-indigo-800/80">{when}</div></div>
        <button type="button" className="btn-secondary !py-1 text-xs" onClick={onCancel}>{L('Cancel', 'Hủy')}</button>
      </section>
    )
  }
  if (claudeStale(issue)) {
    return (
      <section className="flex flex-wrap items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
        <AlertTriangle size={17} className="mt-0.5 flex-none" />
        <div className="min-w-0 flex-1"><b>{L('Claude has not finished this issue', 'Claude chưa kiểm tra xong số này')}</b> <span className="opacity-80">· {L('since', 'từ')} {fmtWhen(c.started_on, L)}</span>
          <div className="text-xs">{L('It seems to have stopped. What it wrote so far is kept.', 'Có vẻ Claude đã dừng giữa chừng. Phần đã viết vẫn được giữ.')}</div></div>
        <button type="button" className="btn-secondary !py-1 text-xs" onClick={onAskAgain}><Sparkles size={13} />{L('Ask again', 'Nhờ lại')}</button>
      </section>
    )
  }
  if (c.status === 'working') {
    return (
      <section className="flex items-start gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-sm text-indigo-950">
        <Sparkles size={17} className="mt-0.5 flex-none animate-pulse text-indigo-600" />
        <div className="min-w-0 flex-1"><b>{L('Claude is checking this issue', 'Claude đang kiểm tra số này')}</b> <span className="text-indigo-800/80">· {L('since', 'từ')} {fmtWhen(c.started_on, L)}</span>
          <div className="text-xs text-indigo-800/80">{c.format
            ? L('Its changes appear here by themselves. You can go on working; leave the text boxes and the Vietnamese for now (a text you change meanwhile keeps your formatting).', 'Các thay đổi của Claude sẽ tự hiện ra ở đây. Bạn vẫn có thể làm việc; tạm thời đừng sửa các ô nội dung và tiếng Việt (ô bạn sửa trong lúc này sẽ giữ định dạng của bạn).')
            : L('Its Vietnamese and suggestions appear here by themselves. You can go on working; leave the Vietnamese boxes for now.', 'Phần tiếng Việt và gợi ý sẽ tự hiện ra ở đây. Bạn vẫn có thể làm việc; tạm thời đừng sửa các ô tiếng Việt.')}</div></div>
      </section>
    )
  }
  if (c.status === 'failed') {
    return (
      <section className="flex flex-wrap items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
        <AlertTriangle size={17} className="mt-0.5 flex-none" />
        <div className="min-w-0 flex-1"><b>{L('Claude could not finish this issue', 'Claude chưa kiểm tra xong số này')}</b> <span className="opacity-80">· {fmtWhen(c.done_on, L)}</span>
          <div className="text-xs">{c.error || ''} {L('What it wrote before it stopped is kept.', 'Phần đã viết trước khi dừng vẫn được giữ.')}</div></div>
        <button type="button" className="btn-secondary !py-1 text-xs" onClick={onAskAgain}><Sparkles size={13} />{L('Ask again', 'Nhờ lại')}</button>
      </section>
    )
  }

  // done
  if (hidden && hidden === c.done_on) return null
  const sugg = parts.flatMap((p) => openSuggestions(p).map((s) => ({ ...s, part: p.id })))
  const unread = parts.filter(viUnread)
  const reformatted = parts.filter(formatUnread)
  const ideas = openIdeas(issue).length
  const confirm = Array.isArray(c.to_confirm) ? c.to_confirm : []
  const subject = String(c.subject || '').trim()
  const subjectNew = subject && subject !== String(issue.settings?.subject || '').trim()
  const hide = () => { setHidden(c.done_on); try { localStorage.setItem(hideKey, c.done_on) } catch { /* ignore */ } }
  return (
    <section className="space-y-2.5 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 text-sm text-slate-700">
      <div className="flex items-start gap-3">
        <CheckCircle2 size={18} className="mt-0.5 flex-none text-indigo-600" />
        <div className="min-w-0 flex-1">
          <b className="text-slate-800">{L('Claude checked this issue', 'Claude đã kiểm tra số này')}</b> <span className="text-slate-500">· {fmtWhen(c.done_on, L)} · {asked}</span>
          {(c.summary?.en || c.summary?.vi) && <p className="mt-1 leading-relaxed">{L(c.summary?.en || c.summary?.vi, c.summary?.vi || c.summary?.en)}</p>}
        </div>
        <button type="button" className="btn-ghost -mr-2 -mt-1 !px-2" onClick={hide} aria-label={L('Hide', 'Ẩn')} title={L('Hide until Claude checks it again', 'Ẩn cho đến khi Claude kiểm tra lại')}><X size={16} /></button>
      </div>
      <div className="flex flex-wrap gap-1.5 pl-[30px]">
        {sugg.length > 0
          ? <button type="button" className="chip bg-white text-indigo-800 ring-1 ring-indigo-300 hover:bg-indigo-100" onClick={() => onJump(sugg[0].part)}>{L(`${sugg.length} suggestion${sugg.length > 1 ? 's' : ''} to look at`, `${sugg.length} gợi ý cần xem`)}<ArrowRight size={12} className="ml-1" /></button>
          : <span className="chip bg-white text-slate-600 ring-1 ring-slate-200"><Check size={12} className="mr-1" />{L('No suggestions left', 'Không còn gợi ý')}</span>}
        {ideas > 0 && <button type="button" className="chip bg-white text-indigo-800 ring-1 ring-indigo-300 hover:bg-indigo-100" onClick={() => document.getElementById('photo-ideas')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>{L(`Photos to look at · ${ideas}`, `Ảnh gợi ý cần xem · ${ideas}`)}<ArrowRight size={12} className="ml-1" /></button>}
        {reformatted.length > 0 && <button type="button" className="chip bg-white text-indigo-800 ring-1 ring-indigo-300 hover:bg-indigo-100" onClick={() => onJump(reformatted[0].id)}>{L(`Formatting by Claude to look at · ${reformatted.length}`, `Định dạng do Claude sửa cần xem · ${reformatted.length}`)}<ArrowRight size={12} className="ml-1" /></button>}
        {unread.length > 0 && <button type="button" className="chip bg-white text-indigo-800 ring-1 ring-indigo-300 hover:bg-indigo-100" onClick={() => onJump(unread[0].id)}>{L(`Vietnamese by Claude to read · ${unread.length}`, `Tiếng Việt do Claude viết cần đọc · ${unread.length}`)}<ArrowRight size={12} className="ml-1" /></button>}
      </div>
      {confirm.length > 0 && (
        <div className="pl-[30px]">
          <div className="label">{L('To confirm', 'Cần xác nhận')}</div>
          <ul className="space-y-1">
            {confirm.map((t, i) => (
              <li key={i} className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[13px] text-amber-900">
                <span className="min-w-0 flex-1">{L(t.en || t.vi, t.vi || t.en)}</span>
                {t.part && parts.some((p) => p.id === t.part) && <button type="button" className="flex-none text-xs font-semibold text-pra-blue hover:underline" onClick={() => onJump(t.part)}>{L('Go to it', 'Xem')}</button>}
              </li>
            ))}
          </ul>
        </div>
      )}
      {subjectNew && (
        <div className="flex flex-wrap items-center gap-2 pl-[30px] text-[13px]">
          <span className="text-slate-500">{L('Claude suggests the subject:', 'Claude gợi ý tiêu đề:')}</span><b className="text-slate-800">{subject}</b>
          <button type="button" className="btn-secondary !py-0.5 text-xs" onClick={() => onUseSubject(subject)}>{L('Use it', 'Dùng')}</button>
        </div>
      )}
      <div className="pl-[30px]"><button type="button" className="text-xs font-semibold text-pra-blue hover:underline" onClick={onAskAgain}><Sparkles size={12} className="mr-0.5 inline" />{L('Ask Claude again', 'Nhờ Claude lần nữa')}</button></div>
    </section>
  )
}

const FIELD = {
  heading: ['Heading', 'Tiêu đề'], body: ['Text', 'Nội dung'], when: ['Date and time line', 'Dòng ngày giờ'], button_label: ['Button words', 'Chữ trên nút'],
  ask: ['Ask your child', 'Hỏi con nhé'], text: ['What they said', 'Câu nói'], who: ['Who', 'Ai'], blurb: ['One line about it', 'Một câu giới thiệu'],
}
const fieldLabel = (path, L) => (path[0] === 'items' ? L('A line of the list', 'Một dòng trong danh sách') : L(...(FIELD[path[1]] || [path.join('.'), path.join('.')])))

// A text box's formatting with the words taken out: its paragraphs, bullets, bold and links in order.
const shapeOf = (html) => cleanHtml(html).replace(/>[^<]+</g, '><').replace(/^[^<]+|[^>]+$/g, '')
const LOOK = '[&_a]:text-pra-blue [&_a]:underline [&_b]:font-semibold [&_b]:text-slate-900 [&_li]:my-0.5 [&_p]:my-1 [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-5'

/** A text box as it will look (its cleaned HTML: paragraphs, bullets, bold, links). */
function Looks({ label, html, mine }) {
  return (
    <div className={`rounded-md border px-2.5 py-1.5 ${mine ? 'border-slate-200 bg-slate-50' : 'border-indigo-200 bg-indigo-50/40'}`}>
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</div>
      <div className={LOOK} dangerouslySetInnerHTML={{ __html: cleanHtml(html ?? '') }} />
    </div>
  )
}

/**
 * Claude's suggestions for one part's English, each to use or skip. Changed words show as a
 * word-by-word diff; a change to the formatting (bullets, bold, paragraphs) shows as the text
 * will look, beside how it looks now when the words stay the same (10 December 2026).
 */
export function SuggestionBox({ part, canEdit, edit, me, L }) {
  const list = openSuggestions(part)
  if (!list.length) return null
  return (
    <div className="mx-4 mt-3 space-y-2 rounded-xl border border-indigo-200 bg-indigo-50/60 p-3">
      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-indigo-700"><Sparkles size={13} />{L(`Claude suggests${list.length > 1 ? ` · ${list.length}` : ''}`, `Claude gợi ý${list.length > 1 ? ` · ${list.length}` : ''}`)}</div>
      {list.map((s) => {
        // Text changed since Claude read it is compared as it is now, so what "Use this" would take out shows.
        const stale = suggestionStale(part, s)
        const from = (stale ? nowAt(part, s.path) : s.was) ?? ''
        const was = plain(from), now = plain(s.value ?? '')
        const html = s.path[0] !== 'items' && s.path[s.path.length - 1] === 'body'
        const formatting = html && cleanHtml(from) !== cleanHtml(s.value ?? '') && (was === now || shapeOf(from) !== shapeOf(s.value ?? ''))
        return (
          <div key={s.id} className="rounded-lg border border-indigo-100 bg-white p-2.5 text-[13px] leading-relaxed text-slate-700">
            <div className="label !mb-1">{fieldLabel(s.path, L)}</div>
            {!was && now && <p className="text-xs text-slate-500">{L('Empty now.', 'Hiện đang trống.')}</p>}
            {was !== now && <div className={DIFF} dangerouslySetInnerHTML={{ __html: diffWords(was, now) }} />}
            {formatting && (
              <div className={was !== now ? 'mt-2' : ''}>
                <p className="text-xs text-slate-500">{was === now
                  ? L('Only the formatting changes (bold, bullets or paragraphs); the words stay the same.', 'Chỉ thay đổi định dạng (in đậm, gạch đầu dòng hoặc đoạn văn); chữ giữ nguyên.')
                  : L('The formatting changes too. With the change it looks like this:', 'Định dạng cũng thay đổi. Sau khi sửa sẽ trông như sau:')}</p>
                <div className={`mt-1 grid gap-2 ${was === now ? 'sm:grid-cols-2' : ''}`}>
                  {was === now && <Looks label={L('Now', 'Hiện tại')} html={from} mine />}
                  <Looks label={L('With the change', 'Sau khi sửa')} html={s.value} />
                </div>
              </div>
            )}
            {was === now && !formatting && <p className="text-slate-500">{L('Only the formatting changes (bold, bullets or paragraphs).', 'Chỉ thay đổi định dạng (in đậm, gạch đầu dòng hoặc đoạn văn).')}</p>}
            {(s.why?.en || s.why?.vi) && <p className="mt-1 text-xs text-slate-500">{L(s.why?.en || s.why?.vi, s.why?.vi || s.why?.en)}</p>}
            {stale && <p className="mt-1 text-xs font-semibold text-amber-700">{L('The English has changed since Claude read it: check that this still fits. The words crossed out go if you use it.', 'Tiếng Anh đã sửa sau khi Claude đọc: hãy xem gợi ý này còn phù hợp không. Những chữ bị gạch sẽ mất nếu dùng gợi ý.')}</p>}
            {viCorrected(part, s) && <p className="mt-1 text-xs text-slate-500">{L('Someone has corrected the Vietnamese since, so it stays as it is: check it after using this.', 'Đã có người sửa phần tiếng Việt, nên phần đó được giữ nguyên: hãy xem lại sau khi dùng gợi ý này.')}</p>}
            {canEdit && (
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className="btn-primary !py-1 text-xs" onClick={() => edit(part.id, acceptEdits(part, s, me), { now: true })}><Check size={13} />{L('Use this', 'Dùng gợi ý')}</button>
                <button type="button" className="btn-secondary !py-1 text-xs" onClick={() => edit(part.id, keepEdits(s, me), { now: true })}>{L('Keep mine', 'Giữ bản của tôi')}</button>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

/** "Vietnamese by Claude", until someone has read it. */
export function ViByClaude({ part, canEdit, edit, me, L }) {
  if (!viUnread(part)) return null
  return (
    <span className="inline-flex items-center gap-1">
      <span className="chip bg-indigo-100 text-indigo-800" title={L('Claude wrote this Vietnamese. Read it before the issue goes out.', 'Claude đã viết phần tiếng Việt này. Hãy đọc lại trước khi gửi.')}><Sparkles size={12} className="mr-1" />{L('Vietnamese by Claude', 'Tiếng Việt do Claude viết')}</span>
      {canEdit && <button type="button" className="text-xs font-semibold text-pra-blue hover:underline" onClick={() => edit(part.id, readEdits(me), { now: true })}>{L("Read, it's fine", 'Đã đọc, ổn')}</button>}
    </span>
  )
}

/**
 * "Formatting by Claude" (Fix the formatting, 11 Dec 2026), until someone looks at it: Undo puts
 * back what was there (only while nobody has changed those boxes since); Looks fine keeps it.
 */
export function FormatByClaude({ part, canEdit, edit, me, L }) {
  if (!formatUnread(part)) return null
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="chip bg-indigo-100 text-indigo-800" title={L('Claude changed the formatting of this part (bullets, bold, paragraphs). The words are as you wrote them.', 'Claude đã sửa định dạng phần này (gạch đầu dòng, in đậm, đoạn văn). Chữ giữ nguyên như bạn viết.')}><Sparkles size={12} className="mr-1" />{L('Formatting by Claude', 'Định dạng do Claude sửa')}</span>
      {canEdit && formatUndoable(part) && <button type="button" className="text-xs font-semibold text-pra-blue hover:underline" onClick={() => edit(part.id, formatUndoEdits(part, me), { now: true })}>{L('Undo', 'Hoàn tác')}</button>}
      {canEdit && <button type="button" className="text-xs font-semibold text-pra-blue hover:underline" onClick={() => edit(part.id, formatReadEdits(me), { now: true })}>{L('Looks fine', 'Ổn rồi')}</button>}
    </span>
  )
}

/** Claude's state as a chip beside the issue's other chips (the list and the editor). */
export function ClaudeChip({ issue, parts, L }) {
  const c = claudeOf(issue)
  if (c.status === 'requested') return <span className="chip bg-indigo-100 text-indigo-800"><Hourglass size={12} className="mr-1" />{L('Waiting for Claude', 'Đang chờ Claude')}</span>
  if (c.status === 'working' && !claudeStale(issue)) return <span className="chip bg-indigo-100 text-indigo-800"><Sparkles size={12} className="mr-1" />{L('Claude is checking', 'Claude đang kiểm tra')}</span>
  if (c.status === 'failed' || claudeStale(issue)) return <span className="chip bg-red-100 text-red-700"><AlertTriangle size={12} className="mr-1" />{L('Claude could not finish', 'Claude chưa xong')}</span>
  if (c.status !== 'done' || issue.status === 'published') return null
  const n = (parts || []).reduce((k, p) => k + openSuggestions(p).length, 0)
  const u = (parts || []).filter(viUnread).length
  const f = (parts || []).filter(formatUnread).length
  const ph = openIdeas(issue).length
  if (!n && !u && !f && !ph) return null
  return <span className="chip bg-indigo-100 text-indigo-800"><Sparkles size={12} className="mr-1" />{n ? L(`Claude: ${n} suggestion${n > 1 ? 's' : ''}`, `Claude: ${n} gợi ý`) : ph ? L(`Claude suggests photos · ${ph}`, `Claude gợi ý ảnh · ${ph}`) : u ? L(`Vietnamese by Claude to read · ${u}`, `Tiếng Việt do Claude cần đọc · ${u}`) : L(`Formatting by Claude to look at · ${f}`, `Định dạng do Claude sửa cần xem · ${f}`)}</span>
}
