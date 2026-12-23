// Rules for the package the laptop sends (event.json and its pictures), shared by the Photos tab
// (eventUpload.js) and scripts/upload-event-photos.mjs. Pure functions: no browser, no database.

/** Photos added in the tab are numbered from here up (p5001), clear of the numbers the laptop's library gives. */
export const TAB_CODES = 5000
export const codeNumber = (code) => Number(String(code || '').replace(/^p/, '')) || 0

/**
 * Was this photo added in the tab (Add photos) rather than packaged on the laptop? The laptop
 * does not have it, and before the numbers were kept apart the same number (p0001) could be a
 * different photo there. An event made in the tab keeps made_in_tab until a package replaces its notes.
 */
export const fromTab = (event, photo) => !!event?.notes?.made_in_tab || !!photo?.tags?.drive_id || !!photo?.tags?.file_size || codeNumber(photo?.code) > TAB_CODES

/** Photos The Current still shows that this package leaves out. One added in the tab was never in a package, so it is not "gone". */
export function goneFromAlbum(event, rows, photos) {
  const inAlbum = new Set(photos.map((p) => p.code))
  return rows.filter((r) => !inAlbum.has(r.code) && !fromTab(event, r) && (r.listed !== false || r.hero))
}

/**
 * Is the packaged photo another picture than the one The Current holds (`row`): cropped again, or
 * another photo under the same number? Then nobody has checked it against the no-photo list.
 *
 * event.json does not say, so the pictures are compared, by their size in bytes: `stored` and `sent`
 * give that for a file's key. The laptop makes an unchanged photo again to exactly the same size
 * (not to the same bytes: the colour profile holds the time it was made, so a checksum would call
 * every photo changed). The plain look is compared, which only the crop, the straightening and the
 * photo itself change; after Finish event has deleted it, a look that is still there.
 * With nothing left to compare it counts as changed. `stored` is null offline: only the shape is known.
 */
export function pictureChanged(row, photo, stored, sent) {
  if (row.width && row.height && (row.width !== photo.width || row.height !== photo.height)) return true
  if (!stored) return false
  const pair = (name) => [stored(row.files?.[name]), sent(photo.files?.[name])]
  const look = ['original', 'A', 'B', 'C'].find((l) => pair(l).every(Boolean))
  if (!look) return true
  const [was, now] = pair(look)
  const [wasThumb, nowThumb] = pair(`${look}_thumb`)
  return was !== now || (!!wasThumb && !!nowThumb && wasThumb !== nowThumb)
}

/** What taking the check off writes. As when it is unticked by hand, the photo is no longer chosen for the website either. */
export const uncheckedFields = (row) => ({
  cleared: false, cleared_by: null, cleared_on: null,
  ...(row.website?.want ? { website: { ...row.website, want: false } } : {}),
})
