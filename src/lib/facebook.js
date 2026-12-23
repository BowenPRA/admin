// Posting a draft from the Photos tab to PRA's Facebook Page, through the
// facebook-post Edge Function (supabase/functions/facebook-post). The Page key
// lives only there; this side cuts the photos to the post's shape and sends
// them one at a time, then asks for the post.

import { supabase, hasSupabase } from './supabaseClient.js'
import { db } from './db.js'
import { croppedBlob } from './eventPhotos.js'
import { isLoose, photoRef } from './posts.js'

const FN = 'facebook-post'
const deployHint = 'Posting to Facebook is not set up yet: the facebook-post function has not been deployed to Supabase. See supabase/functions/facebook-post/README.md.'
// The line dropped during a send. The function may have finished all the same, so nobody should post again without looking.
const lostHint = {
  photo: 'The connection to The Current\'s server dropped while the photos were being sent. Nothing was posted. Try again.',
  publish: 'The connection dropped before the answer came back, so the post may be on the Page already (or scheduled). Close this window, reload the page and look at the post here and on Facebook before trying again.',
  cancel: 'The connection dropped before the answer came back, so the post may or may not be off Facebook. Reload the page and look at it again.',
}
// A post with no event, sent to the function as it was before 8 December 2026, finds none of its photos.
const looseHint = 'Posts that belong to no one event need the facebook-post function deployed again (supabase/functions/facebook-post/README.md). Ask Claude or Bowen.'

// The earliest and latest Facebook allows for a scheduled post (10 minutes, 30 days), with a little room.
export const SCHEDULE_MIN_MS = 15 * 60 * 1000
export const SCHEDULE_MAX_MS = 29 * 24 * 60 * 60 * 1000

async function call(body, action = body.action) {
  if (!hasSupabase) throw new Error('Posting to Facebook works only in the online app, not in offline testing.')
  const { data, error } = await supabase.functions.invoke(FN, { body })
  if (!error) return data
  let msg = error.message
  try {
    const j = await error.context?.json()
    if (j?.error) msg = j.error
    else if (error.context?.status === 404) msg = deployHint
  } catch {
    // Only the first question ("status") can mean the function is not there: sending starts after it has answered.
    if (error.name === 'FunctionsFetchError') msg = lostHint[action] || deployHint
    else if (error.context?.status === 404) msg = deployHint
  }
  throw new Error(msg)
}

/** Is posting set up, and to which Page? @returns {Promise<{ ready: boolean, page?: { id, name, link } }>} */
export const facebookStatus = () => call({ action: 'status' })

/**
 * Sends the post's photos, then the post. `at` (a Date) schedules it instead of posting now.
 * The caption posted is the one saved in the database, so save it first.
 * @returns {Promise<object>} the fields the post row now has
 */
export async function postToFacebook(post, photos, { at = null, by = '' } = {}, step = () => {}) {
  try { return await send(post, photos, { at, by }, step) } catch (e) {
    if (isLoose(post) && /no longer in the album|is not in this post/.test(e.message)) throw new Error(`${looseHint} (${e.message})`, { cause: e })
    throw e
  }
}

async function send(post, photos, { at, by }, step) {
  const media = []
  for (const [i, p] of photos.entries()) {
    step({ done: i, total: photos.length })
    const blob = await croppedBlob(p, post.shape)
    const form = new FormData()
    form.append('action', 'photo')
    form.append('post_id', post.id)
    form.append('code', photoRef(post, p))
    if (at) form.append('scheduled', '1')
    form.append('file', blob, `${p.code}.jpg`)
    const r = await call(form, 'photo')
    media.push({ code: photoRef(post, p), id: r.id })
  }
  step({ done: photos.length, total: photos.length, publishing: true })
  return call({ action: 'publish', post_id: post.id, media, at: at ? Math.floor(at.getTime() / 1000) : null, by })
}

/** Takes a scheduled post off Facebook before it goes out. */
export const cancelScheduled = (post) => call({ action: 'cancel', post_id: post.id })

/** On Facebook and not out yet. */
export const isScheduled = (post) => !!post?.facebook?.scheduled_for && Date.parse(post.facebook.scheduled_for) > Date.now()

/**
 * Before a post is deleted: takes it off Facebook if it is still waiting there, or Facebook would
 * publish it anyway. The post is read again first, as another computer may have scheduled it since
 * this page was opened. `ask` is called when it is waiting; answering false stops everything.
 * @returns {Promise<{ off: boolean } | null>} off: it was waiting and is now a draft; null: stopped
 */
export async function takeOffFacebook(post, ask) {
  const now = (await db.eventPosts.list(post.event_id || undefined)).find((p) => p.id === post.id) || post
  if (!isScheduled(now)) return { off: false }
  if (!ask()) return null
  await cancelScheduled(now)
  return { off: true }
}

/** The posts waiting on Facebook that carry any of these photos, from every event and the ones with no event. */
export async function scheduledWith(photos) {
  const posts = (await db.eventPosts.list()).filter(isScheduled)
  return posts.filter((post) => photos.some((p) => (isLoose(post) || post.event_id === p.event_id) && (post.photo_codes || []).includes(photoRef(post, p))))
}

/**
 * When photos stop being checked or listed, or are removed: a post already waiting on Facebook
 * would still go out with them. `ask(posts)` answers whether to take those posts off Facebook,
 * and `onOff(post, fields)` is told of each one that has become a draft again.
 */
export async function pullScheduled(photos, ask, onOff = () => {}) {
  const waiting = await scheduledWith(photos)
  if (!waiting.length || !ask(waiting)) return
  for (const post of waiting) {
    await cancelScheduled(post)
    const fields = { facebook: null, status: 'draft', posted_at: null, posted_by: null }
    onOff(post, fields)
    await db.eventPosts.patch(post.id, fields) // written again here, in case the function could not save them
  }
}
