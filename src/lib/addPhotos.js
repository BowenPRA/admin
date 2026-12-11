// Adding photos to an album from the Photos tab (8 December 2026), from either place:
//
//   this computer or phone   the files chosen or dragged in (components/photos/DeviceImport.jsx)
//   Google Drive             a folder link or photo links (drivePhotos.js, DriveImport.jsx)
//
// Both end in addPictures(): each picture is turned the right way up, made a 2000-pixel
// JPEG and a thumbnail, put in the private bucket (adm-event-photos) with one look,
// "original", and given a record that is not yet checked against the no-photo list.

import { supabase, hasSupabase } from './supabaseClient.js'
import { db } from './db.js'
import { offlinePictures, photoError } from './eventPhotos.js'

const BUCKET = 'adm-event-photos'
const FULL_PX = 2000 // the long side, as the laptop's packages
const THUMB_PX = 640

// iPhone pictures (HEIC) are turned into JPEG with heic-to, fetched only when one is met.
// The same steps as loadPicture in studentPhoto.js, kept here so the two features stand alone.
async function looksHeic(blob) {
  if (/image\/hei[cf]/i.test(blob.type || '')) return true
  const text = String.fromCharCode(...new Uint8Array(await blob.slice(0, 12).arrayBuffer()))
  return text.slice(4, 8) === 'ftyp' && /^(heic|heix|hevc|hevx|heim|heis|mif1|msf1)/.test(text.slice(8, 12))
}
/** A picture ready to draw, turned the right way up. */
async function loadPicture(blob) {
  try { return await createImageBitmap(blob) } catch (e) {
    if (!(await looksHeic(blob))) throw new Error('This picture could not be read.', { cause: e })
  }
  const { heicTo } = await import('heic-to')
  return createImageBitmap(await heicTo({ blob, type: 'image/jpeg', quality: 0.92 }))
}

function jpeg(bitmap, longSide, quality) {
  const scale = Math.min(1, longSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve({ blob: b, width: canvas.width, height: canvas.height }) : reject(new Error('A picture could not be prepared.'))), 'image/jpeg', quality))
}

// Offline there is no Storage: the pictures are kept in this tab only, until it is reloaded.
async function store(key, blob) {
  if (!hasSupabase) { offlinePictures.set(key, URL.createObjectURL(blob)); return }
  const { error } = await supabase.storage.from(BUCKET).upload(key, blob, { upsert: true, contentType: 'image/jpeg', cacheControl: '3600' })
  if (error) throw photoError(error)
}

const codeNumber = (code) => Number(String(code || '').replace(/^p/, '')) || 0

/** A file The Current can take as a photo: JPEG, PNG, WebP or an iPhone HEIC. */
export const isPictureFile = (f) => /^image\/(jpe?g|png|webp|hei[cf])$/i.test(f?.type || '') || /\.(jpe?g|png|webp|heic|heif)$/i.test(f?.name || '')

/** Is this file from the computer already in the album? The same name and the same size. */
export function sameFileIn(photos) {
  const had = new Set(photos.filter((p) => p.tags?.file_size).map((p) => `${String(p.original_name || '').toLowerCase()}|${p.tags.file_size}`))
  return (f) => had.has(`${String(f.name || '').toLowerCase()}|${f.size}`)
}

// The library on the laptop names the pictures it has judged on the drive
// "Thanksgiving 014 celebration - a family standing with their gift basket at a table [6.0].HEIC".
// Such a name gives a caption and a score; a camera's own name ("IMG_4021.HEIC") gives nothing.
export function nameText(name) {
  const m = String(name || '').match(/^.+? \d{3} [^-]+? - (.+?)(?: \[(\d+(?:\.\d)?)\])?\.\w+$/)
  if (!m) return { caption: '', score: null }
  const caption = m[1].trim().replace(/^./, (c) => c.toUpperCase())
  const score = m[2] != null ? Math.min(10, Math.max(0, Number(m[2]))) : null
  return { caption, score }
}

/**
 * Puts pictures into the album: a 2000-pixel JPEG and a thumbnail of each in Storage, then one
 * record per photo, not yet checked against the no-photo list. The first becomes the cover
 * when the album has none.
 *   items  { name, size, read: () => Promise<Blob>, taken_at?, tags? }, in album order
 *   step   called with { done, total } as it goes
 *   stop   says whether an error ends the whole job (Drive sign-in) rather than one picture
 * @returns {Promise<{ added: object[], failed: { name: string, why: string }[] }>}
 */
export async function addPictures({ event, items, step = () => {}, atOnce = 3, stop = () => false }) {
  const before = await db.eventPhotos.list(event.id)
  let next = before.reduce((n, p) => Math.max(n, codeNumber(p.code)), 0) + 1
  let seq = before.reduce((n, p) => Math.max(n, Number(p.seq) || 0), 0) + 1
  const hasHero = before.some((p) => p.hero && p.listed !== false)
  const jobs = items.map((item) => ({ item, code: `p${String(next++).padStart(4, '0')}`, seq: seq++ }))
  const rows = []
  const failed = []
  let done = 0
  step({ done, total: jobs.length })

  const queue = [...jobs]
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const { item, code } = job
      try {
        const bitmap = await loadPicture(await item.read())
        const full = await jpeg(bitmap, FULL_PX, 0.88)
        const thumb = await jpeg(bitmap, THUMB_PX, 0.82)
        bitmap.close?.()
        const files = { original: `${event.slug}/${code}-original.jpg`, original_thumb: `${event.slug}/${code}-original_thumb.jpg` }
        await store(files.original, full.blob)
        await store(files.original_thumb, thumb.blob)
        const text = nameText(item.name)
        rows.push({
          event_id: event.id, code, seq: job.seq, hero: false,
          title: '', caption: text.caption, score: text.score, score_parts: {}, judge_note: '',
          tags: { year: event.school_year ? [event.school_year] : [], event: [event.name], kind: 'Photo', ...(item.size ? { file_size: item.size } : {}), ...(item.tags || {}) },
          privacy_flags: [], privacy_note: '', look: 'original', files, focus: null,
          width: full.width, height: full.height, original_name: item.name, taken_at: item.taken_at || null,
          listed: true, cleared: false, cleared_by: null,
        })
      } catch (e) {
        if (stop(e)) { queue.length = 0; throw e }
        failed.push({ name: item.name, why: e?.message || String(e) })
      }
      step({ done: ++done, total: jobs.length })
    }
  }
  await Promise.all(Array.from({ length: Math.min(atOnce, jobs.length) }, worker))

  rows.sort((a, b) => a.seq - b.seq)
  if (!hasHero && rows.length) rows[0].hero = true
  const saved = rows.length ? await db.eventPhotos.saveMany(rows) : []
  return { added: Array.isArray(saved) && saved.length ? saved : rows, failed }
}

/** Files chosen on this computer or phone, into the album. Two at a time, which a phone can manage. */
export const addFromDevice = ({ event, files, step }) => addPictures({
  event, step, atOnce: 2,
  items: files.map((file) => ({ name: file.name, size: file.size, read: async () => file })),
})
