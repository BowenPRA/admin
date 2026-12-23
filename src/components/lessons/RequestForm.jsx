import { useMemo, useRef, useState } from 'react'
import { BookOpen, ChevronDown, ChevronUp, Gamepad2, Languages, MessageSquareText, Presentation, Send, StepForward } from 'lucide-react'
import { genId } from '../../lib/db'
import {
  GAME_TYPES, REQUEST_KINDS, bookPagesOf, bookPagesSource, className, formMark, hasSource, kindOf, pageRange, pagesLabel, pagesOf, pickerBooks, requestTitle,
  teacherName, teachersOf, useL, wantOf,
} from '../../lib/lessons'
import { prepareLessonFile, removeLessonFiles, uploadLessonFile } from '../../lib/lessonFiles'
import { useToast } from '../../lib/toast'
import { Field, Modal, TextArea, TextInput } from '../ui'
import BookPicker from './BookPicker'
import LessonFiles from './LessonFiles'

const FIELDS = ['class_key', 'teacher_email', 'wants', 'source', 'details', 'previous_id']
const LENGTHS = { lesson: [30, 40, 45, 60, 90], game: [10, 15, 20, 30, 45] }
const KIND_ICON = { lesson: Presentation, game: Gamepad2 }
// Details from the first version of the form (to 10 November 2026). Kept on the request and shown, no longer asked.
const OLD_DETAILS = [['key_words', 'Key words', 'Từ khóa'], ['hard', 'What the class finds hard', 'Phần lớp thấy khó'], ['ideas', 'Ideas to include', 'Ý tưởng muốn có'], ['avoid', 'What to avoid', 'Điều cần tránh'], ['other', 'Anything else', 'Ghi chú khác']]

// Empty strings and empty lists are left out, so the row holds only what was filled in.
const tidy = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => (Array.isArray(v) ? v.length : v !== '' && v != null)))
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

/** The stored book pages as the picker holds them: with `shown`, the first and last page on screen. */
function picksFrom(source, sources) {
  return bookPagesOf(source).map((p) => {
    const book = sources.find((b) => b.id === p.book_id)
    const sec = pagesOf(book, p.unit, p.section)
    // An older request named a unit or section without pages: all of its pages.
    const pages = p.pages.length || !sec ? p.pages : pageRange(sec[0], sec[1])
    const all = [...(sec ? [sec[0], sec[1]] : []), ...pages]
    return { ...p, pages, shown: all.length ? [Math.min(...all), Math.max(...all)] : null }
  })
}

function Part({ icon: Icon, title, hint, children, innerRef }) {
  return (
    <section ref={innerRef} className="space-y-3">
      <div>
        <h4 className="flex items-center gap-2 text-base font-bold text-slate-800"><Icon size={17} className="text-pra-blue" />{title}</h4>
        {hint && <p className="mt-0.5 text-[13px] text-slate-500">{hint}</p>}
      </div>
      {children}
    </section>
  )
}

/**
 * A new request, or a change to one, on one screen: the class, a lesson or a game, the book
 * pages it is based on (or files, links or a topic), the teacher's own words, the date and the
 * length. Only the class and one thing to build from are required. `onSave(row, isNew)` gets
 * the whole row for a new request and the changed fields (plus id) for an existing one; it
 * resolves to the saved request, or null. `classLocked` when opened from a class card.
 */
