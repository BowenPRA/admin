import { useMemo, useState } from 'react'
import { CalendarPlus, FolderInput, Images } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { useAuth } from '../../lib/AuthContext'
import { Chip, Modal, SearchInput } from '../ui'
import { isOtherAlbum, otherAlbum, otherAlbumName } from '../../lib/posts'
import { schoolYearOf } from '../../lib/drivePhotos'
import { photoError } from '../../lib/eventPhotos'
import { todayISO } from '../../lib/money'

const isClassWeek = (e) => e.notes?.kind === 'class-week' || /^class photos week of /i.test(e.name || '')

/**
 * "Add photos to which album?" (8 December 2026): every album, newest first, a search box,
 * and New event…. With `other`, this year's "Other photos" album comes first (made the first
 * time it is chosen), for photos that belong to no one event.
 *   events  the albums; counts  album id -> photos in it
 */
export default function AlbumChooser({ events, counts = {}, title, other = false, onChoose, onNew, onClose }) {
  const { t, lang } = useT()
  const { displayName } = useAuth()
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const year = schoolYearOf(todayISO())
  const otherHad = events.find((e) => isOtherAlbum(e) && e.school_year === year)
  const day = (d) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '')
  const shown = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
    return [...events]
      .filter((e) => !(other && e === otherHad))
      .filter((e) => words.every((w) => `${e.name} ${e.event_date || ''}`.toLowerCase().includes(w)))
      .sort((a, b) => String(b.event_date || '').localeCompare(String(a.event_date || '')))
  }, [events, q, other, otherHad])

  const chooseOther = async () => {
    setBusy(true); setError('')
    try { onChoose(await otherAlbum({ by: displayName })) } catch (e) { setError(photoError(e).message) } finally { setBusy(false) }
  }
  const row = 'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-slate-50 disabled:opacity-50'

  return (
    <Modal open onClose={() => !busy && onClose()} title={title || t('acTitle')}
      footer={<><button className="btn-secondary mr-auto" disabled={busy} onClick={onNew}><CalendarPlus size={16} /> {t('dpNew')}</button><button className="btn-secondary" disabled={busy} onClick={onClose}>{t('cancel')}</button></>}>
      <div className="space-y-3">
        {other && (
          <button type="button" className={`${row} border border-sky-200 bg-sky-50/60`} disabled={busy} onClick={chooseOther}>
            <FolderInput size={18} className="flex-none text-pra-blue" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-slate-800">{otherHad?.name || otherAlbumName()}</span>
              <span className="block text-xs text-slate-500">{otherHad ? t('acOther') : t('acOtherNew')}</span>
            </span>
            {otherHad && <Chip>{t('phCountPhotos', { n: counts[otherHad.id] || 0 })}</Chip>}
          </button>
        )}
        <SearchInput value={q} onChange={setQ} placeholder={t('acSearch')} autoFocus />
        <div className="max-h-[50vh] divide-y divide-slate-100 overflow-y-auto">
          {shown.map((e) => (
            <button key={e.id} type="button" className={row} disabled={busy} onClick={() => onChoose(e)}>
              <Images size={16} className="flex-none text-slate-400" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-slate-800">{e.name}</span>
                <span className="block text-xs text-slate-500">{day(e.event_date)}{isClassWeek(e) ? ` · ${t('acWeek')}` : ''}</span>
              </span>
              <Chip>{t('phCountPhotos', { n: counts[e.id] || 0 })}</Chip>
            </button>
          ))}
          {!shown.length && <p className="px-3 py-4 text-sm text-slate-400">{q.trim() ? t('acNone') : t('phNone')}</p>}
        </div>
        {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      </div>
    </Modal>
  )
}
