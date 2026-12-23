// What a section written as in the office's Google Doc is, from its text: a list of
// dates, a short checklist, a class with small headings, or a story. The PDF uses it
// to give each section its look. The same rules as the website's lib/nl-page.js
// (pra-website repo), which draws the web page: keep the two in step.

import { cleanHtml, decodeEntities } from './text.js'

const strip = (html) => String(html ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
const addDays = (iso, n) => new Date(new Date(`${iso}T00:00:00Z`).getTime() + n * 864e5).toISOString().slice(0, 10)

export const EMOJI = /^((?:[\p{Extended_Pictographic}\p{Regional_Indicator}\u{1F3FB}-\u{1F3FF}]️?(?:‍[\p{Extended_Pictographic}]️?)*)+)\s*/u

/** A heading split into its leading emoji, its title, and what follows " | ": { emoji, title, sub }. */
export function splitHeading(text) {
  let t = String(text || '').trim()
  const m = t.match(EMOJI)
  const emoji = m ? m[1] : ''
  if (m) t = t.slice(m[0].length)
  const [title, ...rest] = t.split(/\s+\|\s+/)
  return { emoji, title: title.trim(), sub: rest.join(' | ').trim() }
}

/** Cleaned HTML as top-level blocks: { kind: 'sub' | 'p' | 'ul', html, items }. */
export function blocks(html) {
  const out = []
  for (const m of String(html || '').matchAll(/<(p|ul)>([\s\S]*?)<\/\1>/g)) {
    if (m[1] === 'ul') out.push({ kind: 'ul', items: [...m[2].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((x) => x[1]) })
    else if (/^<b>((?:(?!<\/?(?:p|b)>).)*)<\/b>$/.test(m[2].trim())) out.push({ kind: 'sub', html: m[2].trim().slice(3, -4) })
    else out.push({ kind: 'p', html: m[2] })
  }
  return out
}

/** A list item as "<emoji> <b>Label:</b> the rest": { emoji, label, rest } (label '' when there is none). */
export function splitItem(html) {
  let s = String(html || '').trim()
  const e = decodeEntities(s.replace(/<[^>]+>/g, '')).match(EMOJI)
  let emoji = ''
  if (e && s.startsWith(e[1])) { emoji = e[1]; s = s.slice(e[1].length).trim() }
  const m = s.match(/^<b>([\s\S]*?)<\/b>\s*:?\s*([\s\S]*)$/)
  if (!m) return { emoji, label: '', rest: s }
  return { emoji, label: m[1].replace(/\s*:\s*$/, '').trim(), rest: m[2].replace(/^[:–—-]\s*/, '').trim() }
}

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 }
/** The day a label such as "Friday, October 30", "30 October" or "30/10" means, near the issue: { iso, end } or null. */
export function readDay(label, issueDate) {
  const s = decodeEntities(String(label || '')).replace(/\u00a0/g, ' ').trim()
  let mo = 0, d1 = 0, d2 = 0, m
  if ((m = s.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:\s*[–-]\s*(\d{1,2}))?\b/i))) { mo = MONTHS[m[1].toLowerCase()]; d1 = +m[2]; d2 = +(m[3] || 0) }
  else if ((m = s.match(/\b(\d{1,2})(?:\s*[–-]\s*(\d{1,2}))?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i))) { d1 = +m[1]; d2 = +(m[2] || 0); mo = MONTHS[m[3].toLowerCase()] }
  else if ((m = s.match(/\b(\d{1,2})(?:\s*[–-]\s*(\d{1,2}))?\/(\d{1,2})\b/))) { d1 = +m[1]; d2 = +(m[2] || 0); mo = +m[3] }
  else if ((m = s.match(/ngày\s+(\d{1,2})\s+tháng\s+(\d{1,2})/i))) { d1 = +m[1]; mo = +m[2] }
  if (!mo || mo > 12 || !d1 || d1 > 31) return null
  const base = /^\d{4}-\d{2}-\d{2}$/.test(issueDate || '') ? issueDate : new Date().toISOString().slice(0, 10)
  let y = +base.slice(0, 4)
  const iso = (yy, dd) => `${yy}-${String(mo).padStart(2, '0')}-${String(dd).padStart(2, '0')}`
  if (iso(y, d1) < addDays(base, -90)) y += 1
  return { iso: iso(y, d1), end: d2 > d1 ? iso(y, d2) : null }
}

