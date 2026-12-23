import { useEffect, useRef, useState } from 'react'
import { db } from './db'
import { cropToDataUrl, defaultFrame, formPhotoFile, loadPicture } from './studentPhoto'

/** The photo of a child from the photos read so far: the newest form's, else an earlier form's. Null when none came with one, undefined while one is still to be read. */
export function photoOfKid(photos, kid) {
  const list = [kid.form, ...kid.older].map((f) => photos[f.id])
  return list.find(Boolean) || (list.some((p) => p === undefined) ? undefined : null)
}

/**
 * The photo that came with these forms (the newest first), read from the start and cut with the default
 * frame: { photo, photo_from }, or null when none came with one. For a save that cannot wait for the
 * window to have shown it. Fails when the picture cannot be read.
 */
export async function cutFormPhoto(ids) {
  const rows = await db.enrollments.privatesFor(ids)
  const file = ids.map((id) => formPhotoFile(rows.find((r) => r.enrollment_id === id)?.files)).find(Boolean)
  if (!file) return null
  const picture = await loadPicture(await db.enrollments.fileBlob(file.path))
  try { return { photo: cropToDataUrl(picture, defaultFrame(picture.width, picture.height)), photo_from: `form:${file.path}` } } finally { picture.close?.() }
}

/**
 * The child's photo sent with each of these forms: { [form id]: { path, name, url } }, or null for
 * a form that came without one. A form not in the answer has not been read yet. The links are
 * signed, work for an hour, and are asked for once for the forms shown (office accounts only).
 */
export function useFormPhotos(ids) {
  const [photos, setPhotos] = useState({})
  const asked = useRef(new Set())
  const key = [...ids].sort().join(',')
  useEffect(() => {
    const want = key.split(',').filter((id) => id && !asked.current.has(id))
    if (!want.length) return
    want.forEach((id) => asked.current.add(id))
    db.enrollments.privatesFor(want).then(async (rows) => {
      const files = new Map(rows.map((r) => [r.enrollment_id, formPhotoFile(r.files)]))
      const urls = await db.enrollments.fileUrls([...files.values()].filter(Boolean).map((f) => f.path)).catch(() => ({}))
      setPhotos((cur) => ({ ...cur, ...Object.fromEntries(want.map((id) => { const f = files.get(id); return [id, f ? { path: f.path, name: f.name || f.path, url: urls[f.path] || '' } : null] })) }))
    }).catch((e) => { want.forEach((id) => asked.current.delete(id)); console.warn(`Form photos: ${e.message}`) })
  }, [key])
  return photos
}
