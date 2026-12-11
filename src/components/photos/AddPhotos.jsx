import { useEffect, useRef, useState } from 'react'
import { useT } from '../../lib/i18n'
import { useAuth } from '../../lib/AuthContext'
import { useToast } from '../../lib/toast'
import { db } from '../../lib/db'
import { photoError } from '../../lib/eventPhotos'
import { Modal, Segmented } from '../ui'
import { hasFolderLink } from '../../lib/drivePhotos'
import { askLooks, claudeState } from '../../lib/photoRoutine'
import { useFileDrop } from '../../lib/fileDrop'
import DeviceImport from './DeviceImport'
import DriveImport from './DriveImport'

// "Add photos" (8 December 2026): one window, two ways in. From this device (files chosen or
// dragged in; on a phone, the photo library) or from Google Drive (a folder link or photo
// links). Either way the photos come in as taken and not yet checked against the no-photo
// list, and the album asks the photo routine to make their looks A, B, C (lib/photoRoutine.js).
//   incoming  { files }: files dropped on the page, which opened this window. While it is open
//             the window takes any file dropped on the page itself (the page's own catch is off).
//   onEvent   fields now on the event (the Drive folder, the request for looks)
export default function AddPhotos({ event, photos, incoming, startTab, onClose, onAdded, onEvent = () => {} }) {
  const { t } = useT()
  const { displayName } = useAuth()
  const toast = useToast()
  const [tab, setTab] = useState(() => startTab || (incoming?.files?.length ? 'device' : hasFolderLink(event) && !photos.length ? 'drive' : 'device'))
  const [busy, setBusy] = useState(false)
  const [footerEl, setFooterEl] = useState(null)
  const asked = useRef(false)
  const [drops, setDrops] = useState(() => (incoming?.files?.length ? { files: incoming.files, n: 1 } : null))
  // Files dropped anywhere on the page while the window is open join the device tab.
  const dragging = useFileDrop((files) => { setTab('device'); setDrops((d) => ({ files, n: (d?.n || 0) + 1 })) }, !busy)
  // Closing the page half way would leave some pictures sent and no records; ask first.
  useEffect(() => {
    if (!busy) return
    const warn = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [busy])

  const added = async (rows) => {
    onAdded(rows)
    // Once per window: the routine makes the looks for every photo still as taken, so one request covers them all.
    if (asked.current || ['asked', 'working'].includes(claudeState(event))) return
    asked.current = true
    try { onEvent(await askLooks(event, displayName)) } catch { /* the album's note offers the button again */ }
  }
  // A folder read in the Drive tab becomes the album's folder.
  const saveFolder = (drive_folder) => { onEvent({ drive_folder }); db.photoEvents.patch(event.id, { drive_folder }).catch((e) => toast.error(photoError(e).message)) }
  const close = () => { if (!busy) onClose() }
  const shared = { event, photos, footerEl, onBusy: setBusy, onAdded: added, onClose: close }

  return (
    <Modal open wide onClose={close} title={t('apTitle', { name: event.name })} subtitle={t('apSub')} footer={<div ref={setFooterEl} className="contents" />}>
      {!busy && (
        <Segmented className="mb-4" value={tab} onChange={setTab} options={[
          { value: 'device', label: t('apTabDevice') }, { value: 'drive', label: t('apTabDrive') },
        ]} />
      )}
      <div className={`${tab === 'device' ? '' : 'hidden'} ${dragging ? 'rounded-xl ring-2 ring-pra-blue ring-offset-2' : ''}`}><DeviceImport {...shared} active={tab === 'device'} incoming={drops} /></div>
      <div className={tab === 'drive' ? '' : 'hidden'}>
        <DriveImport {...shared} active={tab === 'drive'} onFolder={saveFolder} />
      </div>
    </Modal>
  )
}
