import { db, dbMode } from './db'

// Student photos framed on the face (25 November 2026). A photo is not stored whole: the
// office clicks the face in the framing window (components/students/PhotoFramer.jsx) and
// the square around it, cut from the full-size picture, becomes the photo. Every avatar,
// register, class list, report PDF and the Excel list then shows the face as it is.
//
// `photo_from` on the student (supabase/updates-2026-11-25-photo-from.sql) says
// where the photo came from:
//   auto:<path>  taken by itself from the website form's photo (fillFormPhotos), not framed by anyone
//   form:<path>  a website form's photo, framed by the office
//   file         a picture from the computer, or a photo framed again
//   removed      the office took the photo off
// Any value means a person or the fill has dealt with this student's photo, so the fill
// never puts a form photo back.

export const PHOTO_PX = 360 // the saved square, as before (StudentModal used resizeImage at 360)
const MIN_PX = 120

/** HEIC/HEIF by name (iPhone pictures sent from a browser that could not read them). */
export const isHeicName = (name) => /\.(heic|heif)$/i.test(name || '')

// HEIF files start with an "ftyp" box naming the brand. AVIF is HEIF too, but browsers read it.
async function looksHeic(blob) {
  if (/image\/hei[cf]/i.test(blob.type || '')) return true
  const head = new Uint8Array(await blob.slice(0, 12).arrayBuffer())
  const text = String.fromCharCode(...head)
  return text.slice(4, 8) === 'ftyp' && /^(heic|heix|hevc|hevx|heim|heis|mif1|msf1)/.test(text.slice(8, 12))
}

// The HEIC reader (heic-to, about 3 MB) is fetched only when such a file is met.
async function heicToJpeg(blob) {
  const { heicTo } = await import('heic-to')
  return heicTo({ blob, type: 'image/jpeg', quality: 0.92 })
}

async function toBlob(source) {
  if (source instanceof Blob) return source
  const res = await fetch(source)
  if (!res.ok) throw new Error(`The picture could not be read (${res.status}).`)
  return res.blob()
}

/**
 * A picture (a File or Blob, a data URL or a signed link) ready to draw: an ImageBitmap
 * turned the right way up. HEIC pictures are turned into JPEG first.
 */
export async function loadPicture(source) {
  let blob = await toBlob(source)
  try { return await createImageBitmap(blob) } catch (e) {
    if (!(await looksHeic(blob))) throw new Error('This picture could not be read.', { cause: e })
  }
  blob = await heicToJpeg(blob)
  return createImageBitmap(blob)
}

/** A link the browser can show for a picture: HEIC turned into JPEG, anything else as it is. */
export async function viewableUrl(url, name) {
  if (!isHeicName(name)) return url
  const blob = await toBlob(url)
  return URL.createObjectURL(await looksHeic(blob) ? await heicToJpeg(blob) : blob)
}

/** Keeps a square frame { x, y, size } (centre and side, in picture pixels) inside the picture. */
export function clampFrame(frame, w, h) {
  const size = Math.max(Math.min(frame.size, w, h), Math.min(w, h, 24))
  const half = size / 2
  return { size, x: Math.min(Math.max(frame.x, half), w - half), y: Math.min(Math.max(frame.y, half), h - half) }
}

/**
 * The frame used when nobody has clicked: the largest square, a little above the middle of a
 * tall picture, where faces sit (as the Excel list's thumbnails do), and in the middle of a wide one.
 */
export function defaultFrame(w, h) {
  const size = Math.min(w, h)
  return clampFrame({ size, x: w / 2, y: h > w ? size / 2 + (h - size) / 3 : h / 2 }, w, h)
}

/** The square inside `frame`, as the JPEG data URL saved on the student. */
export function cropToDataUrl(picture, frame) {
  const f = clampFrame(frame, picture.width, picture.height)
  const out = Math.round(Math.min(PHOTO_PX, Math.max(MIN_PX, f.size)))
  const c = document.createElement('canvas')
  c.width = c.height = out
  const g = c.getContext('2d')
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, out, out)
  g.imageSmoothingQuality = 'high'
  g.drawImage(picture, f.x - f.size / 2, f.y - f.size / 2, f.size, f.size, 0, 0, out, out)
  return c.toDataURL('image/jpeg', 0.86)
}

/** Whether a website form file can become a photo: the form's photo, as a picture (not a PDF). */
export const formPhotoFile = (files) => (files || []).find((f) => f?.kind === 'photo' && f.path && !/\.pdf$/i.test(f.name || f.path))

/**
 * Students whose photo the fill may take from their website form: no photo yet, nothing in
 * `photo_from`. Until the SQL file has run, the column does not come back with the rows and
 * nothing is filled (without it a photo the office removed would come back).
 */
export function formPhotoCandidates(students) {
  const ready = dbMode === 'local' || (students || []).some((s) => 'photo_from' in s)
  return ready ? (students || []).filter((s) => s.id && !s.photo && !s.photo_from) : []
}

const failed = new Set() // form files that could not be read, not tried again in this tab
let running = null

/**
 * Gives students with no photo the photo sent with their website form, framed a little above
 * the middle (see defaultFrame), with photo_from 'auto:<path>' so the student window asks the
 * office to check the framing. Runs in an office account's browser (DataContext): only office
 * accounts can read the forms' files. A photo already there is never replaced.
 * @returns {Promise<number>} how many photos were added
 */
export function fillFormPhotos(students) {
  if (running) return running
  running = (async () => {
    const want = formPhotoCandidates(students)
    if (!want.length) return 0
    const forms = (await db.enrollments.forStudents(want.map((s) => s.id)))
      .sort((a, b) => String(b.submitted_at || b.created_at || '').localeCompare(String(a.submitted_at || a.created_at || '')))
    if (!forms.length) return 0
    const privates = new Map((await db.enrollments.privatesFor(forms.map((f) => f.id))).map((p) => [p.enrollment_id, p]))
    let added = 0
    for (const s of want) {
      // Their newest form that came with a photo.
      const file = forms.filter((f) => f.student_id === s.id).map((f) => formPhotoFile(privates.get(f.id)?.files)).find(Boolean)
      if (!file || failed.has(file.path)) continue
      try {
        const open = async () => { const now = await db.students.get(s.id); return !!now && !now.photo && !now.photo_from }
        if (!(await open())) continue // someone was quicker
        const picture = await loadPicture(await db.enrollments.fileBlob(file.path))
        const photo = cropToDataUrl(picture, defaultFrame(picture.width, picture.height))
        picture.close?.()
        if (!(await open())) continue // reading a HEIC picture takes seconds: a photo put on (or taken off) meanwhile stays
        await db.students.patch(s.id, { photo, photo_from: `auto:${file.path}` })
        added++
      } catch (e) {
        failed.add(file.path)
        console.warn(`The form photo for ${s.full_name || s.id} could not be used: ${e.message}`)
      }
    }
    return added
  })().finally(() => { running = null })
  return running
}
