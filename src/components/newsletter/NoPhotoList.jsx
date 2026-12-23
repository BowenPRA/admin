import { useEffect, useState } from 'react'
import { EyeOff } from 'lucide-react'
import { db } from '../../lib/db'
import { useData } from '../../lib/DataContext'
import { noPhotoList } from '../../lib/noPhotos'
import { photoSrc } from '../../lib/report/photo'
import { Avatar } from '../ui'
import { useL } from './bits'

let cache = null // { at, forms }
/**
 * The enrollment forms that say photos are for private use only.
 * Read again after five minutes; a failed read is never kept, and throws.
 */
async function privateForms() {
  if (cache && Date.now() - cache.at < 5 * 60 * 1000) return cache.forms
  const forms = (await db.enrollments.list()).filter((e) => e.photo_consent === 'private')
  cache = { at: Date.now(), forms }
  return forms
}

/**
 * The children whose photos must not go out, shown next to the photos being
 * checked. It comes from the enrollment forms in The Current, so a family who
 * said no on paper or by message may be missing: the note says so. A form not
 * linked to a student shows with the name on the form, marked "from a form".
 */
export default function NoPhotoList({ compact = false }) {
  const { L } = useL()
  const { students } = useData()
  const [forms, setForms] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => { let on = true; privateForms().then((x) => on && setForms(x)).catch(() => on && setFailed(true)); return () => { on = false } }, [])
  if (failed) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50/60 p-3 text-sm text-red-800">
        <div className="flex items-center gap-2 font-bold"><EyeOff size={15} />{L('The no-photo list could not be loaded', 'Không tải được danh sách không chụp ảnh')}</div>
        <p className="mt-1 text-xs">{L('Do not tick photos as checked until it shows: reload the page, or ask the office who said no to photos.', 'Đừng đánh dấu ảnh đã kiểm cho đến khi danh sách hiện ra: hãy tải lại trang, hoặc hỏi văn phòng.')}</p>
      </div>
    )
  }
  if (!forms) return null
  const { students: list, fromForms } = noPhotoList(forms, students)
  const total = list.length + fromForms.length
  return (
    <div className="rounded-xl border border-red-200 bg-red-50/60 p-3">
      <div className="mb-2 flex items-center gap-2 text-sm font-bold text-red-800"><EyeOff size={15} />{L('The no-photo list', 'Danh sách không chụp ảnh')}{total ? ` · ${total}` : ''}</div>
      {total ? (
        <ul className={`flex flex-wrap gap-2 ${compact ? '' : 'mb-2'}`}>
          {list.map((s) => (
            <li key={s.id} className="flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3 text-xs shadow-sm">
              <Avatar src={photoSrc(s.photo)} name={s.nickname || s.full_name} size={compact ? 26 : 34} />
              <span><b className="text-slate-800">{s.nickname || s.full_name}</b> <span className="text-slate-500">{s.class_group || s.level}</span></span>
            </li>
          ))}
          {fromForms.map((f) => (
            <li key={f.id} className="flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3 text-xs shadow-sm" title={L('This enrollment form is not linked to a student in The Current.', 'Phiếu đăng ký này chưa được liên kết với học viên nào trong The Current.')}>
              <Avatar name={f.student_name} size={compact ? 26 : 34} />
              <span><b className="text-slate-800">{f.student_name}</b> <span className="text-amber-700">{L('from a form', 'theo phiếu đăng ký')}</span></span>
            </li>
          ))}
        </ul>
      ) : <p className="mb-2 text-xs text-red-800">{L('No enrolled child has "private use only" on their enrollment form.', 'Không học viên nào chọn "chỉ dùng nội bộ" trong phiếu đăng ký.')}</p>}
      {!compact && <p className="text-[11px] text-red-800/80">{L('From the enrollment forms in The Current. A family who said no on paper or by message may not be here: when unsure, ask the office.', 'Lấy từ phiếu đăng ký trong The Current. Gia đình từ chối bằng giấy hoặc qua tin nhắn có thể không có ở đây: nếu chưa chắc, hãy hỏi văn phòng.')}</p>}
    </div>
  )
}
