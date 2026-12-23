import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarClock, Check, FileText, RotateCcw, Trash2 } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { db } from '../../lib/db'
import { useToast } from '../../lib/toast'
import { Chip, Empty, Segmented } from '../ui'
import { fileKey, fileUrl, photoError } from '../../lib/eventPhotos'
import { takeOffFacebook } from '../../lib/facebook'
import { isLoose, postState, restored } from '../../lib/posts'

const when = (iso, lang) => (iso ? new Date(iso).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '')
const dayOf = (iso, lang) => (iso ? new Date(iso).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '')

/**
 * The Photos page's "Facebook posts" view (8 December 2026): every post, from every event
 * and the ones that belong to no event, with where each stands. A row opens the post: an
 * event's in that event's Facebook view, one with no event on its own page.
 *   rows  { post, event, lead, count } for every post
 */
export default function PostsList({ rows, onChanged }) {
  const { t, lang } = useT()
  const toast = useToast()
  const [show, setShow] = useState('all')
  const live = rows.filter((r) => postState(r.post) !== 'dropped')
  const dropped = rows.filter((r) => postState(r.post) === 'dropped' && isLoose(r.post))
  const n = (s) => live.filter((r) => postState(r.post) === s).length
  const shown = live.filter((r) => show === 'all' || postState(r.post) === show).sort((a, b) => {
    const rank = (r) => ({ draft: 0, scheduled: 1, posted: 2 }[postState(r.post)])
    const at = (r) => (postState(r.post) === 'draft' ? r.post.updated_at || r.post.created_at : r.post.posted_at || r.post.facebook?.scheduled_for) || ''
    return rank(a) - rank(b) || String(at(b)).localeCompare(String(at(a)))
  })
  const href = (post) => (isLoose(post) ? `/photos/post/${post.id}` : `/photos/${post.event_id}?view=facebook&post=${post.id}`)

  const restore = async (post) => {
    try { await db.eventPosts.patch(post.id, restored(post)); onChanged() } catch (e) { toast.error(photoError(e).message) }
  }
  const forGood = async (post) => {
    if (!window.confirm(t('phPostForGoodConfirm', { title: post.title || t('fpUntitled') }))) return
    // One still waiting on Facebook is taken off there first, or Facebook would publish it with no record here.
    try { if (!(await takeOffFacebook(post, () => window.confirm(t('fbDeleteScheduledConfirm'))))) return } catch (e) { toast.error(t('fbDeleteStopped', { error: e.message })); return }
    try { await db.eventPosts.remove(post.id); onChanged() } catch (e) { toast.error(photoError(e).message) }
  }

  return (
    <div className="space-y-4">
      <Segmented value={show} onChange={setShow} options={[
        { value: 'all', label: t('fpShowAll', { n: live.length }) }, { value: 'draft', label: t('fpShowDrafts', { n: n('draft') }) },
        { value: 'scheduled', label: t('fpShowScheduled', { n: n('scheduled') }) }, { value: 'posted', label: t('fpShowPosted', { n: n('posted') }) },
      ]} />
      {!shown.length && <Empty text={live.length ? t('fpNoneHere') : t('fpNone')} />}
      <div className="card divide-y divide-slate-100 overflow-hidden">
        {shown.map(({ post, event, lead, count }) => {
          const state = postState(post)
          const src = lead && fileUrl(fileKey(lead, lead.look, true))
          return (
            <Link key={post.id} to={href(post)} className="flex items-center gap-3 px-3 py-2.5 hover:bg-slate-50">
              <div className="relative h-14 w-14 flex-none overflow-hidden rounded-lg bg-slate-100">
                {src ? <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <FileText size={20} className="absolute inset-0 m-auto text-slate-300" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-slate-800">{post.title || (post.caption || '').split('\n')[0] || t('fpUntitled')}</div>
                <div className="truncate text-xs text-slate-500">{[event ? event.name : t('fpLoose'), t('phCountPhotos', { n: count })].join(' · ')}</div>
                {post.title && post.caption && <div className="truncate text-xs text-slate-400">{post.caption.split('\n')[0]}</div>}
              </div>
              {state === 'draft' && <Chip>{t('phPostDraft')}</Chip>}
              {state === 'scheduled' && <Chip tone="sky"><CalendarClock size={12} className="mr-1" />{t('fpScheduledFor', { date: when(post.facebook.scheduled_for, lang) })}</Chip>}
              {state === 'posted' && <Chip tone="green"><Check size={12} className="mr-1" />{t('fpPostedOn', { date: dayOf(post.posted_at, lang) })}</Chip>}
            </Link>
          )
        })}
      </div>
      {!!dropped.length && (
        <details className="card p-4">
          <summary className="cursor-pointer text-sm font-bold text-slate-700">{t('phPostsDeleted', { n: dropped.length })}</summary>
          <ul className="mt-3 divide-y divide-slate-100">
            {dropped.map(({ post }) => (
              <li key={post.id} className="flex flex-wrap items-center gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-slate-700">{post.title || t('fpUntitled')}</div>
                  <div className="truncate text-xs text-slate-500">{(post.caption || '').split('\n')[0]}</div>
                </div>
                <button className="btn-secondary !py-1 text-xs" onClick={() => restore(post)}><RotateCcw size={14} /> {t('phPostRestore')}</button>
                <button className="btn-ghost !py-1 text-xs text-red-600 hover:bg-red-50" onClick={() => forGood(post)}><Trash2 size={14} /> {t('phPostForGood')}</button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}