export default function RequestForm({ value, classes, teachers, sources, profiles, me, manager, classLocked = false, onClose, onSave }) {
  const { L, lang } = useL()
  const toast = useToast()
  const [s, setS] = useState(() => ({ ...value, details: { ...value.details } }))
  const [kind, setKind] = useState(() => kindOf(value.wants))
  // "Next lesson" after the last section of a book names only the book: the picker opens on it (startBook), but it is not yet pages to build from.
  const [picks, setPicks] = useState(() => picksFrom(value.source, sources).filter((p) => value.id || p.unit || p.section || p.pages.length))
  const [topic, setTopic] = useState(value.source?.topic || '')
  const [linksText, setLinksText] = useState((value.source?.links || []).join('\n'))
  const [locked, setLocked] = useState(classLocked && !!value.class_key)
  const [busy, setBusy] = useState(false)
  const [tried, setTried] = useState(false)
  const bookRef = useRef(null)
  const isNew = !value.id
  // Kept from one try to the next: a save that went through but whose answer was lost is not added a second time.
  const [id] = useState(() => value.id || genId())
  const files = s.files || []
  const det = s.details || {}
  const setDet = (k, v) => setS((cur) => ({ ...cur, details: { ...cur.details, [k]: v } }))
  const links = linksText.split(/\s*\n\s*/).map((l) => l.trim()).filter(Boolean)
  const books = useMemo(() => pickerBooks(s.class_key, sources), [s.class_key, sources])
  const [otherOpen, setOtherOpen] = useState(() => !!(files.length || links.length || String(topic).trim()))
  const showOther = otherOpen || (!!s.class_key && !books.length)

  // Pages left with nothing ticked do not count; `shown` is only for the screen.
  const keptPicks = picks.filter((p) => !p.shown || p.pages.length).map(({ shown, ...p }) => p) // eslint-disable-line no-unused-vars
  const source = tidy({ ...value.source, ...bookPagesSource(keptPicks), topic: String(topic).trim(), links })
  const sourced = hasSource({ source, files })
  // A click beside the window, Escape or the cross would lose what was typed: asked first, when something was.
  const mark = formMark(s, { kind, picks: keptPicks, topic, links })
  const [opened] = useState(mark)
  const close = () => {
    if (mark === opened || confirm(L('Close without saving? What you filled in here will be lost.', 'Đóng mà không lưu? Những gì thầy cô vừa điền sẽ bị mất.'))) onClose()
  }
  const profileBooks = profiles.find((p) => p.class_key === s.class_key)?.profile?.book_ids || []
  const forWhom = useMemo(() => {
    const list = teachersOf(s.class_key, teachers).map((t) => t.email.toLowerCase())
    if (s.teacher_email && !list.includes(s.teacher_email)) list.unshift(s.teacher_email)
    return list
  }, [s.class_key, s.teacher_email, teachers])
  // An older request that asked for more (a guided review, practice, a worksheet) keeps it unless the kind changes.
  const oldKind = kindOf(value.wants)
  const wants = kind === oldKind && (value.wants || []).length ? value.wants : [kind === 'game' ? 'game' : 'slides']
  const extraWants = wants.filter((w) => w !== (kind === 'game' ? 'game' : 'slides'))
  const oldDetails = OLD_DETAILS.filter(([k]) => det[k])
  const lengths = [...new Set([...LENGTHS[kind], ...(det.length_min ? [Number(det.length_min)] : [])])].sort((a, b) => a - b)

  const pickClass = (k) => {
    setS((cur) => {
      if (!manager) return { ...cur, class_key: k }
      // The teacher already named when it is their class too, else me when it is mine, else the class's first teacher.
      const of = teachersOf(k, teachers).map((t) => t.email.toLowerCase())
      const teacher = of.includes(cur.teacher_email) ? cur.teacher_email : (me?.subjects || []).includes(k) ? me.email : of[0] || cur.teacher_email
      return { ...cur, class_key: k, teacher_email: teacher }
    })
    // Pages from a book this class is not offered are taken off.
    const offered = pickerBooks(k, sources).map((b) => b.id)
    setPicks((cur) => cur.filter((p) => offered.includes(p.book_id)))
  }

  const run = async (fn) => { setBusy(true); try { await fn() } catch (e) { toast.error(e.message || String(e)) } finally { setBusy(false) } }
  const addFiles = (picked) => run(async () => {
    const ready = []
    for (const f of picked) {
      try { ready.push({ ...(await prepareLessonFile(f)), at: new Date().toISOString() }) } catch (e) { toast.error(e.message) }
    }
    setS((cur) => ({ ...cur, files: [...(cur.files || []), ...ready.map((p) => ({ ...p, size: p.blob.size }))] }))
  })
  const removeFile = (i) => setS((cur) => ({ ...cur, files: cur.files.filter((_, n) => n !== i) }))

  // A new request, a draft or a cancelled one: saved as a draft or sent. Anything else: Save changes.
  const draftish = isNew || ['draft', 'cancelled'].includes(value.status)
  const showMissing = () => bookRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const save = (send) => {
    setTried(true)
    if (!s.class_key) return
    // A draft may be saved without a source; a request that has been sent keeps one.
    if (!sourced && (send || !draftish)) { showMissing(); return }
    return run(async () => {
      const stored = []
      const uploaded = []
      // Names already in the folder, including files taken off in this change (removed only after the save).
      const taken = (value.files || []).map((f) => f.path).filter(Boolean)
      try {
        for (const f of files) {
          if (!f.blob) { stored.push(f); continue }
          const entry = await uploadLessonFile(id, f, me?.email, [...taken, ...stored.map((x) => x.path)])
          uploaded.push(entry)
          stored.push(entry)
        }
      } catch (err) {
        removeLessonFiles(uploaded).catch(() => {})
        throw err
      }
      const gone = (value.files || []).filter((f) => f.path && !stored.some((x) => x.path === f.path))
      const details = { ...det, instructions: String(det.instructions || '').trim() }
      if (kind === 'game') details.game_type = det.game_type || 'any'
      else delete details.game_type
      const row = {
        ...s, id, wants, source,
        details: tidy(details),
        files: stored,
        status: send ? 'sent' : draftish ? 'draft' : s.status,
      }
      const changed = Object.fromEntries(FIELDS.filter((k) => !same(row[k], value[k])).map((k) => [k, row[k]]))
      if (!same(row.files, value.files || [])) changed.files = row.files
      if (row.status !== value.status) changed.status = row.status
      const saved = await onSave(isNew ? row : { id, ...changed }, isNew)
      // Not saved: the files just stored would belong to nothing, so they go again.
      if (!saved) { removeLessonFiles(uploaded).catch(() => {}); return }
      if (gone.length) removeLessonFiles(gone).catch((err) => console.warn('Request files not removed:', err.message))
    })
  }

  const title = isNew ? (value.previous_id ? L('Next lesson', 'Bài tiếp theo') : L('New request', 'Yêu cầu mới')) : L(`Change request #${value.number}`, `Sửa yêu cầu #${value.number}`)
  const firstBook = sources.find((b) => b.id === value.source?.book_id)
  const placeholder = kind === 'game'
    ? L('For example:\n• Use the key words from 3.1 to 3.4. Teams of four.\n• Questions get harder as the game goes on.\n• Pictures rather than long sentences.',
      'Ví dụ:\n• Dùng từ vựng của bài 3.1 đến 3.4. Chia đội bốn em.\n• Câu hỏi khó dần theo từng vòng.\n• Dùng hình ảnh, tránh câu dài.')
    : L('For example:\n• Start with a quick review of last week\'s words, then the activity on page 56.\n• Keep the reading short and add Vietnamese for the new words.\n• Many of them mix up mass and weight, so give lots of examples.',
      'Ví dụ:\n• Mở đầu bằng phần ôn nhanh từ vựng tuần trước, sau đó làm hoạt động ở trang 56.\n• Bài đọc ngắn thôi, thêm nghĩa tiếng Việt cho từ mới.\n• Nhiều em hay nhầm khối lượng và trọng lượng, cần nhiều ví dụ.')

  return (
    <Modal open wide onClose={close} title={title}
      subtitle={<span className="inline-flex items-center gap-1.5"><Languages size={13} />{L('Write in English or Vietnamese, whichever is easier.', 'Thầy cô có thể viết bằng tiếng Anh hoặc tiếng Việt.')}</span>}
      footer={<>
        {tried && !sourced && <p className="mr-auto basis-full text-sm font-semibold text-red-600 sm:basis-auto">{L('Pick the book pages, or add a file, a link or the topic.', 'Thầy cô chọn trang sách, hoặc thêm tệp, đường dẫn hay chủ đề.')}</p>}
        {draftish && <button type="button" className="btn-secondary" disabled={busy || !s.class_key} onClick={() => save(false)}>{L('Save as draft', 'Lưu nháp')}</button>}
        {draftish
          ? <button type="button" className="btn-primary" disabled={busy} onClick={() => save(true)}><Send size={15} /> {busy ? L('Saving…', 'Đang lưu…') : L('Send', 'Gửi')}</button>
          : <button type="button" className="btn-primary" disabled={busy} onClick={() => save(false)}>{busy ? L('Saving…', 'Đang lưu…') : L('Save changes', 'Lưu thay đổi')}</button>}
      </>}>
      <div className="space-y-7">
        {isNew && value.previous_id && (
          <div className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-sm text-sky-900">
            <StepForward size={16} className="mt-0.5 flex-none text-pra-blue" />
            <span>
              {value.source?.unit
                ? <>{L('Follows your last request. It asks for', 'Tiếp nối yêu cầu gần nhất. Yêu cầu này là')} <b>{[requestTitle({ source: { ...value.source, topic: '' } }, sources, lang), pagesLabel(value.source.pages, lang)].filter(Boolean).join(' · ')}</b>{firstBook ? ` (${firstBook.title})` : ''}. </>
                : firstBook ? <>{L(`Follows your last request, from ${firstBook.title}. There is no section after it in the list, so pick what comes next.`, `Tiếp nối yêu cầu gần nhất, từ ${firstBook.title}. Danh sách không có bài tiếp theo, thầy cô vui lòng chọn phần cần soạn.`)} </>
                  : <>{L('Follows your last request for this class.', 'Tiếp nối yêu cầu gần nhất của lớp này.')} </>}
              {L('Change anything you need.', 'Thầy cô có thể sửa bất kỳ phần nào.')}
            </span>
          </div>
        )}

        {/* 1. The class, and a lesson or a game. */}
        <section className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {locked ? (
              <div>
                <span className="label">{L('Class', 'Lớp')}</span>
                <div className="flex min-h-[42px] items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 ring-1 ring-slate-200">
                  <span className="truncate text-[15px] font-semibold text-slate-800">{className(s.class_key, lang)}</span>
                  <button type="button" className="text-[13px] font-semibold text-pra-blue hover:underline" onClick={() => setLocked(false)}>{L('Change', 'Đổi')}</button>
                </div>
              </div>
            ) : (
              <Field label={L('Class', 'Lớp')}>
                <select className="input" value={s.class_key} onChange={(e) => pickClass(e.target.value)} autoFocus={isNew && !s.class_key}>
                  {!s.class_key && <option value="">{L('Pick a class…', 'Chọn lớp…')}</option>}
                  {/* A class no longer in the list still shows as itself, not as the first one in it. */}
                  {[...(!s.class_key || classes.includes(s.class_key) ? [] : [s.class_key]), ...classes].map((k) => <option key={k} value={k}>{className(k, lang)}</option>)}
                </select>
              </Field>
            )}
            {manager && (
              <Field label={L('For', 'Cho giáo viên')} hint={L('The teacher who will teach it.', 'Giáo viên sẽ dạy bài này.')}>
                <select className="input" value={s.teacher_email} onChange={(e) => setS((cur) => ({ ...cur, teacher_email: e.target.value }))}>
                  {forWhom.map((e) => <option key={e} value={e}>{teacherName(e, teachers)}{e === me?.email ? ` (${L('me', 'tôi')})` : ''}</option>)}
                </select>
              </Field>
            )}
          </div>
          {tried && !s.class_key && <p className="text-sm font-semibold text-red-600">{L('Pick the class first.', 'Hãy chọn lớp trước.')}</p>}

          <div className="grid grid-cols-2 gap-2.5" role="group" aria-label={L('What should we make?', 'Thầy cô cần gì?')}>
            {REQUEST_KINDS.map((k) => {
              const on = kind === k.id
              const Icon = KIND_ICON[k.id]
              return (
                <button key={k.id} type="button" aria-pressed={on} onClick={() => setKind(k.id)}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-colors ${on ? 'border-pra-blue bg-sky-50 ring-2 ring-pra-blue' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                  <span className={`flex h-10 w-10 flex-none items-center justify-center rounded-lg ${on ? 'bg-pra-blue text-white' : 'bg-slate-100 text-slate-500'}`}><Icon size={20} /></span>
                  <span className="min-w-0">
                    <span className="block text-base font-bold text-slate-900">{lang === 'vi' ? k.vi : k.en}</span>
                    <span className="hidden text-[13px] text-slate-500 sm:block">{k.hint[lang === 'vi' ? 1 : 0]}</span>
                  </span>
                </button>
              )
            })}
          </div>
          {kind === 'game' && (
            <div>
              <div className="label">{L('Which game?', 'Trò chơi nào?')}</div>
              <div className="flex flex-wrap gap-2">
                {GAME_TYPES.map((g) => {
                  const on = (det.game_type || 'any') === g.id
                  return (
                    <button key={g.id} type="button" aria-pressed={on} onClick={() => setDet('game_type', g.id)}
                      className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${on ? 'bg-pra-blue text-white shadow-sm' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:ring-slate-300'}`}>
                      {lang === 'vi' ? g.vi : g.en}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
          {extraWants.length > 0 && (
            <p className="text-[13px] text-slate-500">{L('This request also asks for', 'Yêu cầu này còn có')}: {extraWants.map((w) => (lang === 'vi' ? wantOf(w)?.vi : wantOf(w)?.en) || w).join(', ')}.</p>
          )}
        </section>

        {/* 2. The book pages. */}
        <Part innerRef={bookRef} icon={BookOpen} title={L('Book pages', 'Trang sách')}
          hint={L('Pick the book, the unit and the section. Untick any page you will not use; click a page to see it large.', 'Chọn sách, chương và bài. Bỏ chọn trang không dùng; bấm vào trang để xem lớn.')}>
          <BookPicker classKey={s.class_key} sources={sources} kind={kind} picks={picks} onChange={setPicks} starred={profileBooks} startBook={value.source?.book_id} />
          {tried && !sourced && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{L('Pick the book pages, or use "No book for it?" to add a file, a link or the topic.', 'Thầy cô chọn trang sách, hoặc dùng mục "Không có sách?" để thêm tệp, đường dẫn hay chủ đề.')}</p>}

          {/* 3. No book for it? */}
          <div className="rounded-xl bg-slate-50 ring-1 ring-slate-200">
            <button type="button" aria-expanded={showOther} onClick={() => setOtherOpen(!showOther)}
              className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-sm font-semibold text-slate-700 hover:text-pra-blue">
              {showOther ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              <span>{L('No book for it? Add photos of the pages, your own slides, a Drive link or the topic.', 'Không có sách? Thêm ảnh chụp trang sách, slide của thầy cô, đường dẫn Drive hoặc chủ đề.')}</span>
            </button>
            {showOther && (
              <div className="space-y-3 border-t border-slate-200 px-3.5 pb-3.5 pt-3">
                <LessonFiles items={files} onAdd={addFiles} onRemove={removeFile} busy={busy} />
                <Field label={L('Drive links', 'Đường dẫn Drive')} hint={L('One link a line. Share them with admin@pra.edu.vn, or put them in a shared drive.', 'Mỗi dòng một đường dẫn. Chia sẻ với admin@pra.edu.vn, hoặc để trong ổ đĩa dùng chung.')}>
                  <TextArea rows={2} value={linksText} onChange={setLinksText} placeholder="https://drive.google.com/…" />
                </Field>
                <Field label={L('Topic', 'Chủ đề')}>
                  <TextInput value={topic} onChange={setTopic} maxLength={300}
                    placeholder={L('In a sentence, e.g. "Adding and subtracting with negative numbers"', 'Một câu ngắn, ví dụ "Cộng trừ số âm trên trục số"')} />
                </Field>
              </div>
            )}
          </div>
        </Part>

        {/* 4. The teacher's own words. */}
        <Part icon={MessageSquareText} title={L('What do you want?', 'Thầy cô muốn gì?')}
          hint={L('In your own words, English or Vietnamese: what the lesson should do, what the class finds hard, anything to include or avoid.', 'Thầy cô ghi bằng lời của mình, tiếng Anh hay tiếng Việt đều được: bài học cần làm gì, lớp thấy khó phần nào, muốn thêm hoặc tránh điều gì.')}>
          <TextArea rows={6} value={det.instructions} onChange={(v) => setDet('instructions', v)} placeholder={placeholder} maxLength={4000} />
          {oldDetails.length > 0 && (
            <dl className="grid gap-x-4 gap-y-1.5 rounded-lg bg-slate-50 px-3 py-2.5 text-sm ring-1 ring-slate-100 sm:grid-cols-[minmax(0,10rem)_1fr]">
              {oldDetails.map(([k, en, vi]) => (
                <div key={k} className="contents"><dt className="font-semibold text-slate-500">{L(en, vi)}</dt><dd className="whitespace-pre-wrap text-slate-800">{det[k]}</dd></div>
              ))}
            </dl>
          )}
        </Part>

        {/* 5. The date and the length. */}
        <section className="grid gap-3 sm:grid-cols-2">
          <Field label={L('Teaching date', 'Ngày dạy')} hint={L('Optional. Requests are built in teaching-date order.', 'Không bắt buộc. Yêu cầu được soạn theo thứ tự ngày dạy.')}>
            <TextInput type="date" value={det.teach_on} onChange={(v) => setDet('teach_on', v)} />
          </Field>
          <Field label={kind === 'game' ? L('Game length', 'Thời lượng trò chơi') : L('Lesson length', 'Thời lượng tiết học')}>
            <select className="input" value={det.length_min || ''} onChange={(e) => setDet('length_min', e.target.value ? Number(e.target.value) : '')}>
              <option value="">-</option>
              {lengths.map((m) => <option key={m} value={m}>{L(`${m} minutes`, `${m} phút`)}</option>)}
            </select>
          </Field>
        </section>
      </div>
    </Modal>
  )
}
