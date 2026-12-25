import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CheckCircle2, Hourglass, ImagePlus, Send, ShieldCheck, Sparkles, Star, UploadCloud } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { db } from '../../lib/db'
import { useToast } from '../../lib/toast'
import { Chip, Empty, Menu, PageHeader, Segmented, Spinner } from '../../components/ui'
import UploadEvent from '../../components/photos/UploadEvent'
import NewEvent, { NewEventModal } from '../../components/photos/NewEvent'
import AlbumChooser from '../../components/photos/AlbumChooser'
import AddPhotos from '../../components/photos/AddPhotos'
import PhotoPicker from '../../components/photos/PhotoPicker'
import PostsList from '../../components/photos/PostsList'
import { claudeState, readyToCheck } from '../../lib/photoRoutine'
import { fileKey, fileUrl, photoError, prepareFiles } from '../../lib/eventPhotos'
import { createLoosePost, isLoose } from '../../lib/posts'
import { useFileDrop } from '../../lib/fileDrop'

const VIEW_KEY = 'pra-photos-view'
// The weekly albums of the best class photos (made on the laptop by weekalbum.py) are
// marked in their notes; older uploads are known by their name.
const isClassWeek = (e) => e.notes?.kind === 'class-week' || /^class photos week of /i.test(e.name || '')

async function fetchRows() {
  try {
    const [events, photos, posts] = await Promise.all([db.photoEvents.list(), db.eventPhotos.list(), db.eventPosts.list()])
    const rows = events.map((e) => {
      const mine = photos.filter((p) => p.event_id === e.id && p.listed !== false).sort((a, b) => (a.seq || 999) - (b.seq || 999))
      return { event: e, photos: mine, lead: mine.find((p) => p.hero) || mine[0], posts: posts.filter((p) => p.event_id === e.id && p.status !== 'dropped') }
    }).sort((a, b) => String(b.event.event_date || '').localeCompare(String(a.event.event_date || '')))
    // Every post, for the Facebook posts view: its event (none for a post made from this page) and its first photo.
    const byRef = new Map(photos.flatMap((p) => [[p.id, p], [`${p.event_id}/${p.code}`, p]]))
    const postRows = posts.map((post) => {
      const refs = post.photo_codes || []
      const find = (ref) => byRef.get(isLoose(post) ? ref : `${post.event_id}/${ref}`)
      return { post, event: events.find((e) => e.id === post.event_id) || null, lead: refs.map(find).find((p) => p && p.listed !== false), count: refs.length }
    })
    const counts = photos.reduce((m, p) => { if (p.listed !== false) m[p.event_id] = (m[p.event_id] || 0) + 1; return m }, {})
    await prepareFiles([...rows.map((r) => r.lead), ...postRows.map((r) => r.lead)].filter(Boolean).map((p) => fileKey(p, p.look, true)))
    return { rows, postRows, counts, photos, error: '' }
  } catch (e) { return { rows: [], postRows: [], counts: {}, photos: [], error: photoError(e).message } }
}

