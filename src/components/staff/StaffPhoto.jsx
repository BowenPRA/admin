import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Camera } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { useW, staffName } from '../../lib/staffLog'
import PhotoFramer from '../students/PhotoFramer'
import { Avatar } from '../ui'

/**
 * A person's photo on the staff log. Click it to choose a picture, frame it on the face, and
 * `onPhoto(dataUrl)` gets the square (kept on the person's row, adm_staff.photo). Without
 * `onPhoto` it is only shown. `label` puts a button beside it as well.
 */
export default function StaffPhoto({ person, size = 40, onPhoto = null, label = false }) {
  const { t } = useT()
  const { L } = useW()
  const input = useRef(null)
  const [file, setFile] = useState(null)
  const face = <Avatar src={person.photo || null} name={person.name} size={size} />
  if (!onPhoto) return face
  const what = person.photo ? L('Change the photo', 'Đổi ảnh') : L('Add a photo', 'Thêm ảnh')
  const choose = () => input.current?.click()
  return (
    <span className="flex flex-none items-center gap-3">
      <button type="button" onClick={choose} title={what} aria-label={`${what}: ${staffName(person)}`} className="group relative flex-none rounded-full">
        {face}
        <span className={`absolute -bottom-0.5 -right-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm group-hover:text-pra-blue ${person.photo && !label ? 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100' : ''}`}><Camera size={11} /></span>
      </button>
      {label && <button type="button" className="btn-secondary !py-1.5 text-xs" onClick={choose}><Camera size={14} /> {what}</button>}
      <input ref={input} type="file" accept="image/*,.heic,.heif" className="hidden" onChange={(e) => { if (e.target.files[0]) setFile(e.target.files[0]); e.target.value = '' }} />
      {file && createPortal(<PhotoFramer source={file} t={t} hint={t('photoFrameHintOnly')} onClose={() => setFile(null)} onDone={(photo) => { setFile(null); onPhoto(photo) }} />, document.body)}
    </span>
  )
}