/** What a section is, from its English (so both languages look the same): 'dates', 'checklist', 'class' or 'story'. */
export function sectionKind(part, issueDate) {
  const en = blocks(cleanHtml(part.body?.en))
  const lists = en.filter((b) => b.kind === 'ul')
  const items = lists.flatMap((b) => b.items)
  const days = items.filter((it) => readDay(splitItem(it).label, issueDate)).length
  if (items.length >= 2 && days >= Math.ceil(items.length * 0.6)) return 'dates'
  const subs = en.filter((b) => b.kind === 'sub').length
  const head = splitHeading(part.heading?.en)
  if (head.sub && subs >= 2) return 'class'
  const words = en.filter((b) => b.kind === 'p').reduce((n, b) => n + strip(b.html).length, 0)
  if (lists.length === 1 && !subs && items.length <= 8 && words <= 220) return 'checklist'
  return 'story'
}

// ---------- photos (23 December 2026) ----------
// Also in the website's lib/nl-page.js: keep the two in step.

/** A photo's width over its height. A photo with no size counts as a landscape. */
export const photoAr = (p) => (p?.w && p?.h ? p.w / p.h : 4 / 3)

/**
 * Photos in rows, in their order and in their own shapes: every photo in a row has the same
 * height, and the row fills `width`. Of all the ways to split them, the one whose rows come
 * nearest to `target` high. A row that would be taller than `cap` stays at `cap` (and is then
 * narrower than `width`). Returns [{ photos, height }].
 */
export function rowsOf(photos, { width, gap, target, cap = Infinity, most = 4 }) {
  const list = photos || []
  const best = [{ cost: 0, rows: [] }]
  for (let j = 1; j <= list.length; j++) {
    best[j] = { cost: Infinity, rows: [] }
    for (let i = Math.max(0, j - most); i < j; i++) {
      const row = list.slice(i, j)
      const height = (width - gap * (row.length - 1)) / row.reduce((n, p) => n + photoAr(p), 0)
      const cost = best[i].cost + ((height - target) / target) ** 2 * row.length + (height > cap ? 0.5 : 0)
      if (cost < best[j].cost) best[j] = { cost, rows: [...best[i].rows, { photos: row, height: Math.min(cap, height) }] }
    }
  }
  return best[list.length].rows
}

/** A small heading as it is compared: its words, without the emoji, the marks round it or capitals. */
export const headKey = (html) => decodeEntities(strip(html)).replace(EMOJI, '').replace(/[:.!\s]+$/, '').trim().toLowerCase()

/** The small headings of a section's text (a paragraph all in bold), as plain words with their emoji. */
export const smallHeads = (html) => blocks(cleanHtml(html)).filter((b) => b.kind === 'sub').map((b) => decodeEntities(strip(b.html)))

/**
 * Where a section's photos go: `beside` maps the number of a small heading (0 for the first) to
 * its photos, `rest` is what stands under the whole section. A photo knows its small heading by
 * number (payload.js `at`); a section with fewer than two, or a Vietnamese text with another
 * number of them than the English, keeps all its photos at the end.
 */
export function placePhotos(part, lang = 'en') {
  const photos = part?.photos || []
  const count = (l) => blocks(cleanHtml(part?.body?.[l])).filter((b) => b.kind === 'sub').length
  const n = count('en')
  const shown = lang === 'vi' && strip(cleanHtml(part?.body?.vi)) ? count('vi') : n
  const beside = new Map(), rest = []
  for (const p of photos) {
    if (n >= 2 && shown === n && Number.isInteger(p?.at) && p.at >= 0 && p.at < n) beside.set(p.at, [...(beside.get(p.at) || []), p])
    else rest.push(p)
  }
  return { beside, rest }
}

/**
 * The part of a photo a crop keeps: { x, y, w, h } in the photo's own pixels, or null when it is
 * already no taller than `most` times its width. Round the focus point ("50% 30%") when there is one.
 */
export function cropTall(w, h, focus, most) {
  if (!(w > 0 && h > 0) || h / w <= most + 0.01) return null
  const m = String(focus || '').match(/^\s*[\d.]+%\s+([\d.]+)%\s*$/)
  const ch = Math.round(w * most)
  const y = Math.round(Math.min(h - ch, Math.max(0, ((m ? Number(m[1]) : 45) / 100) * h - ch / 2)))
  return { x: 0, y, w, h: ch }
}
/** In the email a cover is at most this tall for its width, so a phone shows the first words under it. */
export const MAIL_COVER = 0.8
