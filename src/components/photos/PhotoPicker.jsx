import { useEffect, useMemo, useState } from 'react'
import { Check, ImagePlus, Lock, X } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { db } from '../../lib/db'
import { Modal, SearchInput, Select, Spinner } from '../ui'
import { fileKey, fileUrl, photoError, prepareFiles } from '../../lib/eventPhotos'
import AlbumChooser from './AlbumChooser'
import AddPhotos from './AddPhotos'
import { NewEventModal } from './NewEvent'

const ALL = '*'
const day = (d, lang) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB', { day: 'numeric', month: 'short' }) : '')

/**
 * Choosing the photos of a Facebook post that belongs to no one event (8 December 2026):
 * any album, a search across every album's titles and captions, and Add from this device,
 * which puts new photos in an album first (this year's "Other photos" unless another is
 * chosen) so they get the no-photo-list check like any other. Photos are numbered in the
 * order they are clicked; the first leads the post.
 *   initial  the ids already in the post; onDone(ids, photosById)
 */
export default function PhotoPicker({ initial = [], title, onClose, onDone, saving = false }) {
  const { t, lang } = useT()
  const [events, setEvents] = useState(null)
  const [photos, setPhotos] = useState([])
  const [error, setError] = useState('')
  const [album, setAlbum] = useState('')
  const [q, setQ] = useState('')
  const [chosen, setChosen] = useState(initial)
  const [step, setStep] = useState(null) // null | 'album' | 'new' | { event } (adding photos to that album)
  const [, setLinks] = useState(0)

  useEffect(() => {
    let off = false
    Promise.all([db.photoEvents.list(), db.eventPhotos.list()]).then(([evs, ps]) => {
      if (off) return
      setEvents(evs); setPhotos(ps)
      const listed = ps.filter((p) => p.listed !== false)
      const first = listed.find((p) => p.id === initial[0])
      const newest = [...evs].sort((a, b) => String(b.event_date || '').localeCompare(String(a.event_date || ''))).find((e) => listed.some((p) => p.event_id === e.id))
      setAlbum(first?.event_id || newest?.id || ALL)
    }, (e) => { if (!off) setError(photoError(e).message) })
    return () => { off = true }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const byId = useMemo(() => new Map(photos.map((p) => [p.id, p])), [photos])
  const counts = useMemo(() => photos.reduce((m, p) => { if (p.listed !== false) m[p.event_id] = (m[p.event_id] || 0) + 1; return m }, {}), [photos])
  const albums = useMemo(() => (events || []).filter((e) => counts[e.id]).sort((a, b) => String(b.event_date || '').localeCompare(String(a.event_date || ''))), [events, counts])
  const shown = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
    if (album === ALL && !words.length) return []
    return photos
      .filter((p) => p.listed !== false && (album === ALL || p.event_id === album))
      .filter((p) => words.every((w) => `${p.title} ${p.caption} ${JSON.stringify(p.tags || {})}`.toLowerCase().includes(w)))
      .sort((a, b) => (album === ALL ? String(b.taken_at || '').localeCompare(String(a.taken_at || '')) : 0) || (a.seq || 999) - (b.seq || 999))
      .slice(0, 300)
  }, [photos, album, q])
  const picked = chosen.map((id) => byId.get(id)).filter(Boolean)

  // Signed links for the thumbnails on show and the ones chosen.
  useEffect(() => {
    const keys = [...shown, ...picked].map((p) => fileKey(p, p.look, true))
    prepareFiles(keys).then((c) => c && setLinks((n) => n + 1)).catch(() => {})
  }, [shown, picked.length]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (id) => setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]))
  const albumName = (id) => events?.find((e) => e.id === id)?.name || ''
  const unchecked = picked.filter((p) => !p.cleared).length

  const thumb = (p) => fileUrl(fileKey(p, p.look, true))
  const footer = (
    <>
      <span className="mr-auto text-sm text-slate-600">{t('fpChosen', { n: picked.length })}{unchecked ? ` · ${t('fpUnchecked', { n: unchecked })}` : ''}</span>
      <button className="btn-secondary" disabled={saving} onClick={onClose}>{t('cancel')}</button>
      <button className="btn-primary" disabled={!picked.length || saving} onClick={() => onDone(picked.map((p) => p.id), byId)}><Check size={16} /> {saving ? t('fpSaving') : t('fpUse', { n: picked.length })}</button>
    </>
  )

  return (
    <>
      <Modal open={!step} onClose={() => !saving && onClose()} wide title={title || t('fpPickTitle')} subtitle={t('fpPickSub')} footer={footer}>
        {!events && !error && <Spinner />}
        {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        {events && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="min-w-[220px] flex-1">
                <Select value={album} onChange={setAlbum} options={[
                  { value: ALL, label: t('fpAllAlbums') },
                  ...albums.map((e) => ({ value: e.id, label: `${e.name} · ${day(e.event_date, lang)} (${counts[e.id]})` })),
                ]} />
              </div>
              <SearchInput value={q} onChange={setQ} placeholder={t('fpSearch')} className="min-w-[180px] flex-1" />
              <button type="button" className="btn-secondary" onClick={() => setStep('album')}><ImagePlus size={16} /> {t('fpFromDevice')}</button>
            </div>

            {album === ALL && !q.trim() && <p className="rounded-lg border border-dashed border-slate-300 px-3 py-6 text-center text-sm text-slate-400">{t('fpSearchHint')}</p>}
            {album !== ALL && !shown.length && !q.trim() && <p className="text-sm text-slate-400">{t('fpNoPhotos')}</p>}
            {!!q.trim() && !shown.length && <p className="text-sm text-slate-400">{t('phNoMatch')}</p>}
            <div className="grid max-h-[46vh] grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-5">
              {shown.map((p) => {
                const at = chosen.indexOf(p.id)
                return (
                  <button key={p.id} type="button" aria-pressed={at >= 0} onClick={() => toggle(p.id)} title={[p.title, album === ALL ? albumName(p.event_id) : ''].filter(Boolean).join(' · ')}
                    className={`relative aspect-square overflow-hidden rounded-lg border-2 bg-slate-100 text-left ${at >= 0 ? 'border-pra-blue' : 'border-transparent'}`}>
                    {thumb(p) && <img src={thumb(p)} alt={p.caption || ''} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
                    <span className="absolute inset-x-0 bottom-0 truncate bg-white/85 px-1 text-[10px] text-slate-600">{p.title || (album === ALL ? albumName(p.event_id) : p.code)}</span>
                    {!p.cleared && <span className="absolute left-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-100 text-amber-800" title={t('fbLockedHint')}><Lock size={11} /></span>}
                    <span className={`absolute right-1 top-1 flex h-6 min-w-[1.5rem] items-center justify-center rounded-full px-1 text-xs font-bold ${at >= 0 ? 'bg-pra-blue text-white' : 'bg-white/80 text-transparent'}`}>{at >= 0 ? at + 1 : <Check size={13} />}</span>
                  </button>
                )
              })}
            </div>

            {!!picked.length && (
              <div className="border-t border-slate-100 pt-3">
                <div className="label">{t('fpOrder')}</div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {picked.map((p, i) => (
                    <div key={p.id} className="relative h-20 w-20 flex-none overflow-hidden rounded-lg bg-slate-100">
                      {thumb(p) && <img src={thumb(p)} alt="" className="absolute inset-0 h-full w-full object-cover" />}
                      <span className="absolute left-1 top-1 chip bg-white/90 !px-1.5 text-[10px] text-slate-700">{i === 0 ? t('phLeads') : i + 1}</span>
                      <button type="button" className="absolute right-1 top-1 rounded-full bg-white/90 p-0.5 text-slate-600 hover:text-red-600" title={t('phTakeOut')} onClick={() => toggle(p.id)}><X size={12} /></button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {step === 'album' && (
        <AlbumChooser events={events || []} counts={counts} other title={t('acTitlePost')} onClose={() => setStep(null)} onNew={() => setStep('new')}
          onChoose={(ev) => { setEvents((es) => (es.some((e) => e.id === ev.id) ? es : [...es, ev])); setStep({ event: ev }) }} />
      )}
      <NewEventModal open={step === 'new'} onClose={() => setStep((s) => (s === 'new' ? 'album' : s))}
        onCreated={(ev) => { setEvents((es) => [...es, ev]); setStep({ event: ev }) }} />
      {step?.event && (
        <AddPhotos event={step.event} photos={photos.filter((p) => p.event_id === step.event.id)} startTab="device"
          onEvent={(fields) => setEvents((es) => es.map((e) => (e.id === step.event.id ? { ...e, ...fields } : e)))}
          onAdded={(rows) => { setPhotos((ps) => [...ps, ...rows]); setChosen((c) => [...c, ...rows.map((r) => r.id).filter((id) => id && !c.includes(id))]); setAlbum(step.event.id) }}
          onClose={() => setStep(null)} />
      )}
    </>
  )
}