// The list of albums, in two views: events (Mid-Autumn, the Showcase) and the weekly
// albums of the best class photos; and a third view of every Facebook post. Each card
// leads to the album's photos, description and draft posts.
// Add photos (8 December 2026) asks which album, then takes photos from this device or
// Google Drive; New Facebook post… makes a post from photos in any album (lib/posts.js).
export default function Photos() {
  const { t, lang } = useT()
  const toast = useToast()
  const navigate = useNavigate()
  const upload = useRef(null)
  const [state, setState] = useState(null)
  const [view, setViewState] = useState(() => { try { return localStorage.getItem(VIEW_KEY) || 'events' } catch { return 'events' } })
  const setView = (v) => { setViewState(v); try { localStorage.setItem(VIEW_KEY, v) } catch { /* ignore */ } }
  // Add photos: first the album ({ incoming } holds files dropped on the page), then the window for that album.
  const [choosing, setChoosing] = useState(null)
  const [making, setMaking] = useState(null) // New event… from the album chooser: { incoming }
  const [adding, setAdding] = useState(null) // { event, photos, incoming, added }
  const [picking, setPicking] = useState(false) // New Facebook post…
  const [saving, setSaving] = useState(false)
  const load = () => fetchRows().then(setState)
  useEffect(() => { let on = true; fetchRows().then((s) => on && setState(s)); return () => { on = false } }, [])
  const all = state?.rows
  const error = state?.error
  const weeks = all ? all.filter((r) => isClassWeek(r.event)) : []
  const events = all ? all.filter((r) => !isClassWeek(r.event)) : []
  const rows = view === 'weeks' ? weeks : events
  const livePosts = (state?.postRows || []).filter((r) => r.post.status !== 'dropped')
  const day = (d) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '')

  // Photos dragged onto the page: choose the album for them. An open Add photos window catches its own;
  // over the post's photo picker a drop is ignored (Add from this device is the way in there).
  const dragging = useFileDrop((files) => { if (!picking) setChoosing({ incoming: { files } }) }, !!all && !adding)

  const openAlbum = (event, incoming) => {
    setChoosing(null); setMaking(null)
    setAdding({ event, photos: (state?.photos || []).filter((p) => p.event_id === event.id), incoming })
  }
  const doneAdding = () => {
    const a = adding
    setAdding(null)
    if (a?.added) navigate(`/photos/${a.event.id}`)
  }
  const makePost = async (ids) => {
    setSaving(true)
    try {
      const date = new Date().toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB', { day: 'numeric', month: 'short' })
      const post = await createLoosePost({ photoIds: ids, title: t('fpTitleDefault', { date }) })
      navigate(`/photos/post/${post.id}`)
    } catch (e) { toast.error(photoError(e).message) } finally { setSaving(false) }
  }

  if (!all) return <Spinner />
  return (
    <div className="space-y-5">
      <PageHeader title={t('phTitle')} subtitle={t('phSubtitle')}>
        <button type="button" className="btn-primary" onClick={() => setChoosing({})}><ImagePlus size={16} /> {t('apAdd')}</button>
        <NewEvent />
        <button type="button" className="btn-secondary" onClick={() => setPicking(true)}><Send size={16} /> {t('fpNew')}</button>
        <Menu label="…" items={[{ label: t('phUploadLaptop'), hint: t('phUploadLaptopHint'), icon: UploadCloud, onClick: () => upload.current?.pick() }]} />
        <UploadEvent ref={upload} button={false} onDone={() => { toast(t('phLoaded')); load() }} />
      </PageHeader>
      <Segmented value={view} onChange={setView} options={[
        { value: 'events', label: t('phViewEvents', { n: events.length }) },
        { value: 'weeks', label: t('phViewWeeks', { n: weeks.length }) },
        { value: 'posts', label: t('fpView', { n: livePosts.length }) },
      ]} />
      {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {view === 'posts' && !error && <PostsList rows={state.postRows} onChanged={load} />}
      {!rows.length && !error && view === 'events' && <Empty text={t('phNone')}><p className="mt-1">{t('phNoneHint')}</p></Empty>}
      {!rows.length && !error && view === 'weeks' && <Empty text={t('phNoWeeks')}><p className="mt-1">{t('phNoWeeksHint')}</p></Empty>}
      {view !== 'posts' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map(({ event, photos, lead, posts }) => {
            const checked = photos.filter((p) => p.cleared).length
            const best = photos.reduce((m, p) => Math.max(m, Number(p.score) || 0), 0)
            return (
              <Link key={event.id} to={`/photos/${event.id}`} className="card group overflow-hidden transition-shadow hover:shadow-md">
                <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                  {!lead && <div className="absolute inset-0 flex items-center justify-center text-slate-300"><Hourglass size={40} /></div>}
                  {lead && fileUrl(fileKey(lead, lead.look, true)) && <img src={fileUrl(fileKey(lead, lead.look, true))} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: lead.focus ? `${lead.focus[0] * 100}% ${lead.focus[1] * 100}%` : undefined }} />}
                </div>
                <div className="space-y-2 p-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-800 group-hover:text-pra-blue">{event.name}</h2>
                    <p className="text-xs text-slate-500">{day(event.event_date)}{event.school_year ? ` · ${event.school_year}` : ''}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {!photos.length && <Chip tone="amber"><Hourglass size={12} className="mr-1" />{t('dpWaiting')}</Chip>}
                    {!!photos.length && <Chip>{t('phCountPhotos', { n: photos.length })}</Chip>}
                    {['asked', 'working'].includes(claudeState(event)) && <Chip tone="sky"><Sparkles size={12} className="mr-1" />{t('clChipOn')}</Chip>}
                    {readyToCheck(event, photos) && <Chip tone="green"><CheckCircle2 size={12} className="mr-1" />{t('clReady')}</Chip>}
                    {!!photos.length && <Chip tone={checked === photos.length ? 'green' : 'amber'}><ShieldCheck size={12} className="mr-1" />{t('phCountChecked', { n: checked, m: photos.length })}</Chip>}
                    {posts.some((p) => p.status === 'draft') && <Chip tone="sky">{t('phCountPosts', { n: posts.filter((p) => p.status === 'draft').length })}</Chip>}
                    {best > 0 && <Chip><Star size={12} className="mr-1" />{best}</Chip>}
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}

      {choosing && (
        <AlbumChooser events={all.map((r) => r.event)} counts={state.counts} onClose={() => setChoosing(null)}
          onNew={() => { setMaking({ incoming: choosing.incoming }); setChoosing(null) }} onChoose={(ev) => openAlbum(ev, choosing.incoming)} />
      )}
      <NewEventModal open={!!making} onClose={() => setMaking(null)} onCreated={(ev) => openAlbum(ev, making?.incoming)} />
      {adding && (
        <AddPhotos event={adding.event} photos={adding.photos} incoming={adding.incoming} onClose={doneAdding}
          onEvent={(fields) => setAdding((a) => ({ ...a, event: { ...a.event, ...fields } }))}
          onAdded={(added) => setAdding((a) => ({ ...a, photos: [...a.photos, ...added], added: true }))} />
      )}
      {picking && <PhotoPicker saving={saving} onClose={() => setPicking(false)} onDone={makePost} />}
      {dragging && !adding && !choosing && !picking && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-pra-blue/15 p-6">
          <div className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-pra-blue bg-white px-6 py-5 text-base font-semibold text-pra-blue shadow-lg"><UploadCloud size={22} /> {t('apDropAny')}</div>
        </div>
      )}
    </div>
  )
}

