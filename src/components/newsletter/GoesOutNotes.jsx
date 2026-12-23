import { TriangleAlert } from 'lucide-react'
import { EMAIL_WARN_KB } from '../../lib/newsletter/publish'

/**
 * Two things to know before an issue goes out, in amber in the Publish and Schedule windows. Neither
 * blocks. `unread`: how many parts have Vietnamese by Claude that nobody has read. `kb`: the size of
 * the email (0 when no email goes).
 */
export default function GoesOutNotes({ unread, kb, L }) {
  const notes = [
    unread > 0 && L(`${unread} part${unread > 1 ? 's have' : ' has'} Vietnamese by Claude that nobody has read. Read ${unread > 1 ? 'them' : 'it'} first, then press "Read, it's fine" on ${unread > 1 ? 'each part' : 'the part'}. You can still go on.`,
      `${unread} phần có tiếng Việt do Claude viết mà chưa ai đọc lại. Nên đọc trước, rồi bấm "Đã đọc, ổn" ở từng phần. Bạn vẫn có thể tiếp tục.`),
    kb > EMAIL_WARN_KB && L(`The email is long: ${Math.round(kb)} KB. Gmail hides what comes after about 102 KB, and that is the end of the Vietnamese half. Shorten a part or take out a few photos. You can still go on.`,
      `Email này dài: ${Math.round(kb)} KB. Gmail ẩn phần nằm sau khoảng 102 KB, tức là đoạn cuối của phần tiếng Việt. Nên rút ngắn một phần hoặc bớt vài ảnh. Bạn vẫn có thể tiếp tục.`),
  ].filter(Boolean)
  return notes.map((text) => (
    <p key={text} className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"><TriangleAlert size={16} className="mt-0.5 flex-none text-amber-600" /><span>{text}</span></p>
  ))
}
