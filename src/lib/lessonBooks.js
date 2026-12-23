// Page pictures of the books teachers pick a lesson from (Lessons > request form). Each page
// of a Workbook or Learner's Book scan is a JPEG about 720 px wide in the private bucket
// `adm-books`, at <source id>/<PDF page as 4 digits>.jpg (wb-y7-science/0042.jpg), made from
// the scans in the shared drive's ACADEMIC/CURRICULUM/Workbooks folder by
// pra-triage/lessons/books_sync.py. PDF page = printed book page + the book's page_offset.
// Staff read them through signed links that last an hour, asked for in one batch per section.
// A page with no picture (the book is not scanned yet, the bucket is not there yet) has no
// link, and the form shows a numbered tile instead: never an error.
// Offline there is no bucket: two made-up books get drawn pages, every other book gets tiles.

import { supabase, hasSupabase } from './supabaseClient.js'

const BUCKET = 'adm-books'
const LINK_SECONDS = 3600
const RENEW_MS = 5 * 60 * 1000
const MISSING_MS = 10 * 60 * 1000
const links = new Map() // key -> { url, expires }; url '' = no picture (asked again after MISSING_MS)
let warned = false

/** The PDF page for a printed book page. */
export const pdfPage = (book, page) => Number(page) + (Number(book?.page_offset) || 0)
/** Where the picture of a printed page is kept: 'wb-y7-science/0042.jpg'. */
export const pageKey = (book, page) => `${book?.id}/${String(pdfPage(book, page)).padStart(4, '0')}.jpg`

// Offline only: the books that have drawn stand-in pages (the rest show numbered tiles).
const OFFLINE_PICTURES = ['wb-y7-science', 'lb-y7-science']
function offlinePicture(book, page) {
  const tone = book.kind === 'learners_book' ? '#0e7490' : '#1d4ed8'
  const lines = Array.from({ length: 14 }, (_, i) => `<rect x="60" y="${300 + i * 46}" width="${i % 5 === 4 ? 360 : 600}" height="14" rx="7" fill="#e2e8f0"/>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="960" viewBox="0 0 720 960">`
    + `<rect width="720" height="960" fill="#fff"/><rect width="720" height="90" fill="${tone}"/>`
    + `<text x="60" y="58" font-family="Arial,sans-serif" font-size="30" fill="#fff">${String(book.title || book.id).replace(/[<&]/g, '')}</text>`
    + `<text x="360" y="230" text-anchor="middle" font-family="Arial,sans-serif" font-size="120" font-weight="bold" fill="${tone}">${Number(page)}</text>`
    + lines
    + `<text x="660" y="920" text-anchor="end" font-family="Arial,sans-serif" font-size="26" fill="#64748b">${Number(page)}</text></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

/** The picture of a printed page, or '' while there is none (show a numbered tile). */
export function pageUrl(book, page) {
  if (!book || !(Number(page) > 0)) return ''
  if (!hasSupabase) return OFFLINE_PICTURES.includes(book.id) ? offlinePicture(book, page) : ''
  return links.get(pageKey(book, page))?.url || ''
}

/**
 * Asks Storage, in one call, for signed links to the pictures of these printed pages that are
 * missing or about to run out. Resolves true when a link was added. Never throws: a missing
 * bucket or picture only means numbered tiles.
 */
export async function preparePages(book, pages) {
  if (!hasSupabase || !book?.id) return false
  const now = Date.now()
  const want = [...new Set((pages || []).filter((p) => Number(p) > 0).map((p) => pageKey(book, p)))]
    .filter((k) => { const l = links.get(k); return !l || l.expires < now + (l.url ? RENEW_MS : 0) })
  if (!want.length) return false
  try {
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(want, LINK_SECONDS)
    if (error) throw error
    let changed = false
    const expires = Date.now() + LINK_SECONDS * 1000
    for (const row of data || []) {
      if (row.signedUrl && !row.error) { links.set(row.path, { url: row.signedUrl, expires }); changed = true } else if (row.path) links.set(row.path, { url: '', expires: Date.now() + MISSING_MS })
    }
    for (const k of want) if (!links.has(k)) links.set(k, { url: '', expires: Date.now() + MISSING_MS })
    return changed
  } catch (e) {
    if (!warned) { console.warn(`Book page pictures unavailable (${e.message}). The bucket adm-books and books_sync.py make them.`); warned = true }
    for (const k of want) links.set(k, { url: '', expires: Date.now() + MISSING_MS })
    return false
  }
}
