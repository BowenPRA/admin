import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, RotateCcw } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { db } from '../../lib/db'
import { useAuth } from '../../lib/AuthContext'
import { useToast } from '../../lib/toast'
import { PageHeader, Spinner } from '../../components/ui'
import { allKeys, photoError, prepareFiles } from '../../lib/eventPhotos'
import { cancelScheduled, isScheduled } from '../../lib/facebook'
import { todayISO as today } from '../../lib/money'
import PostCard from '../../components/photos/PostCard'
import PhotoPicker from '../../components/photos/PhotoPicker'
import PhotoViewer from '../../components/photos/PhotoViewer'

// A Facebook post that belongs to no one event (8 December 2026), on its own page: the same
// card as in an event's Facebook view, with its photos chosen from any album (lib/posts.js).
// A post of an event opened here is sent on to that event.
export default function PhotoPost() {
  const { id } = useParams()
  const { t } = useT()
  const toast = useToast()
  const navigate = useNavigate()
  const { displayName } = useAuth()
  const [post, setPost] = useState(null)
  const [photos, setPhotos] = useState([]) // the photos the post names, from any album
  const [events, setEvents] = useState([])
  const [error, setError] = useState('')
  const [picking, setPicking] = useState(false)
  const [opened, setOpened] = useState(null) // a photo's id, open full screen
  const [, setLinks] = useState(0)

  useEffect(() => {
    // Back from here goes to the list of posts.
    try { localStorage.setItem('pra-photos-view', 'posts') } catch { /* ignore */ }
    let off = false
    ;(async () => {
      try {
        const [posts, ps, evs] = await Promise.all([db.eventPosts.list(), db.eventPhotos.list(), db.photoEvents.list()])
        if (off) return
        const row = posts.find((p) => p.id === id)
        if (!row) { navigate('/photos', { replace: true }); return }
        if (row.event_id) { navigate(`/photos/${row.event_id}?view=facebook&post=${row.id}`, { replace: true }); return }
        const ids = new Set(row.photo_codes || [])
        const mine = ps.filter((p) => ids.has(p.id))
        setPost(row); setPhotos(mine); setEvents(evs)
        if (await prepareFiles(allKeys(mine)) && !off) setLinks((n) => n + 1)
      } catch (e) { if (!off) setError(photoError(e).message) }
    })()
    return () => { off = true }
  }, [id, navigate])

  const patchPost = useCallback(async (fields) => {
    const was = post
    setPost((p) => ({ ...p, ...fields }))
    try { await db.eventPosts.patch(was.id, fields); return true } catch (e) { setPost(was); toast.error(photoError(e).message); return false }
  }, [post, toast])
  const patchPhoto = async (photo, fields) => {
    setPhotos((ps) => ps.map((p) => (p.id === photo.id ? { ...p, ...fields } : p)))
    try { await db.eventPhotos.patch(photo.id, fields) } catch (e) {
      setPhotos((ps) => ps.map((p) => (p.id === photo.id ? photo : p)))
      toast.error(photoError(e).message)
    }
  }
  const setChecked = (photo, on) => patchPhoto(photo, on
    ? { cleared: true, cleared_by: displayName || '', cleared_on: today() }
    : { cleared: false, cleared_by: null, cleared_on: null, ...(photo.website?.want ? { website: { ...photo.website, want: false } } : {}) })

  // Deleting marks it "not used"; it is under Deleted posts in the Facebook posts view.
  // A post still waiting on Facebook is taken off there first, or Facebook would publish it anyway.
  const remove = async () => {
    if (isScheduled(post)) {
      if (!window.confirm(t('fbDeleteScheduledConfirm'))) return
      try { await cancelScheduled(post) } catch (e) { toast.error(t('fbDeleteStopped', { error: e.message })); return }
    }
    if (await patchPost({ status: 'dropped', ...(isScheduled(post) ? { facebook: null, posted_at: null, posted_by: null } : {}) })) {
      toast(t('fpDeleted'))
      navigate('/photos')
    }
  }
  const choose = async (ids, byId) => {
    if (await patchPost({ photo_codes: ids })) {
      const mine = ids.map((x) => byId.get(x)).filter(Boolean)
      setPhotos(mine)
      setPicking(false)
      if (await prepareFiles(allKeys(mine))) setLinks((n) => n + 1)
    }
  }

  if (error) return <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
  if (!post) return <Spinner />
  const order = (post.photo_codes || []).map((x) => photos.find((p) => p.id === x)).filter((p) => p && p.listed !== false)
  const at = order.findIndex((p) => p.id === opened)
  const open = at >= 0 ? order[at] : null
  const albums = [...new Set(order.map((p) => events.find((e) => e.id === p.event_id)?.name).filter(Boolean))]

  return (
    <div className="space-y-5">
      <Link to="/photos" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-pra-blue"><ArrowLeft size={15} /> {t('fpBack')}</Link>
      <PageHeader title={post.title || t('fpUntitled')} subtitle={albums.length ? t('fpFrom', { albums: albums.join(', ') }) : t('fpLoose')} />
      {post.status === 'dropped' && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span className="mr-auto">{t('fpIsDeleted')}</span>
          <button className="btn-secondary !py-1 text-xs" onClick={() => patchPost({ status: 'draft', posted_at: null, posted_by: null })}><RotateCcw size={14} /> {t('phPostRestore')}</button>
        </div>
      )}
      <PostCard event={null} post={post} photos={photos} onPatch={patchPost} onChanged={(fields) => setPost((p) => ({ ...p, ...fields }))}
        onOpenPhoto={setOpened} onRelist={(p) => patchPhoto(p, { listed: true })} onCheck={(p) => setChecked(p, true)}
        onChoosePhotos={() => setPicking(true)} onDelete={remove} />
      {picking && <PhotoPicker initial={post.photo_codes || []} title={t('fpPickAgain')} onClose={() => setPicking(false)} onDone={choose} />}
      {open && (
        <PhotoViewer photo={open} index={at} total={order.length} onClose={() => setOpened(null)}
          onPrev={at > 0 ? () => setOpened(order[at - 1].id) : null} onNext={at < order.length - 1 ? () => setOpened(order[at + 1].id) : null}
          onLook={(look) => open.look !== look && patchPhoto(open, { look })} onChecked={(on) => setChecked(open, on)} />
      )}
    </div>
  )
}
