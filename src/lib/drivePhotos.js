// Events made in the Photos tab, with their photos brought in straight from Google Drive
// (1 December 2026). Anyone with an office account can do it from their own computer: no
// laptop library, no package folder, no secret key.
//
//   New event…      the name, the date, who it was for, what happened, and the link of the
//                   Drive folder where teachers put their photos (components/photos/NewEvent.jsx).
//   Add photos      "From Google Drive" lists the pictures behind a folder link or photo links
//                   (8 December 2026: single photos too), and copies the ones ticked into the
//                   album as web-sized JPEGs (components/photos/DriveImport.jsx, addPhotos.js).
//                   Reading the folder again later brings in only the pictures not already there.
//
// Reading the pictures needs Google's "see your Drive files" permission (drive.readonly),
// asked for once per person by Google's own window. The Current only reads: it never
// changes, moves or shares anything on Drive.

import { db } from './db.js'
import { addPictures, sameFileIn } from './addPhotos.js'
import { todayISO } from './money.js'

export { nameText } from './addPhotos.js'

export const DRIVE_READ_SCOPE = 'https://www.googleapis.com/auth/drive.readonly'
const API = 'https://www.googleapis.com/drive/v3/files'
const MAX_DEPTH = 3 // folders inside the folder, for teachers who make one each
const FOLDER = 'application/vnd.google-apps.folder'

/** The Drive id in a folder link (or a bare id), or '' when there is none. */
export function folderIdFromLink(text) {
  const s = String(text || '').trim()
  const m = s.match(/\/folders\/([A-Za-z0-9_-]{10,})/) || s.match(/[?&]id=([A-Za-z0-9_-]{10,})/)
  if (m) return m[1]
  return /^[A-Za-z0-9_-]{20,}$/.test(s) ? s : ''
}
export const folderLink = (id) => (id ? `https://drive.google.com/drive/folders/${id}` : '')
/** True when the event's drive_folder is a link The Current can open (the laptop writes a path instead). */
export const hasFolderLink = (event) => !!folderIdFromLink(event?.drive_folder)

/**
 * Every Drive link (or bare id) in a piece of pasted text: folder links, photo links
 * ("…/file/d/<id>/view"), "open?id=" links. One per line, or with spaces between.
 * @returns {{ id: string, kind: 'folder'|'file'|'any' }[]}
 */
export function driveLinks(text) {
  const out = new Map()
  for (const word of String(text || '').split(/[\s,;]+/).filter(Boolean)) {
    const folder = word.match(/\/folders\/([A-Za-z0-9_-]{10,})/)
    const file = word.match(/\/(?:file\/)?d\/([A-Za-z0-9_-]{10,})/)
    const id = word.match(/[?&]id=([A-Za-z0-9_-]{10,})/)
    const bare = /^[A-Za-z0-9_-]{20,}$/.test(word) ? word : ''
    const found = folder ? { id: folder[1], kind: 'folder' } : file ? { id: file[1], kind: 'file' } : id ? { id: id[1], kind: 'any' } : bare ? { id: bare, kind: 'any' } : null
    if (found && !out.has(found.id)) out.set(found.id, found)
  }
  return [...out.values()]
}

const plain = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** "2026-12-11-christmas-concert": the date and the name, as the laptop names its events. */
export function eventSlug(date, name, taken = []) {
  const base = [date, plain(name)].filter(Boolean).join('-').slice(0, 70).replace(/-$/, '') || 'event'
  const used = new Set(taken)
  let slug = base
  for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`
  return slug
}

/** "2026-27" for any date from August 2026 to July 2027. */
export function schoolYearOf(date) {
  const [y, m] = String(date || '').split('-').map(Number)
  if (!y || !m) return ''
  const start = m >= 8 ? y : y - 1
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`
}

/** The new event's record. The photos come later, from the folder or this computer. */
export async function createEvent({ name, date, time, forWhom, description, folder, by, kind = 'event' }) {
  const events = await db.photoEvents.list()
  const id = folderIdFromLink(folder)
  const row = {
    slug: eventSlug(date, name, events.map((e) => e.slug)),
    name: name.trim(),
    event_date: date,
    school_year: schoolYearOf(date),
    drive_folder: id ? folderLink(id) : '',
    status: 'ready', // 'requested' means Claude has been asked (lib/photoRoutine.js); waiting for photos = no photos yet
    description: (description || '').trim(),
    notes: { kind, for: (forWhom || '').trim(), time: (time || '').trim(), made_in_tab: { by: by || '', on: todayISO() } },
  }
  return db.photoEvents.save(row)
}

// ---------------- Reading the links ----------------

/** Drive's answer, as a code the page turns into words: signin, no_access, drive_off, other. */
export class DrivePhotoError extends Error {
  constructor(code, detail = '') { super(detail || code); this.code = code; this.detail = detail }
}
function failure(status, text) {
  if (status === 401) return new DrivePhotoError('signin', text)
  if (status === 404) return new DrivePhotoError('no_access', text)
  if (status === 403 && /accessNotConfigured|SERVICE_DISABLED|has not been used|is disabled/i.test(text)) return new DrivePhotoError('drive_off', text)
  if (status === 403 && /insufficient|scope/i.test(text)) return new DrivePhotoError('signin', text)
  if (status === 403) return new DrivePhotoError('no_access', text)
  return new DrivePhotoError('other', text || `Google Drive answered ${status}`)
}

