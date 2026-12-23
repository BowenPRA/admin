// Facebook posts not tied to one event (8 December 2026): the Photos tab's "New Facebook
// post…" button. Such a post is a row of adm_event_posts with no event_id, and its photos
// can come from any album, so its photo_codes hold the photos' ids (adm_event_photos.id)
// instead of their codes, which are only unique inside one album. A post of an event keeps
// its codes, as before. The facebook-post function reads both
// (supabase/updates-2026-12-08-loose-posts.sql).

import { db } from './db.js'
import { createEvent, schoolYearOf } from './drivePhotos.js'
import { todayISO } from './money.js'

/** A post made from the Photos page rather than inside one event. */
export const isLoose = (post) => !!post && !post.event_id

/** How the post names one of its photos: the photo's code in an event's post, its id in a loose one. */
export const photoRef = (post, photo) => (isLoose(post) ? photo?.id : photo?.code)

/** Where a post stands: draft, scheduled (on Facebook, not out yet), posted or dropped. */
export function postState(post) {
  if (post?.status === 'dropped') return 'dropped'
  const at = Date.parse(post?.facebook?.scheduled_for || '')
  if (post?.facebook?.post_id && at > Date.now()) return 'scheduled'
  return post?.status === 'posted' ? 'posted' : 'draft'
}

/**
 * What Restore writes on a deleted post: posted again if it had gone out (or is on Facebook), else a
 * draft. As a draft, a post that is already public would invite someone to post it a second time.
 */
export const restored = (post) => ({ status: post.posted_at || post.facebook?.post_id ? 'posted' : 'draft' })

/** A new draft post with these photos (their ids, in order). */
export async function createLoosePost({ photoIds, title }) {
  const loose = (await db.eventPosts.list()).filter(isLoose)
  const seq = loose.reduce((n, p) => Math.max(n, Number(p.seq) || 0), 0) + 1
  return db.eventPosts.save({
    event_id: null, kind: 'office', seq, title: title || '', caption: '', photo_codes: photoIds,
    other_first_lines: [], shape: '4:5', status: 'draft', results: {},
  })
}

/** "Other photos 2026-27": the album for photos that belong to no event. */
export const otherAlbumName = (date = todayISO()) => `Other photos ${schoolYearOf(date)}`
export const isOtherAlbum = (event) => event?.notes?.kind === 'other'

/** This year's "Other photos" album, made the first time it is needed. */
export async function otherAlbum({ by = '', date = todayISO() } = {}) {
  const year = schoolYearOf(date)
  const had = (await db.photoEvents.list()).find((e) => isOtherAlbum(e) && e.school_year === year)
  return had || createEvent({ name: otherAlbumName(date), date, by, kind: 'other', description: 'Photos that belong to no one event, added for a Facebook post or kept for later.' })
}
