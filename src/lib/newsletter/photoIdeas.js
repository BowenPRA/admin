// "Suggest photos" (23 December 2026). With the tick in the Ask Claude window, the newsletter
// routine looks at that week's checked photos from the Photos tab and suggests a cover, photos for
// the sections (each beside the small heading it shows) and sets of photos. They wait in
//   issue.settings.photo_ideas  { on, ideas: [{ id, kind: cover | section | set, part, after, icon,
//     heading { en, vi }, photos: [{ photo, at, focus, alt { en, vi } }], why { en, vi }, outcome }] }
// (photo = the album photo's id) until someone presses "Use these" or "Keep mine". Only then are
// the photos copied into the issue, by the person's browser. The database refuses an album photo
// that is not checked against the no-photo list or was delisted, whoever adds it
// (supabase/updates-2026-12-03-newsletter-claude.sql, section 7).

import { supabase, hasSupabase } from '../supabaseClient.js'
import { db } from '../db.js'
import { fileKey, fileUrl, prepareFiles } from '../eventPhotos.js'
import { PART_TYPES } from './constants.js'
import { addDays } from './dates.js'
import { enSnapshot, sortParts } from './payload.js'
import { positionBetween } from './newIssue.js'
import { addPhoto } from './photos.js'

/** An album's focus point ([0.48, 0.36], of the photo) as the newsletter keeps it: "48% 36%", or null. */
export const focusOf = (f) => (Array.isArray(f) && f.length === 2 && f.every((x) => Number.isFinite(Number(x))) ? `${Math.round(f[0] * 100)}% ${Math.round(f[1] * 100)}%` : null)

/** How far back the photos for an issue go, in days (as adm_newsletter_pool). */
const DAYS = 13

/**
 * The photos an issue may use: checked against the no-photo list, listed, from the albums of the
 * two weeks before its Friday. Returns [{ id, date, … }] (date = the album's).
 */
export async function weekPhotos(issue) {
  if (!hasSupabase) {
    const events = (await db.photoEvents.list()).filter(inWindow(issue))
    const rows = await Promise.all(events.map(async (e) => (await db.eventPhotos.list(e.id)).map((p) => ({ ...p, date: e.event_date }))))
    return rows.flat().filter((p) => p.cleared && p.listed !== false)
  }
  const { data, error } = await supabase.rpc('adm_newsletter_photo_pool', { p_issue: issue.id })
  if (error) {
    if (/adm_newsletter_photo_pool/i.test(error.message || '') && /does not exist|could not find|schema cache/i.test(error.message)) throw new Error('Suggest photos is not set up in the database yet: run supabase/updates-2026-12-03-newsletter-claude.sql again in Supabase, then reload.')
    throw new Error(error.message || String(error))
  }
  return data || []
}

/** Those of the issue's own week (an album that began in the seven days up to its Friday): the others have mostly been in the newsletter before. */
export const ownWeek = (issue, list) => list.filter((p) => p.date >= addDays(issue.issue_date, -6))

/** Claude's photo suggestions for this issue, and those nobody has answered yet. */
export const ideasOf = (issue) => (Array.isArray(issue?.settings?.photo_ideas?.ideas) ? issue.settings.photo_ideas.ideas : [])
export const openIdeas = (issue) => (issue?.status === 'published' ? [] : ideasOf(issue).filter((x) => x && !x.outcome && Array.isArray(x.photos)))

/** The album photos an issue shows already: ids of the Photos tab. */
export const albumPhotosIn = (issue, parts) => new Set([issue?.settings?.cover, ...(parts || []).flatMap((p) => p.data?.photos || [])].map((p) => p?.album_photo).filter(Boolean))

const inWindow = (issue) => (e) => e.event_date && e.event_date <= issue.issue_date && e.event_date >= addDays(issue.issue_date, -DAYS)

/** The suggested photos as the Photos tab has them now, with their album: Map id -> { photo, event }. One that was unchecked or delisted since is not in it. */
export async function loadIdeaPhotos(issue, ideas) {
  const want = new Set(ideas.flatMap((x) => x.photos.map((p) => p.photo)))
  const events = (await db.photoEvents.list()).filter(inWindow(issue))
  const out = new Map()
  await Promise.all(events.map(async (event) => {
    for (const photo of await db.eventPhotos.list(event.id)) if (want.has(photo.id) && photo.cleared && photo.listed !== false) out.set(photo.id, { photo, event })
  }))
  await prepareFiles([...out.values()].map((x) => fileKey(x.photo, x.photo.look, true))).catch(() => {})
  return out
}

/**
 * Copies an album photo into an issue and returns it as a part (or the cover) holds it: already
 * checked, with its caption, the album's focus point and the album photo it came from.
 */
export async function fromAlbum(issueId, photo, event, { by = '', at = '', focus = null, alt = {} } = {}) {
  const key = fileKey(photo)
  if (!/^https?:/.test(key)) await prepareFiles([key])
  const src = fileUrl(key)
  if (!src) throw new Error('That photo could not be loaded from the Photos tab.')
  return addPhoto(issueId, src, {
    by,
    extra: {
      source: 'album', album: event?.slug || '', album_photo: photo.id, en: photo.caption || alt.en || '', vi: alt.vi || '',
      focus: focus || focusOf(photo.focus), ...(at ? { at } : {}),
      cleared: true, cleared_by: photo.cleared_by || '', cleared_on: photo.cleared_on || '',
    },
  })
}

/** Where a new set of photos goes: after the part Claude named, or just before the closing. */
export function setPosition(parts, after) {
  const list = sortParts(parts).filter((p) => p.type !== 'closing')
  const i = after ? list.findIndex((p) => p.id === after) : -1
  const k = i >= 0 ? i : list.length - 1
  const closing = sortParts(parts).find((p) => p.type === 'closing')
  return positionBetween(list[k]?.position ?? null, list[k + 1]?.position ?? closing?.position ?? null)
}

/** How many more photos a section takes. */
export const roomIn = (part) => Math.max(0, (PART_TYPES[part?.type]?.photos || 0) - (part?.data?.photos || []).length)

/** The data of a new Photos part from a suggested set; its Vietnamese heading is marked as Claude's until read. */
export function setPart(idea, photos) {
  const en = { heading: idea.heading?.en || '' }, vi = { heading: idea.heading?.vi || '' }
  const data = { icon: idea.icon || 'camera', en, vi, photos }
  data.vi_from = enSnapshot({ type: 'photos', data })
  if (vi.heading) data.claude = { vi: { on: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'), text: { ...vi }, items: {}, words: {}, photos: {}, read: null } }
  return data
}

/** photo_ideas with one suggestion answered: { used: true } or { kept: true }. */
export const answered = (saved, id, outcome) => ({ ...saved, ideas: (saved?.ideas || []).map((x) => (x.id === id ? { ...x, outcome } : x)) })