// EXIF writes "2026:11:26 11:39:28".
const exifIso = (t) => {
  const m = String(t || '').match(/^(\d{4})[:-](\d\d)[:-](\d\d)[ T](\d\d):(\d\d):(\d\d)/)
  return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}` : null
}

const FIELDS = 'id,name,mimeType,size,thumbnailLink,createdTime,imageMediaMetadata(width,height,time,rotation),videoMediaMetadata(durationMillis)'
const isPicture = (f) => /^image\//.test(f.mimeType) || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name)

function asPhoto(f, path) {
  const m = f.imageMediaMetadata || {}
  const turned = m.rotation === 1 || m.rotation === 3
  return {
    id: f.id, name: f.name, path: path.join(' / '), mime: f.mimeType, size: Number(f.size) || 0, thumb: f.thumbnailLink || '',
    width: turned ? m.height : m.width, height: turned ? m.width : m.height, taken_at: exifIso(m.time) || null, created: f.createdTime || '',
  }
}

/**
 * Every picture behind the links: in each folder and the folders inside it, and each photo linked on its own.
 * @param {{ id: string }[]} links from driveLinks()
 * @returns {Promise<{ folders: {id, name}[], photos: object[], videos: number, other: number, notPhotos: string[] }>}
 *   photos: { id, name, path, mime, size, thumb, width, height, taken_at }, oldest first
 */
export async function listDrivePhotos(token, links, { fetchFn = (...a) => fetch(...a) } = {}) {
  const call = async (url) => {
    const r = await fetchFn(url, { headers: { Authorization: `Bearer ${token}` } })
    const text = r.ok ? '' : await r.text().catch(() => '')
    if (!r.ok) throw failure(r.status, text)
    return r.json()
  }
  const photos = new Map()
  const folders = []
  const notPhotos = []
  let videos = 0
  let other = 0
  const walk = async (id, path, depth) => {
    let pageToken = ''
    do {
      const params = new URLSearchParams({ q: `'${id}' in parents and trashed = false`, fields: `nextPageToken,files(${FIELDS})`, pageSize: '1000', supportsAllDrives: 'true', includeItemsFromAllDrives: 'true', corpora: 'allDrives' })
      if (pageToken) params.set('pageToken', pageToken)
      const page = await call(`${API}?${params}`)
      for (const f of page.files || []) {
        if (f.mimeType === FOLDER) {
          if (depth < MAX_DEPTH) await walk(f.id, [...path, f.name], depth + 1)
        } else if (isPicture(f)) {
          if (!photos.has(f.id)) photos.set(f.id, asPhoto(f, path))
        } else if (/^video\//.test(f.mimeType)) videos++
        else other++
      }
      pageToken = page.nextPageToken || ''
    } while (pageToken)
  }
  for (const link of links) {
    const meta = await call(`${API}/${encodeURIComponent(link.id)}?${new URLSearchParams({ fields: FIELDS, supportsAllDrives: 'true' })}`)
    if (meta.mimeType === FOLDER) {
      folders.push({ id: meta.id, name: meta.name })
      await walk(meta.id, [], 0)
    } else if (isPicture(meta)) {
      if (!photos.has(meta.id)) photos.set(meta.id, asPhoto(meta, []))
    } else if (/^video\//.test(meta.mimeType)) videos++
    else notPhotos.push(meta.name)
  }
  const list = [...photos.values()].sort((a, b) => String(a.taken_at || a.created).localeCompare(String(b.taken_at || b.created)) || a.name.localeCompare(b.name))
  return { folders, photos: list, videos, other, notPhotos }
}

/**
 * Is this Drive picture already in the event? By its Drive id; by its name and size for a copy or
 * a photo that came from a computer; or by its name alone for photos the laptop sent. A name alone
 * is not enough for the others: two teachers' phones both have an IMG_0001.HEIC.
 */
export function alreadyIn(photos) {
  const ids = new Set(photos.map((p) => p.tags?.drive_id).filter(Boolean))
  const names = new Set(photos.filter((p) => !p.tags?.drive_id && !p.tags?.file_size).map((p) => (p.original_name || '').toLowerCase()).filter(Boolean))
  const sameFile = sameFileIn(photos)
  return (f) => ids.has(f.id) || names.has(f.name.toLowerCase()) || (!!f.size && sameFile(f))
}

// ---------------- Bringing them in ----------------

async function download(token, id, fetchFn) {
  const r = await fetchFn(`${API}/${encodeURIComponent(id)}?alt=media&supportsAllDrives=true`, { headers: { Authorization: `Bearer ${token}` } })
  if (!r.ok) throw failure(r.status, await r.text().catch(() => ''))
  return r.blob()
}

/**
 * Copies the chosen Drive pictures into the event (addPictures in addPhotos.js does the work).
 * A lost sign-in or Drive switched off stops the whole job (`stopped` in the answer); any other problem leaves out that picture.
 */
export function bringIn({ token, event, files, step = () => {}, fetchFn = (...a) => fetch(...a) }) {
  return addPictures({
    event, step,
    items: files.map((f) => ({
      name: f.name, size: f.size, taken_at: f.taken_at || null,
      read: () => download(token, f.id, fetchFn),
      tags: { drive_id: f.id, ...(f.path ? { drive_path: f.path } : {}) },
    })),
    stop: (e) => e instanceof DrivePhotoError && (e.code === 'signin' || e.code === 'drive_off'),
  })
}
