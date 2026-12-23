// Layout of the Learning Progress Report as a pdfmake document: one A4 page
// per report, in English or in Vietnamese. Top to bottom: the masthead (the logo,
// then a blue-to-green rule from its right; title, period, programme and date), the student
// (photo, name, nickname, year group) beside the homeroom comment, academic rows
// (the subject's icon, then its name, teacher and level on the left; course
// description above the individual comment), review scores and learner skills,
// specialist cards (individual comments), vocational cards (course descriptions,
// or a comment where the area takes one), a band with the level key (a line per
// level) on the left and the signature blocks on the right, and the footer (the
// closing message and the legal line).
// Each section is a pale panel in its own colour under a solid title band, with
// no outline; rows and cards inside it are parted by hairlines.
//
// Text is measured with pdfmake itself before it is placed. All comments share
// one text size: the largest at which every comment fits once the page height
// is shared out between the sections (a section with more to say gets a little
// more room). Then the page opens up as far as its room allows: more space
// between and inside the sections and more line spacing in the comments (SPACE).
// Course descriptions are set in their own smaller style. Only if
// the smallest size still does not fit is text cut short, and that is reported
// so the editor can say which box is too full. No browser APIs here:
// `reportPdf.js` loads pdfmake, the fonts, the logo, photos and icons.
//
// Names, titles and headings are set in Be Vietnam Pro (the newsletter's face,
// public/fonts), comments and descriptions in Roboto; if Be Vietnam Pro does not
// load, Roboto stands in.
//
// Measured 24 September 2026 with real English and Vietnamese text at every
// TEXT_LIMITS length, for Nursery, Years 1, 3, 4, 7 and 8 and two partial-day
// pages: nothing cut, comments at 8pt (Years 1 to 7) or the usual 8.25pt
// (Nursery, Year 8, partial day), and 8.25pt everywhere with boxes 85% full.
// Measured again 2 October 2026, when Year 1 gained Master Minds (four
// specialist cards, so the level pill moves to the teacher's line): Year 1 at
// every limit 7.75pt in both languages, nothing cut, and 8.25pt with boxes 85%
// full. Every other year group's page came out exactly as before.
// Measured 19 October 2026, when Early Years gained Cooking (two specialist
// comments of 600) and Physical Development took a comment of 600 in the
// vocational band, beside Expressive Arts & Design's description (cards 3:2):
// Nursery and Kindergarten at every limit 8pt in both languages, nothing cut,
// and 8.25pt with boxes 85% full; Year 1 (7.75pt) and Year 7 (8pt) unchanged.
// Measured 22 October 2026, when Movement moved from the specialist cards to
// the vocational ones with its fixed description (about 370 characters; four
// vocational cards in Years 2 to 7): every year group from Nursery to Year 8,
// at every limit and at 85%, in both languages, came out at exactly the
// comment size it had before, nothing cut, Movement's text at the usual 7.2pt.
// Checked again that evening with the eight real Year 1 Q1 reports, after the
// student's name block changed (nickname left out when it is part of the name,
// long names broken before the first name) and text boxes were tidied: every
// page had the same line count as the downloaded copy, nothing cut. Movement's
// description was then cut to 246 characters (under "Topics covered:" like the
// others) and Mr. Chiến named on its card: Year 1 at every limit rose from 7.75pt
// to 8pt (Vietnamese from 7.5pt), Years 3, 6 and 7 unchanged, nothing cut.
// Redesigned 23 October 2026 (Bowen: bolder, more polished, keep the colour):
// the masthead, key tiles, larger name, panels instead of outlined frames and
// subject tiles above. Measured against the layout before it with the same text
// (Nursery, Kindergarten, Years 1, 2, 3, 5 and 7, every box at its limit and at
// 85%, in English and Vietnamese): every page at exactly the size it had,
// nothing cut.
// Rearranged that afternoon (Bowen): the motto left the footer, the closing
// message took its place, and the level key moved from under the masthead to
// beside the signatures, a line per level at 7pt (it was two lines at 5.9pt in
// five tiles); the signature goes above its line, the name and role below it. The
// room this frees opens up the spacing (SPACE). Measured with the same text: no
// page set smaller than before, and Nursery, Kindergarten and Years 2, 3 and 5 at
// the limit rose from 8pt to 8.25pt (Year 1 Vietnamese from 7.75pt to 8pt);
// the comments' line spacing opened from 1.23 to as much as 1.33 (1.23 to 1.30 on
// five real pages, which kept their size or rose: Carrot 8pt to 8.25pt); nothing
// cut. A level name in a narrow capsule ("Moving Beyond" in four cards in a row)
// now closes the capsule's padding or moves the capsule rather than being cut.
// The logo then doubled (Bowen), "ACADEMY" on the rule, the photo and name kept
// under its wave (LOGO): every page above at the same size as before, nothing cut.
// Later that day (Bowen) the rule moved down about 6pt to run through the logo's blue
// wave rather than under "ACADEMY", and the gap under it closed from 8pt to 4pt to make
// up for it. The rule then stayed put (RULE_Y) while the logo became 126pt wide, 12pt in
// from the margin and lower, the rule through its green arcs and the top of the wave's
// crest. The photo grew from 46pt to 52pt, and the homeroom comment gave up the 6pt so
// the name keeps its width. Then (Bowen) the rule stopped cutting through the logo: it
// starts just past the tip of the wave's crest, under "ACADEMY", 2pt thick (was 1.3)
// about the same middle line, from the light blue of the logo's wave; the page below it
// did not move.

import { levelInfo, subjectByKey, firstName, sectionsByTier, reviewRows, sectionTeacher, reportHomeroom, reportSignatures, templateOf, skillGroupsFor, writingFor, fixedDescription, nameParts, printedTeacher, isProgramReport, stayLine, stayLength, ownLayout, optionalPart, skillsRated, homeroomPrints, teacherGroups } from './utils'
import { reportStrings, reportTitle, periodLabel, yearGroupLabel, roleLabel, pickText } from './strings'
import { partialFrom } from '../studentRecords'
import { foldName, nicknameInName } from '../names'

// One family of deep, saturated colours, all at a similar depth so no part
// shouts louder than another: brand blue and green, with teal, orange and
// violet between them.
const C = {
  navy: '#15355c', blue: '#1f6fbf', green: '#43922a', ink: '#222d3a', muted: '#5f6b79', line: '#dde4ec', hair: '#e4e9ef',
  empty: '#e5e9ef', emptyText: '#6f7b88', tag: '#9aa5b1', topics: '#4f5a66', faint: '#c3ccd6',
  homeroomFill: '#eef5fc', homeroomInk: '#185a9d',
  photoFill: '#e7f0fa', photoRing: '#b9d3ef', initials: '#5f84ad',
  keyFill: '#f4f7fa', sigLine: '#aebccb',
}

// Each part of the page: accent (title band, subject tiles and icons), deep
// (words), tint (icon badges) and edge (rules), plus the icon in its title band.
// Its panel is the accent mixed almost to white (PANEL).
const THEME = {
  academic: { accent: '#1f6fbf', deep: '#185a9d', tint: '#e7f0fa', edge: '#bcd4ee', icon: 'book' },
  scores: { accent: '#0e858a', deep: '#0b6b6f', tint: '#e0f2f2', edge: '#b0d9da', icon: 'chart' },
  skills: { accent: '#d45f28', deep: '#ab4b19', tint: '#fcebe2', edge: '#f0c4ab', icon: 'sparkles' },
  specialist: { accent: '#7443b9', deep: '#5c339c', tint: '#efe8f9', edge: '#d1c0ee', icon: 'palette' },
  vocational: { accent: '#3f8d29', deep: '#33731f', tint: '#e6f2df', edge: '#bcdaae', icon: 'compass' },
}
const PANEL = 0.935 // how near to white a section's panel is
// The colour icons are stroked in by iconSvgs(); swapped for the colour wanted.
const ICON_INK = '#163a63'
// The heading face, registered by reportPdf.js (Be Vietnam Pro Medium / Bold).
export const HEAD_FONT = 'BeVietnamProStrong'

// Text sizes (pt). Comments start at `body` and may go down to `bodyMin`.
// Course descriptions (the "Topics covered" lines and the vocational cards)
// are set at `topics`, down to `topicsMin`, so course text reads as course
// text and comments about the child stand out.
const F = {
  body: 8.25, bodyMin: 6.75,
  topics: 7.2, topicsMin: 6.8, section: 9.6, sectionSub: 6.8, title: 9, cardTitle: 8.5, teacher: 6.7, pill: 6.6, lead: 6.3,
  skill: 7, score: 8.8, ref: 5.8, head: 6.1, key: 6.1, sig: 7.6, role: 5.8, closing: 6.6, closingMin: 5.9, level: 7, levelDesc: 7, levelDescMin: 6.2,
  foot: 6.2, name: 15, info: 7.8, docTitle: 15, period: 8.4, hrSign: 7.8,
}

// Page geometry in points (A4 = 595.28 × 841.89).
const PAGE_W = 595.28
const X = 20
const W = PAGE_W - 2 * X
const RULE_Y = 50.3 // the masthead's rule; the logo moves about it, the page below does not
// The rule: its thickness, how far past the tip of the logo's wave it starts (under
// "ACADEMY"), and its colours from left to right (the light blue of the logo's wave, the
// brand blue, the green). It is centred on the line the 1.3pt rule ran along, so the page
// below starts where it did.
const RULE = { h: 2, gap: 4, colors: ['#21a3dc', '#1f6fbf', '#3f8d29'] }
const FOOT_Y = 819
const TOP_GAP = 4 // below the masthead's rule (as between the sections)
const BAND_GAP = 7 // above the band of the level key and signatures
const FOOT_GAP = 6 // above the footer rule
const R = 7
const BAR = 14 // a section's title band
const PAD = 7 // inside a section's panel, left and right
// Spacing that opens up where a page has room to spare (since 23 October 2026), each as
// [a full page, the most room]: between the sections, inside the academic rows (top,
// bottom, and around the rule under the course description), under the cards' text, and
// the comments' line spacing as a multiple of their size. A full page is spaced as before.
const SPACE = { gap: [4, 6.5], padT: [3.75, 5], padB: [3, 4], rule: [3, 5], cardPad: [4, 6], lead: [1.23, 1.34] }
const LOOSE_STEPS = 11 // how finely it opens: the line spacing in steps of 0.01
const KEY_PITCH = 8.4 // the level key: one line per level
const KEY_LABEL = 44 // its "Progress levels" tile
const SIG_W = 100 // a signature block, at most
// The logo (public/logo-transparent.png, the logo with its white made clear): its width,
// how far in from the margin and down from the top of the page it starts (the rule's
// height falls across its green arcs and the top of its blue wave's crest, about 0.69 of
// its height down), how far across its width the tip of the wave's crest reaches (the
// rule starts past it), then as fractions of its height: its height for its width, and
// how far down the artwork reaches in twenty strips across it (the arcs and the wave hang
// below "ACADEMY" over its left half). Measured from the 2128 × 858 artwork on 23
// October 2026.
const LOGO = {
  w: 126, left: 12, top: 15.5, crest: 0.537, aspect: 858 / 2128,
  foot: [0.817, 0.914, 0.943, 0.946, 0.998, 1, 0.986, 0.939, 0.871, 0.819, 0.843, 0.584, 0.584, 0.584, 0.584, 0.584, 0.584, 0.521, 0.381, 0.381],
}
const LOGO_CLEAR = 3 // between the wave and the student's photo and name below it
const ICON_MAX = 26 // an academic subject's icon, as large as the rows allow up to this
const ICON_FLOOR = 20 // room kept for it before the comments' line spacing opens up
const ROW_COMFY = 80 // an academic row with room for a large icon, when the page has it to spare
// Room to spare is shared out in proportion to these weights, and the homeroom
// comment, the review scores and skills, and the vocational cards (course
// descriptions at a fixed size) grow by at most GROW points, so spare room goes
// to the individual comments. Specialist cards now carry the longest comments
// after the academic rows, so they take the second-largest share.
const WEIGHT = { homeroom: 74, academic: 260, mid: 100, specialist: 165, vocational: 90 }
const GROW = { homeroom: 14, mid: 16, vocational: 10 }

// Roboto metrics (em): line box, ascender, cap height, x-height; and Be Vietnam Pro's.
const LINE = 1.1718
const ASC = 0.9277
const CAP = 0.711
const XH = 0.528
const HEAD_METRICS = { LINE: 1.265, ASC: 1, CAP: 0.74, XH: 0.53 }

/** Text style. `pitch` is the line spacing as a multiple of the size, like CSS line-height. */
const T = (size, o = {}) => ({
  fontSize: size,
  lineHeight: (o.pitch ?? 1.2) / (o.font === HEAD_FONT ? HEAD_METRICS.LINE : LINE),
  color: o.color ?? C.ink,
  ...(o.font && { font: o.font }),
  ...(o.bold && { bold: true }),
  ...(o.italics && { italics: true }),
  ...(o.spacing && { characterSpacing: o.spacing }),
  ...(o.align && { alignment: o.align }),
})
/**
 * Small typing slips tidied as a comment or description is set, so every box
 * ends alike: one space between words, none before a comma or full stop, and a
 * full stop at the end when the text stops on a letter or number.
 */
const tidy = (text) => {
  const s = curly(String(text || '').replace(/[^\S\n]{2,}/g, ' ').replace(/[^\S\n]+([,.;:!?])/g, '$1').trim())
  return /[\p{L}\p{N}]$/u.test(s) ? `${s}.` : s
}
/**
 * Typewriter quotes made typographic for print (22 October 2026): an apostrophe
 * inside or after a word ’, a quote opening after a space or bracket ‘ or “, any
 * other ’ or ”.
 */
const curly = (text) => String(text || '')
  .replace(/([\p{L}\p{N}])'(?=\p{L})/gu, '$1’')
  .replace(/(^|[\s([{“])'(?=\S)/gu, '$1‘')
  .replace(/'/g, '’')
  .replace(/(^|[\s([{‘])"(?=\S)/gu, '$1“')
  .replace(/"/g, '”')

/** Top of a single line whose letters are centred on `cy` (capitals, or mixed text), in Roboto or the heading face. */
const midTop = (cy, size, caps = false, font) => {
  const m = font === HEAD_FONT ? HEAD_METRICS : { ASC, CAP, XH }
  return cy - (m.ASC - (caps ? m.CAP : (m.CAP + m.XH) / 2) / 2) * size
}
/** A colour mixed with white: `t` 0 keeps it, 1 is white. */
const mix = (hex, t) => {
  const n = parseInt(hex.slice(1), 16)
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (255 - c) * t).toString(16).padStart(2, '0')).join('')}`
}

const K = 0.5523
/** Rectangle path with some corners rounded ({ tl, tr, br, bl } radii). */
function roundedPath(x, y, w, h, { tl = 0, tr = 0, br = 0, bl = 0 }) {
  const c = (r) => r * (1 - K)
  return [
    `M ${x + tl} ${y}`, `L ${x + w - tr} ${y}`, tr ? `C ${x + w - c(tr)} ${y} ${x + w} ${y + c(tr)} ${x + w} ${y + tr}` : '',
    `L ${x + w} ${y + h - br}`, br ? `C ${x + w} ${y + h - c(br)} ${x + w - c(br)} ${y + h} ${x + w - br} ${y + h}` : '',
    `L ${x + bl} ${y + h}`, bl ? `C ${x + c(bl)} ${y + h} ${x} ${y + h - c(bl)} ${x} ${y + h - bl}` : '',
    `L ${x} ${y + tl}`, tl ? `C ${x} ${y + c(tl)} ${x + c(tl)} ${y} ${x + tl} ${y}` : '', 'Z',
  ].filter(Boolean).join(' ')
}

/**
 * Splits `total` between parts that need `needs[i]`, sharing in proportion to
 * `weights`. With room to spare, every part gets at least what it needs, but
 * no more than `caps[i]` unless every part is capped. Without enough room,
 * parts that need less than their share get exactly that, and only the others
 * (whose text will be cut) are short.
 */
function shareHeight(needs, total, weights = needs.map(() => 1), caps = needs.map(() => Infinity)) {
  const roomy = needs.reduce((a, b) => a + b, 0) <= total
  if (roomy) {
    // Each part gets its weight × L, kept between its need and its cap; L is
    // found by bisection so the parts add up to the total.
    const cap = (i) => Math.max(needs[i], caps[i])
    const at = (L) => needs.map((v, i) => Math.min(Math.max(v, weights[i] * L), cap(i)))
    let lo = 0
    let hi = 1
    while (sum(at(hi)) < total && hi < 1e6) hi *= 2
    for (let k = 0; k < 60; k++) {
      const mid = (lo + hi) / 2
      if (sum(at(mid)) < total) lo = mid
      else hi = mid
    }
    const out = at(hi)
    const spare = total - sum(out)
    if (spare > 0.01) out[weights.indexOf(Math.max(...weights))] += spare
    return out
  }
  const out = needs.map(() => null)
  let left = total
  let wsum = weights.reduce((a, b) => a + b, 0)
  for (let again = true; again;) {
    again = false
    needs.forEach((v, i) => {
      if (out[i] != null) return
      const share = (weights[i] * left) / wsum
      if (v <= share) {
        out[i] = v
        left -= v
        wsum -= weights[i]
        again = true
      }
    })
  }
  return out.map((v, i) => v ?? (wsum > 0 ? (weights[i] * left) / wsum : 0))
}

const plain = (t) => (Array.isArray(t) ? t.map((p) => (typeof p === 'string' ? p : plain(p.text))).join('') : String(t ?? ''))
const sum = (list) => list.reduce((a, b) => a + b, 0)

// ---------------------------------------------------------------------------
// Measuring

const guessWidth = (node) => plain(node.text).length * node.fontSize * 0.52
function guessHeight(node, width) {
  const parts = node.ul || [plain(node.text)]
  const perLine = Math.max(1, width / (node.fontSize * 0.5))
  const lines = parts.reduce((n, p) => n + Math.max(1, Math.ceil(plain(p).length / perLine)), 0)
  return lines * node.fontSize * LINE * node.lineHeight
}

/**
 * Hands out text widths and heights from `cache`. Anything not measured yet is
 * noted in `missing` and a rough guess is returned; the page is then laid out
 * again once pdfmake has measured the missing pieces.
 */
function measurer(cache) {
  const missing = new Map()
  const get = (key, req, guess) => {
    if (cache.has(key)) return cache.get(key)
    missing.set(key, req)
    return guess
  }
  return {
    missing,
    width: (node) => get(`w${JSON.stringify(node)}`, { kind: 'w', node }, guessWidth(node)),
    height: (node, width) => get(`h${width.toFixed(2)}${JSON.stringify(node)}`, { kind: 'h', node, width }, guessHeight(node, width)),
  }
}

/**
 * Measures every request in one pdfmake layout run and stores the results in
 * `cache`. Each request sits between marker lines whose positions pdfmake
 * reports. (Not `unbreakable`: pdfmake reports every position inside such a
 * block as the block's start.) A request split by a page break is left out
 * and measured on the next run.
 */
async function measure(pdfMake, missing, cache) {
  const PAGE_H = 14000
  const list = [...missing]
  const pos = {}
  const mark = (id) => ({ text: ' ', id, fontSize: 1, lineHeight: 1 })
  const content = [mark('c0'), mark('c1')]
  let used = 0
  list.forEach(([, r], i) => {
    const guess = r.kind === 'w' ? 12 : guessHeight(r.node, r.width) * 2 + 12
    const breakBefore = used + guess > PAGE_H * 0.8 && used > 0
    used = breakBefore ? guess : used + guess
    const brk = breakBefore ? { pageBreak: 'before' } : {}
    if (r.kind === 'w') {
      content.push({ ...brk, columns: [{ width: 'auto', ...r.node }, { width: 'auto', ...mark(`m${i}`) }], columnGap: 0 })
    } else {
      content.push({ ...mark(`s${i}`), ...brk }, { columns: [{ width: r.width, stack: [r.node] }] }, mark(`e${i}`))
    }
  })
  await pdfMake.createPdf({
    pageSize: { width: 2000, height: PAGE_H },
    pageMargins: [0, 0, 0, 0],
    defaultStyle: { font: 'Roboto' },
    content,
    pageBreakBefore: (node) => {
      if (node.id && node.startPosition) pos[node.id] = node.startPosition
      return false
    },
  }).getStream()
  const markH = pos.c1 && pos.c0 ? pos.c1.top - pos.c0.top : 1.171875
  list.forEach(([key, r], i) => {
    if (r.kind === 'w') {
      if (pos[`m${i}`]) cache.set(key, pos[`m${i}`].left)
      return
    }
    const s = pos[`s${i}`]
    const e = pos[`e${i}`]
    if (s && e && s.pageNumber === e.pageNumber) cache.set(key, Math.max(0, e.top - s.top - markH))
  })
}

// ---------------------------------------------------------------------------
// One page

/**
 * Lays out one report page. Returns { fills, strokes, nodes, checks } where
 * checks = { overflow, tooFull, shrunk, smaller, untranslated, bodySize, sizes, iconSize, pitch, spare }:
 * boxes whose text was cut, boxes set smaller than usual, parts printed in
 * English on a Vietnamese page, the size the comments were set at, and (for
 * stress tests) the icon size, the comments' line spacing and the room left over.
 */
function buildPage(item, M, { proof, icons = {}, headFont = HEAD_FONT, signatures = [] }) {
  const { bundle, settings, teachers = [], schedule = null, lang = 'en', photoKey } = item
  const { report, sections = [], student, history = [], cohort = [], courseNotes = [] } = bundle
  const vi = lang === 'vi'
  const t = reportStrings(lang)
  const pick = (en, v) => pickText(lang, en, v)
  const nameIn = (x) => (vi && x?.name_vi) || x?.name || ''
  const org = settings.org || {}
  const levels = settings.levels || []
  const tiers = sectionsByTier(settings, sections, report.year_group)
  const nick = firstName(student)
  const template = templateOf(settings, report) || {}
  // A Global Program report (since 18 November 2026): no course descriptions, a level only on
  // the areas without a comment, and the stay's dates in place of the quarter.
  const programReport = isProgramReport(settings, report)
  // Its own page (since the redesign the same day): globalBody below, its own title and closing.
  const own = ownLayout(settings, report)
  // An optional homeroom comment left empty is left off, and the name takes the whole row.
  const showHomeroom = homeroomPrints(settings, report)
  const yearGroup = yearGroupLabel(report.year_group, lang)
  // Section headings: the template's own wording (Early Years) or the standard one.
  const title = (key) => reportTitle(template, key, lang, { nickname: nick, yearGroup })
  // A helping teacher (Ms. Thắm V on Technology and Art & Crafts) is left off a card she shares.
  const teacherOf = (s) => printedTeacher(sectionTeacher(teachers, s, report.year_group, settings.assistants || []))
  const homeroomTeacher = printedTeacher(reportHomeroom(schedule, report))
  // An area as this report's year group has it (a template's `areaNames`, Movement's `specialistIn`).
  const areaOf = (key) => subjectByKey(settings, key, report.year_group)
  const noteFor = (key) => courseNotes.find((n) => n.subject_key === key)
  // Names and headings in the heading face (Roboto when it did not load).
  const HF = headFont

  const fills = []
  const strokes = []
  const nodes = []
  // Counts, plus the names of the boxes ("Mathematics comment") for the editor.
  const checks = { overflow: 0, shrunk: 0, untranslated: 0, tooFull: [], smaller: [], sizes: {}, bodySize: F.body, usualBodySize: F.body }

  // ---------- drawing helpers ----------
  const rect = (x, y, w, h, o = {}) => (o.over ? strokes : fills).push({
    type: 'rect', x, y, w, h, ...(o.r && { r: o.r }), ...(o.fill && { color: o.fill }), ...(o.gradient && { linearGradient: o.gradient }),
    ...(o.stroke && { lineColor: o.stroke }), lineWidth: o.lw ?? 0.8, ...(o.dash && { dash: o.dash }),
    ...(o.opacity != null && { fillOpacity: o.opacity }),
  })
  const line = (x1, y1, x2, y2, o = {}) => (o.under ? fills : strokes).push({
    type: 'line', x1, y1, x2, y2, lineWidth: o.lw ?? 0.8, lineColor: o.color ?? C.line, ...(o.dash && { dash: o.dash }), ...(o.cap && { lineCap: o.cap }),
  })
  const dotted = (x1, y1, x2, y2, color = C.line) => line(x1, y1, x2, y2, { color, lw: 1.1, dash: { length: 0.01, space: 2.6 }, cap: 'round' })
  const circle = (cx, cy, r, color, o = {}) => fills.push({ type: 'ellipse', x: cx, y: cy, r1: r, r2: r, color, ...(o.opacity != null && { fillOpacity: o.opacity }) })
  const put = (x, y, w, node) => nodes.push({ absolutePosition: { x, y }, columns: [{ width: w, stack: [node] }] })
  const icon = (name, x, y, size, color = C.navy) => {
    const svg = icons[name] || icons.star
    if (svg) nodes.push({ absolutePosition: { x, y }, svg: svg.split(ICON_INK).join(color), width: size, height: size })
  }
  /** An icon in a filled circle of diameter `d`. */
  const badge = (name, cx, cy, d, fill, color) => {
    circle(cx, cy, d / 2, fill)
    icon(name, cx - d * 0.31, cy - d * 0.31, d * 0.62, color)
  }

  /** One line no wider than `w`: set smaller if needed (down to `min` × size), then cut with "…". */
  const oneLine = (text, size, w, style = {}) => {
    const node = (s, c = text) => ({ text: c, ...T(s, { pitch: 1, ...style }) })
    const full = M.width(node(size))
    if (full <= w) return { node: node(size), width: full }
    const s = Math.max(size * (style.min ?? 0.82), Math.floor((size * w / full) * 0.98 * 20) / 20)
    const at = M.width(node(s))
    if (at <= w || typeof text !== 'string') return { node: node(s), width: Math.min(at, w) }
    const chars = [...text]
    const cands = []
    for (let f = 0.95; f > 0.25; f -= 0.05) cands.push(`${chars.slice(0, Math.floor(chars.length * f)).join('').trimEnd()}…`)
    const ok = cands.map((c) => M.width(node(s, c)) <= w)
    return { node: node(s, cands[ok.indexOf(true)] ?? cands.at(-1)), width: w }
  }
  const putLine = (x, y, w, text, size, style = {}) => {
    const l = oneLine(text, size, w, style)
    put(x, y, w, { ...l.node, ...(style.align && { alignment: style.align }) })
    return l.width
  }
  const kicker = (x, y, w, text, color = C.muted, size = 6.2) =>
    putLine(x, y, w, text.toUpperCase(), size, { bold: true, color, spacing: 0.6 })

  // ---------- text boxes ----------
  const STEP = 0.25
  const sizesOf = (b) => {
    const out = []
    for (let s = b.base; s >= b.min - 1e-6; s -= STEP) out.push(Math.round(s * 100) / 100)
    return out
  }
  const boxNode = (b, size, content = b.content) => (b.list
    ? { ul: content.length ? content : ['—'], ...T(size, b.style), markerColor: b.marker ?? C.ink }
    : {
      text: b.label ? [{ text: `${b.label} `, bold: true, color: b.labelColor }, content || '—'] : (content || '—'),
      ...T(size, b.style),
    })
  // The last line's leading is blank space, so it may reach into the box's padding.
  const fits = (b, size, content) => M.height(boxNode(b, size, content), b.w) <= b.h + size * ((b.style?.pitch ?? 1.2) - LINE) + 0.75
  const shorten = (b, size) => {
    if (b.list) {
      const opts = b.content.map((_, n) => b.content.slice(0, b.content.length - 1 - n))
      const ok = opts.map((c) => fits(b, size, c))
      return opts[ok.indexOf(true)] ?? []
    }
    const words = String(b.content).split(/(\s+)/)
    const cands = []
    for (let f = 0.96; f > 0.2; f -= 0.04) {
      cands.push(`${words.slice(0, Math.max(1, Math.floor(words.length * f))).join('').replace(/[\s,;:.–-]+$/, '')}…`)
    }
    const ok = cands.map((c) => fits(b, size, c))
    return cands[ok.indexOf(true)] ?? cands.at(-1)
  }
  /**
   * Places a group of text boxes at one shared size: the largest size at which
   * every box in the group fits. Boxes: { name, x, y, w, h, base, min, style,
   * content, usual?, body?, label?, labelColor?, list?, marker?, missing? }.
   */
  const placeBoxes = (boxes) => {
    if (!boxes.length) return
    const sizes = boxes.map(sizesOf)
    const need = boxes.map((b, k) => sizes[k].map((s) => fits(b, s)).indexOf(true))
    const step = Math.max(...need.map((n, k) => (n < 0 ? sizes[k].length - 1 : n)))
    boxes.forEach((b, k) => {
      const size = sizes[k][Math.min(step, sizes[k].length - 1)]
      const cut = !fits(b, size)
      const content = cut ? shorten(b, size) : b.content
      if (cut) { checks.overflow++; checks.tooFull.push(b.name) } else if (!b.body && size < (b.usual ?? b.base) - 0.01) { checks.shrunk++; checks.smaller.push(b.name) }
      if (b.missing) checks.untranslated++
      checks.sizes[b.name] = size
      if (proof && (cut || b.missing)) {
        rect(b.x - 2.5, b.y - 1.5, b.w + 5, b.h + 3, { r: 3, fill: cut ? '#fef2f2' : '#fffbeb', opacity: 0.9 })
        rect(b.x - 2.5, b.y - 1.5, b.w + 5, b.h + 3, { r: 3, over: true, stroke: cut ? '#dc2626' : '#f59e0b', lw: 1, ...(cut && { dash: { length: 2.5, space: 1.5 } }) })
      }
      put(b.x, b.y, b.w, boxNode(b, size, content))
    })
  }
  // Every comment box shares this style object, so they all take the line spacing chosen
  // with the comment size below.
  const BODY = { min: F.bodyMin, usual: F.body, body: true, style: { pitch: SPACE.lead[0] } }
  // The page's spacing (SPACE) at looseness `t`, from 0 (full) to 1.
  const S = {}
  const loosen = (t) => {
    Object.entries(SPACE).forEach(([k, [a, b]]) => { S[k] = a + (b - a) * t })
    BODY.style.pitch = Math.round(S.lead * 100) / 100
  }
  loosen(0)
  // Course descriptions: the same small muted style on the academic rows and the vocational cards.
  const TOPICS = { base: F.topics, min: F.topicsMin, style: { pitch: 1.22, color: C.topics }, label: t.topicsCovered }
  const picked = (en, v) => {
    const p = pick(en, v)
    return { content: tidy(p.text), missing: p.missing }
  }

  // ---------- small pieces ----------
  const PILL_H = 11.5
  // A level is shown as five bubbles, filled up to it in its colour and white with a soft
  // ring after it, in a pale capsule of the same colour with the level's name ("●●●●○
  // Confident"). Since 23 October 2026 (Seth and Hien chose it over the solid pill with a
  // letter); the key, the cards, the academic rows and How I Learn all use it.
  const BUBBLE = { d: 4.3, gap: 1.15, padL: 4, mid: 3.2, padR: 5.5 }
  const bubblesW = (b = BUBBLE) => levels.length * b.d + Math.max(0, levels.length - 1) * b.gap
  /** Five bubbles in a row from x, centred on cy. */
  const bubbleRow = (value, x, cy, b = BUBBLE) => {
    const l = levelInfo(settings, value)
    const at = levels.findIndex((v) => v.value === Number(value))
    levels.forEach((_, k) => {
      const cx = x + b.d / 2 + k * (b.d + b.gap)
      if (l && k <= at) circle(cx, cy, b.d / 2, l.color)
      else {
        circle(cx, cy, b.d / 2, '#ffffff')
        strokes.push({ type: 'ellipse', x: cx, y: cy, r1: b.d / 2 - 0.3, r2: b.d / 2 - 0.3, lineColor: l ? mix(l.color, 0.45) : C.tag, lineWidth: 0.6 })
      }
    })
  }
  // In a narrow column (the academic name column, four cards in a row) the capsule's
  // padding closes up before its name is set smaller (23 October 2026).
  const TIGHT = { ...BUBBLE, padL: 3, mid: 2.4, padR: 3.6 }
  /** The size a level capsule will take in `maxW`: { w, h }, plus its name as one line (set smaller if need be) and its padding. */
  const pillFit = (value, maxW) => {
    const l = levelInfo(settings, value)
    const fitWith = (b) => {
      const fixed = b.padL + bubblesW() + b.mid + b.padR
      const one = oneLine(l ? nameIn(l) : t.notYet, F.pill, maxW - fixed, { bold: true, color: l ? l.color : C.emptyText, min: 0.78 })
      return { l, one, b, w: fixed + one.width, h: PILL_H, full: one.node.text === (l ? nameIn(l) : t.notYet) }
    }
    const f = fitWith(BUBBLE)
    return f.one.node.fontSize < F.pill - 0.01 ? fitWith(TIGHT) : f
  }
  /** Level capsule; `align` 'right' or 'center' puts its right edge or middle at x. Returns { w, h }. */
  const pill = (value, x, y, maxW, align = 'left') => {
    const f = pillFit(value, maxW)
    const { l, w, h, b } = f
    const left = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x
    rect(left, y, w, h, { r: h / 2, fill: l ? mix(l.color, 0.85) : C.empty })
    bubbleRow(value, left + b.padL, y + h / 2)
    put(left + b.padL + bubblesW() + b.mid, midTop(y + h / 2, f.one.node.fontSize), f.one.width + 1, f.one.node)
    return { w, h }
  }

  /**
   * A section: a pale panel in the section's colour, `h` tall, under a solid
   * title band with a white icon badge and the title (and a subtitle on the right).
   * No outline: the panel's colour holds the section together.
   */
  const section = (x, y, w, h, theme, text, sub) => {
    rect(x, y, w, h, { r: R, fill: mix(theme.accent, PANEL) })
    fills.push({ type: 'path', d: roundedPath(x, y, w, BAR, { tl: R, tr: R }), color: theme.accent })
    badge(theme.icon, x + 11.5, y + BAR / 2, 10.5, '#ffffff', theme.accent)
    const tw = putLine(x + 21, midTop(y + BAR / 2, F.section, false, HF), w - 29, text, F.section, { bold: true, color: '#ffffff', font: HF })
    if (sub) putLine(x + 21 + tw + 10, midTop(y + BAR / 2, F.sectionSub), w - 39 - tw, sub, F.sectionSub, { color: mix(theme.accent, 0.82), italics: true, align: 'right' })
  }

  // =========================================================================
  // Masthead: the logo on the left; the title, and the period, programme and
  // date on one line, on the right; a blue-to-green rule underneath. Since 23
  // October 2026 (Bowen) the logo is larger and sits across the rule's height; the rule
  // starts just after it (it ran through the logo until later that day). The title and
  // its line stand on the rule. The student's photo and name below keep clear of the
  // wave (logoFoot).
  // The Global Program page grouped by teacher has wider margins at the top and bottom
  // (Bowen, 19 November 2026: "more spacing to the margins (top/bottom) ... so it doesn't feel
  // as cramped"): the masthead comes down MARGIN.top and the footer up MARGIN.bottom.
  const MARGIN = own && template.byTeacher ? { top: 14, bottom: 12 } : { top: 0, bottom: 0 }
  const logoY = LOGO.top + MARGIN.top
  const logoH = LOGO.w * LOGO.aspect
  const ruleY = RULE_Y + MARGIN.top
  nodes.push({ absolutePosition: { x: X + LOGO.left, y: logoY }, image: 'logo', width: LOGO.w, height: logoH })
  /** The lowest point of the logo's artwork between x0 and x1 (from the margin); -Infinity outside it. */
  const logoFoot = (x0, x1) => {
    const n = LOGO.foot.length
    const k0 = Math.max(0, Math.floor(((x0 - LOGO.left) / LOGO.w) * n))
    const k1 = Math.min(n - 1, Math.floor(((x1 - LOGO.left) / LOGO.w) * n))
    return x1 < LOGO.left || k0 > n - 1 ? -Infinity : logoY + logoH * Math.max(...LOGO.foot.slice(k0, k1 + 1))
  }
  const reportDate = report.report_date
    ? new Date(`${report.report_date}T00:00:00`).toLocaleDateString(vi ? 'vi-VN' : 'en-GB', { day: 'numeric', month: vi ? 'numeric' : 'long', year: 'numeric' })
    : ''
  const RW = 340
  // A template may have its own title (the Global Program Report).
  putLine(X + W - RW, ruleY - 31, RW, (vi && (template.docTitle_vi || org.docTitle_vi)) || template.docTitle || org.docTitle || '', F.docTitle, { bold: true, color: C.navy, font: HF, align: 'right' })
  // A year range takes an en dash in print: 2026–2027.
  const schoolYear = String(report.school_year || '').replace(/^(\d{4})-(\d{4})$/, '$1–$2')
  const program = (vi && template.program_vi) || template.program || template.name || ''
  const stay = programReport ? stayLine(student, lang) : ''
  const subline = [
    { text: stay || `${periodLabel(report.period_label, lang)}  ·  ${schoolYear}`, bold: true, color: THEME.academic.deep },
    // The Global Program page names the program in its title, so its line has the stay's length instead.
    ...(own ? [stayLength(student, lang), reportDate] : [program, reportDate]).filter(Boolean).map((x) => ({ text: `   ·   ${x}`, color: C.muted })),
  ]
  putLine(X + W - RW, ruleY - 11, RW, subline, F.period, { align: 'right' })
  const ruleX = X + LOGO.left + LOGO.w * LOGO.crest + RULE.gap
  rect(ruleX,ruleY + 0.65 - RULE.h / 2, X + W - ruleX, RULE.h, { r: RULE.h / 2, gradient: RULE.colors })

  // =========================================================================
  // The foot of the page, worked out first, as what it takes comes off the room the
  // sections share. Since 23 October 2026 (Bowen: the motto left the page) the footer
  // holds the closing message on the left and the legal line on the right, and above it
  // a band holds the level key on the left (it was five tiles under the masthead) and
  // the signature blocks on the right (the closing message was there).
  const legal = org.legalLine || ''
  const legalW = legal ? M.width({ text: legal, ...T(F.foot, { pitch: 1 }) }) : 0
  // A template may have its own closing line (the Global Program's thanks for the stay, which names the child twice).
  const closing = curly(((vi && (template.closing_vi || org.closing_vi)) || template.closing || org.closing || '').replaceAll('{nickname}', nick).replace('{name}', student?.full_name || ''))
  const closingW = W - (legal ? legalW + 16 : 0)
  const closingStyle = (s) => T(s, { italics: true, color: THEME.academic.deep, pitch: 1.2 })
  // One line beside the legal line, a little smaller if need be; else two, broken between the sentences.
  const closingSize = closing ? [6.6, 6.4, 6.2, 6, F.closingMin].find((s) => M.width({ text: closing, ...closingStyle(s) }) <= closingW) : F.closing
  const stop = closing.indexOf('. ')
  const closingText = closingSize || stop < 0 ? closing : `${closing.slice(0, stop + 1)}\n${closing.slice(stop + 2)}`
  const closingNode = { text: closingText, ...closingStyle(closingSize || F.closing) }
  const footLines = closing ? Math.max(1, Math.round(M.height(closingNode, closingW) / ((closingSize || F.closing) * 1.2))) : 1
  const footY = FOOT_Y - MARGIN.bottom - (footLines - 1) * F.closing * 1.2

  // The signature blocks, side by side at the right: each signature above its line, the
  // name and role below it.
  const sigs = reportSignatures(schedule, report)
  const SIG_GAP = 16
  const sigW = sigs.length ? Math.min(SIG_W, (W * 0.42 - SIG_GAP * (sigs.length - 1)) / sigs.length) : 0
  const sigsW = sigs.length ? sigs.length * sigW + SIG_GAP * (sigs.length - 1) : 0
  // The key: the label tile, then a line per level, with its bubbles, name and what it
  // means (its description from Report settings) in columns. Descriptions are set a
  // little smaller rather than wrap, and wrap only below F.levelDescMin.
  const keyW = W - (sigsW ? sigsW + 22 : 0)
  const KB = { d: 4, gap: 1.05 }
  const levelNameW = Math.max(0, ...levels.map((l) => M.width({ text: nameIn(l), ...T(F.level, { bold: true, pitch: 1 }) })))
  const keyBubblesX = X + KEY_LABEL + 7
  const descX = keyBubblesX + bubblesW(KB) + 4 + levelNameW + 7
  const descW = X + keyW - descX
  const descOf = (l) => ((vi && l.desc_vi) || l.desc || '').trim()
  const descNode = (l, size) => ({ text: descOf(l), ...T(size, { color: C.muted, pitch: 1.15 }) })
  const descSize = sizesOf({ base: F.levelDesc, min: F.levelDescMin }).find((s) => levels.every((l) => !descOf(l) || M.width(descNode(l, s)) <= descW)) ?? F.levelDescMin
  const keyRows = levels.map((l) => KEY_PITCH + (descOf(l) ? Math.max(0, Math.round(M.height(descNode(l, descSize), descW) / (descSize * 1.15)) - 1) * descSize * 1.15 : 0))
  const keyH = sum(keyRows)
  const bandH = Math.max(keyH, sigs.length ? 36 : 0)
  // `let`: the Global Program page grouped by teacher moves the band up to follow a short page.
  let bandY = footY - FOOT_GAP - bandH

  // =========================================================================
  // The foot of the page, drawn last by both pages (the regular one and the Global
  // Program one): drawFoot().
  const drawFoot = () => {
    // The band above the footer. On the left the level key: the whole scale in order,
    // first steps to the top, each level's bubbles and name in its colour, then what it
    // means. Every capsule on the page reads from it.
    const lastCy = bandY + bandH - KEY_PITCH / 2 // the middle of the band's last line
    if (levels.length) {
      const ky0 = bandY + bandH - keyH
      rect(X, ky0, KEY_LABEL, keyH, { r: 5, fill: C.keyFill })
      const label = { text: t.levelsKey.toUpperCase(), ...T(5.9, { bold: true, color: C.muted, spacing: 0.5, pitch: 1.15, align: 'center' }) }
      put(X + 3, ky0 + (keyH - M.height(label, KEY_LABEL - 6)) / 2 + 0.4, KEY_LABEL - 6, label)
      let ky = ky0
      levels.forEach((l, i) => {
        const cy = ky + KEY_PITCH / 2
        bubbleRow(l.value, keyBubblesX, cy, KB)
        putLine(keyBubblesX + bubblesW(KB) + 4, midTop(cy, F.level), levelNameW + 1, nameIn(l), F.level, { bold: true, color: l.color })
        if (descOf(l)) put(descX, midTop(cy, descSize), descW, descNode(l, descSize))
        ky += keyRows[i]
      })
    }

    // On the right the signature blocks: the signature (Setup > Signatures) above the line,
    // the name and role below it, the role on the key's last line.
    const sigX0 = X + W - sigsW
    const roleTop = midTop(lastCy, F.role, true)
    const sigLineY = roleTop - F.sig * HEAD_METRICS.LINE - 3.2
    // A signature line's own signature (Setup > Signatures): the one saved under the same title
    // and name ("Ms. Thắm N"), or else the only one that prints the same ("Ms. Thắm").
    const signatureOf = (name) => {
      const full = (sg) => `${sg.title} ${sg.name}`.trim()
      const exact = signatures.filter((sg) => full(sg).toLowerCase() === String(name || '').trim().toLowerCase())
      if (exact.length === 1) return exact[0]
      const near = signatures.filter((sg) => printedTeacher(full(sg)).toLowerCase() === printedTeacher(name).toLowerCase())
      return near.length === 1 ? near[0] : null
    }
    const INK_H = 26 // the tallest a signature prints, its foot a little below the line
    sigs.forEach((sg, i) => {
      const sx = sigX0 + i * (sigW + SIG_GAP)
      // The signature as large as the room above the line allows, its foot just below the line.
      const ink = sg.name ? signatureOf(sg.name) : null
      if (ink?.w > 0 && ink?.h > 0) {
        const scale = Math.min(INK_H / ink.h, (sigW - 6) / ink.w, (sigLineY + 3 - bandY + 3) / ink.h)
        nodes.push({ absolutePosition: { x: sx + 3, y: sigLineY + 3 - ink.h * scale }, image: ink.key, width: ink.w * scale, height: ink.h * scale })
      }
      line(sx, sigLineY, sx + sigW, sigLineY, { color: C.sigLine, lw: 0.7, cap: 'round' })
      if (sg.name) putLine(sx, sigLineY + 2.4, sigW, printedTeacher(sg.name), F.sig, { bold: true, color: C.navy, font: HF })
      putLine(sx, roleTop, sigW, roleLabel(sg.role, lang).toUpperCase(), F.role, { bold: true, color: C.muted, spacing: 0.5 })
    })

    // =========================================================================
    // Footer: the closing message on the left, the legal line on the right, on the
    // closing message's last line.
    line(X, footY, X + W, footY, { color: C.line, lw: 0.6 })
    const footBase = footY + 3.5 + ASC * F.closing + (footLines - 1) * F.closing * 1.2
    if (closing) put(X, footY + 3.5 + ASC * (F.closing - closingNode.fontSize), closingW, closingNode)
    if (legal) putLine(X + W - legalW - 1, footBase - ASC * F.foot, legalW + 1, legal, F.foot, { color: C.muted })
  }

  // =========================================================================
  // Prepare the parts that share the page's height.
  const startY = ruleY + 1.3 + TOP_GAP
  const photoD = 52
  const hrX = X + 152
  const hrW = X + W - hrX
  const infoX = X + photoD + 8
  const infoW = (showHomeroom ? hrX : X + W) - 8 - infoX
  const HR_TOP = 15
  const HR_PAD = 4.5
  // The full name, the largest words on the page after the title: on one line where it
  // fits (set smaller if need be). A longer one breaks before the first name ("Bùi
  // Nguyễn / Nhã Vy"), or else where the two lines come out most even, so no word is
  // left on a line of its own.
  const fullName = student?.full_name || report.student_name || ''
  const nameStyle = (s) => T(s, { bold: true, color: C.navy, pitch: 1.08, font: HF })
  const fullW = (text, s) => M.width({ text, ...nameStyle(s) })
  const nameBreak = (s) => {
    const words = fullName.split(/\s+/).filter(Boolean)
    const splits = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])
      .filter((p) => p.every((l) => fullW(l, s) <= infoW))
    const longer = (p) => Math.max(fullW(p[0], s), fullW(p[1], s))
    const best = splits.find((p) => foldName(p[1]) === foldName(nick)) || splits.sort((a, b) => longer(a) - longer(b))[0]
    return best && best.join('\n')
  }
  const nameText = [F.name, 14, 13, 12].map((s) => fullW(fullName, s) <= infoW && { s, text: fullName }).find(Boolean)
    || [14, 13, 12, 11, 10.5, 10].map((s) => nameBreak(s) && { s, text: nameBreak(s) }).find(Boolean)
    || { s: 10, text: fullName }
  const nameNode = { text: nameText.text, ...nameStyle(nameText.s) }
  const fullH = M.height(nameNode, infoW)
  const infoPitch = F.info * 1.3
  const infoLines = [
    student?.nickname && !nicknameInName(student.nickname, fullName, nick) && { text: `“${student.nickname}”`, style: { color: C.muted } },
    { text: yearGroup, style: { bold: true, color: THEME.academic.deep } },
    // A partial-day student joins after the morning (academic) lessons, which is why the page has none.
    partialFrom(student) && { text: [`${t.partialDay} `, { text: partialFrom(student), bold: true }], style: { color: C.muted } },
  ].filter(Boolean)
  // The photo and the name block, centred on each other and in the homeroom row, but
  // below the logo's wave, which hangs under the rule over the photo and the start of
  // the name. Where the wave is lower than the centred column, the column sits under it
  // and the row grows to hold it.
  const infoH = fullH + 3 + infoLines.length * infoPitch
  const colH = Math.max(photoD, infoH)
  const clearTop = Math.max(
    logoFoot(0, photoD) + LOGO_CLEAR - (colH - photoD) / 2,
    logoFoot(infoX - X, infoX - X + infoW) + LOGO_CLEAR - (colH - infoH) / 2,
  )
  const studentNeed = Math.max(colH + 8, clearTop - startY + colH + 3)
  // The homeroom teacher signs the comment ("— Mr. Caleb"), on a line of its own below it,
  // or at the end of its last line where that line leaves room, which costs no height.
  const HR_SIGN = homeroomTeacher ? 10 : 0
  const signature = homeroomTeacher ? `— ${homeroomTeacher}` : ''
  const signOnLast = (s) => !!signature && M.height(boxNode(homeroom, s, `${homeroom.content}\u2003\u2003${signature}`), homeroom.w) <= M.height(boxNode(homeroom, s), homeroom.w) + 0.5
  const signRoom = (s) => (signOnLast(s) ? 0 : HR_SIGN)
  const homeroom = { ...BODY, name: 'Homeroom teacher comment', x: hrX + 10, w: hrW - 15, ...picked(report.homeroom_note, report.homeroom_note_vi) }

  // =========================================================================
  // The Global Program page (since 18 November 2026; Bowen: "it doesn't need to look so much
  // like the main student templates"), built around Seth's four questions for the Global
  // reports. Below the student and the homeroom comment ("About Mai's stay", optional):
  // English in Class, his questions 2 and 3 as ratings (optional); Subjects, one row for each
  // area that takes a comment, with the academic rows' name column, the comment (questions 1 to
  // 3) and a green Next steps box (question 4); and Also Joined, the areas with a level only,
  // two to a line. The homeroom comment, the comments and the next steps share one text size,
  // the largest at which the page fits. The key, signatures and footer are the regular page's.
  // Since 19 November 2026 (`byTeacher`) a row is a teacher's instead of a subject's: the
  // teacher's name and each of their classes with its level, then their one comment and next
  // steps; with less to write, the comments may be set up to 9pt.
  if (own) {
    const commentOf = (s) => writingFor(settings, s.subject_key, report.year_group, report).comment
    const all = [...tiers.academic, ...tiers.specialist, ...tiers.vocational]
    const grouped = !!template.byTeacher
    const tGroups = grouped ? teacherGroups(settings, report, sections, teachers).groups : []
    const subjects = grouped ? tGroups.map((g) => g.lead) : all.filter(commentOf)
    const others = all.filter((s) => !commentOf(s))
    const groups = optionalPart(settings, report, 'skills') && !skillsRated(report) ? [] : skillGroupsFor(settings, report)
    const SUBJ = THEME.academic
    const NEXT = THEME.vocational
    // Nursery and Kindergarten rate their own report's learner skills (How I Learn), the others English in Class.
    const SKILLS = template.earlyYears ? THEME.skills : { ...THEME.skills, icon: 'languages' }
    const skillsTitle = title(template.earlyYears ? 'skillsEarly' : 'skills')
    const NAME_W = 80
    const colW = NAME_W - 4
    const bx = X + PAD + NAME_W + 4
    const bw = X + W - PAD - bx
    const ROW_MIN = 46
    const NS = { gap: 4, padX: 5, padY: 2.5 } // the Next steps box: the space above it and its padding
    const HEAD_STYLE = { bold: true, color: C.navy, font: HF }

    // The lead of a name ("Intensive English in") as a small line, on two lines if need be (the
    // Vietnamese lead breaks before "theo chủ đề"), as on the regular page.
    const leadOf = (text, w, color, align) => {
      let lead = null
      for (const size of [F.lead, 6, 5.6]) {
        const style = T(size, { color, pitch: 1.12, ...(align && { align }) })
        let node = { text, ...style }
        if (M.height(node, w) > size * 1.12 + 0.5) node = { text: text.replace(/ (theo chủ đề)$/u, '\n$1'), ...style }
        lead = { node, h: M.height(node, w) }
        if (lead.h <= size * 1.12 * 2 + 0.5) break
      }
      return lead
    }
    // A teacher's row (byTeacher, Bowen 19 November 2026: the classes go "under the section of the
    // writing ... a bit better spaced"): on the left their first class's icon and the teacher's name, as a subject's
    // icon and name were; on the right the comment, Next steps, then the teacher's classes in a
    // strip, each with its icon, name and level as in Also Joined: three to a line where every class
    // on the page fits that way, else two.
    const CL = { gap: 7, row: 21, colGap: 14, badge: 15, name: 8.2, badgeD: 24 }
    const classOf = (s) => {
      const c = { s, sub: areaOf(s.subject_key), ...nameParts(nameIn(areaOf(s.subject_key))) }
      // The name block's width (the small lead line or the name, whichever is wider), so the level can follow it.
      c.blockW = Math.max(M.width({ text: c.head, ...T(CL.name, { ...HEAD_STYLE, pitch: 1 }) }), c.lead ? M.width({ text: c.lead, ...T(F.lead, { pitch: 1 }) }) : 0)
      return c
    }
    const classNeed = (c) => CL.badge + 5 + M.width({ text: c.head, ...T(CL.name, { ...HEAD_STYLE, pitch: 1 }) }) + 8 + pillFit(c.s.level, 200).w
    const cellW = (cols) => (bw - (cols - 1) * CL.colGap) / cols
    const stripCols = grouped && tGroups.every((g) => g.sections.every((s) => classNeed(classOf(s)) <= cellW(3))) ? 3 : 2
    const stripH = (g) => Math.ceil(g.sections.length / stripCols) * CL.row
    const rows = subjects.map((s, gi) => {
      const sub = areaOf(s.subject_key)
      const g = grouped ? tGroups[gi] : null
      const who = g ? (g.teacher || sub.name) : sub.name
      const comment = { ...BODY, name: `${who} comment`, x: bx, w: bw, ...picked(s.comment, s.comment_vi) }
      const next = { ...BODY, name: `${who} next steps`, x: bx + NS.padX, w: bw - 2 * NS.padX, label: `${title('nextSteps')}:`, labelColor: NEXT.deep, ...picked(s.next_focus, s.next_focus_vi) }
      if (g) {
        // The teacher's name under the badge, on two lines if need be (a name shared by two teachers).
        const nameNode = { text: g.teacher || '', ...T(F.title, { ...HEAD_STYLE, pitch: 1.1, align: 'center' }) }
        const nameH = g.teacher ? M.height(nameNode, colW) : 0
        const textH = CL.badgeD + (g.teacher ? 4 + nameH : 0)
        return { s, sub, g, comment, next, nameNode, textH, classes: g.sections.map(classOf), strip: stripH(g) }
      }
      const { lead: leadText, head } = nameParts(nameIn(sub))
      const lead = leadText ? leadOf(leadText, colW, SUBJ.deep, 'center') : null
      let wrap = null
      for (const size of [F.title, 8.6, 8, 7.4]) {
        const style = T(size, { ...HEAD_STYLE, pitch: 1.1, align: 'center' })
        let node = { text: head, ...style }
        if (vi && M.height(node, colW) > size * 1.1 + 0.5) node = { text: head.replace(/ (?=\S+ \S+$)/u, '\n'), ...style }
        wrap = { node, h: M.height(node, colW) }
        if (wrap.h <= size * 1.1 * 2 + 0.5) break
      }
      const teacher = teacherOf(s)
      const leadH = lead ? lead.h + 0.6 : 0
      const nameH = leadH + wrap.h
      const textH = nameH + (teacher ? 1.5 + F.teacher * LINE : 0) + 4 + pillFit(s.level, colW).h
      return { s, sub, comment, next, teacher, lead, leadH, wrap, nameH, textH }
    })

    // What each part needs at comment size `s` (and the spacing S in force).
    const commentH = (r, s) => M.height(boxNode(r.comment, s), bw)
    const nextH = (r, s) => M.height(boxNode(r.next, s), r.next.w) + 2 * NS.padY
    const rowNeed = (r, s) => Math.max(ROW_MIN, r.textH + S.padT + 3, S.padT + commentH(r, s) + NS.gap + nextH(r, s) + (r.g ? CL.gap + r.strip : 0) + S.padB)
    const iconRow = (r, d) => (r.g ? 0 : r.textH + S.padT + S.padB + 6 + d)
    const SKILL_TOP = 13
    const maxItems = Math.max(0, ...groups.map((g) => g.items.length))
    const skillsNeed = groups.length ? BAR + SKILL_TOP + maxItems * 10.8 + 2 : 0
    const ALSO_ROW = 21
    const alsoNeed = others.length ? BAR + 3 + Math.ceil(others.length / 2) * ALSO_ROW + 2 : 0
    const homeroomNeed = (s) => (showHomeroom ? Math.max(studentNeed, HR_TOP + M.height(boxNode(homeroom, s), homeroom.w) + signRoom(s) + HR_PAD) : studentNeed)
    const subjectsNeed = (s, d = 0) => (rows.length ? BAR + sum(rows.map((r) => Math.max(rowNeed(r, s), d ? iconRow(r, d) : 0))) : 0)
    const total = (s, d = 0) => {
      const p = [homeroomNeed(s), skillsNeed, subjectsNeed(s, d), alsoNeed].filter(Boolean)
      return sum(p) + S.gap * (p.length - 1)
    }
    const avail = bandY - BAND_GAP - startY
    // The largest comment size at which the page fits as a full page, then the spacing opens
    // as far as it can with room kept for a good-sized subject icon (as on the regular page).
    const bodySizes = sizesOf({ base: grouped ? 9.5 : F.body, min: F.bodyMin })
    const body = bodySizes.find((s) => total(s) <= avail) ?? bodySizes[bodySizes.length - 1]
    const steps = Array.from({ length: LOOSE_STEPS + 1 }, (_, k) => (LOOSE_STEPS - k) / LOOSE_STEPS)
    loosen(steps.find((tt) => { loosen(tt); return total(body, grouped ? 0 : ICON_FLOOR) <= avail }) ?? 0)
    checks.bodySize = body
    checks.pitch = BODY.style.pitch
    checks.spare = Math.round((avail - total(body)) * 10) / 10

    // Room to spare: first room for a large icon in every subject row, then a little more for
    // the homeroom row, the ratings and each row (at most 30pt a row); anything left is white
    // space above the key, so no panel stands half empty (as on a regular partial-day page).
    let spare = Math.max(0, avail - total(body))
    const rowH = rows.map((r) => rowNeed(r, body))
    // Text past its limit that does not fit even at the smallest size: the rows give up the
    // difference (the fullest ones), and their comments are cut and reported, as elsewhere.
    const over = total(body) - avail
    if (over > 0 && rows.length) shareHeight(rowH, Math.max(0, sum(rowH) - over)).forEach((v, i) => { rowH[i] = v })
    const extra = rows.map((r, i) => (r.g ? 0 : Math.max(0, Math.max(ROW_COMFY, iconRow(r, 24)) - rowH[i])))
    const part = sum(extra) ? Math.min(1, spare / sum(extra)) : 0
    rows.forEach((_, i) => { rowH[i] += extra[i] * part })
    spare -= sum(extra) * part
    const grow = (cap) => { const g = Math.min(cap, spare); spare -= g; return g }
    // A page grouped by teacher has less text, so its room is shared through the page in one even
    // rhythm (Bowen, 19 November 2026: "more padding and better spacing thruout the doc", then
    // "cutting down on the dead space"): about 40% to the gaps between its parts, half a gap under
    // the masthead and half above the key (up to 12pt each), a little to the homeroom row and the
    // ratings, then up to 12pt to each teacher's row (half above, half below its content). What is
    // left after that is shared by the gaps too (up to 24pt each), so no part stands half empty.
    const panels = [true, groups.length, rows.length, others.length].filter(Boolean).length
    const pool = spare
    let GX = grouped ? Math.min(12, (pool * 0.4) / panels) : 0
    spare -= GX * panels // half a gap under the masthead and half above the key
    const hrH = homeroomNeed(body) + (showHomeroom ? grow(grouped ? Math.min(10, pool * 0.08) : 14) : 0)
    const skH = skillsNeed + (groups.length ? grow(grouped ? Math.min(12, pool * 0.1) : 12) : 0)
    rows.forEach((_, i) => { rowH[i] += grow(Math.min(grouped ? 12 : 30, spare / Math.max(1, rows.length - i))) })
    const alH = alsoNeed + (others.length ? grow(8) : 0)
    if (grouped && spare > 0) { const more = Math.min(24 - GX, spare / panels); GX += more; spare -= more * panels }

    // The student, the photo and the homeroom comment, as on the regular page.
    let y = startY + GX / 2
    const colTop = Math.max(y + (hrH - colH) / 2, clearTop)
    const photoY = colTop + (colH - photoD) / 2
    if (photoKey) {
      nodes.push({ absolutePosition: { x: X, y: photoY }, image: photoKey, width: photoD, height: photoD })
    } else {
      circle(X + photoD / 2, photoY + photoD / 2, photoD / 2, C.photoFill)
      strokes.push({ type: 'ellipse', x: X + photoD / 2, y: photoY + photoD / 2, r1: photoD / 2 - 1.2, r2: photoD / 2 - 1.2, lineColor: C.photoRing, lineWidth: 2.4 })
      const initials = (student?.full_name || '?').split(' ').filter(Boolean).map((w) => w[0]).slice(-2).join('').toUpperCase()
      put(X, midTop(photoY + photoD / 2, 14, true, HF), photoD, { text: initials, ...T(14, { bold: true, color: C.initials, align: 'center', pitch: 1, font: HF }) })
    }
    let infoY = colTop + (colH - infoH) / 2
    put(infoX, infoY, infoW, nameNode)
    infoY += fullH + 3
    infoLines.forEach((l) => { put(infoX, infoY, infoW, oneLine(l.text, F.info, infoW, l.style).node); infoY += infoPitch })
    if (showHomeroom) {
      rect(hrX, y, hrW, hrH, { fill: C.homeroomFill })
      rect(hrX, y, 2.6, hrH, { fill: THEME.academic.accent })
      kicker(hrX + 10, y + 6, hrW - 15, title('homeroom'), C.homeroomInk)
      placeBoxes([{ ...homeroom, base: body, y: y + HR_TOP, h: hrH - HR_TOP - signRoom(body) - HR_PAD }])
      if (signature) {
        const textH = M.height(boxNode(homeroom, body), homeroom.w)
        const below = hrH - HR_TOP - HR_PAD - textH >= HR_SIGN
        const lastTop = y + HR_TOP + textH - body * BODY.style.pitch
        const signY = below ? y + hrH - HR_PAD - HR_SIGN + 1 : lastTop + (body - F.hrSign) * ASC
        putLine(hrX + 10, signY, hrW - 15, signature, F.hrSign, { italics: true, color: C.homeroomInk, align: 'right' })
      }
    }
    y += hrH + S.gap + GX

    // English in Class: the two groups of ratings side by side.
    if (groups.length) {
      section(X, y, W, skH, SKILLS, skillsTitle)
      const x = X + PAD
      const w = W - 2 * PAD
      const gGap = 16
      const gw = (w - gGap * (groups.length - 1)) / groups.length
      const itemsTop = y + BAR + SKILL_TOP
      const ih = Math.min(grouped ? 15 : 13, (y + skH - 2 - itemsTop) / Math.max(1, maxItems))
      groups.forEach((g, gi) => {
        const gx = x + gi * (gw + gGap)
        kicker(gx, y + BAR + 2.5, gw, nameIn(g), SKILLS.deep)
        g.items.forEach((it, k) => {
          const iy = itemsTop + k * ih
          const cy = iy + ih / 2
          if (k > 0) line(gx, iy, gx + gw, iy, { color: mix(SKILLS.accent, 0.82), lw: 0.5 })
          icon(it.icon, gx, cy - 4, 8, SKILLS.accent)
          const SB = { d: 4.6, gap: 1.2 }
          putLine(gx + 11.5, midTop(cy, F.skill), gw - 11.5 - bubblesW(SB) - 6, nameIn(it), F.skill)
          bubbleRow(report.skills?.[it.key], gx + gw - bubblesW(SB), cy, SB)
        })
      })
      y += skH + S.gap + GX
    }

    // Subjects: a row each, the name column on the left, the comment, then Next steps on a pale green panel.
    if (rows.length) {
      const h = BAR + sum(rowH)
      section(X, y, W, h, SUBJ, title('subjects'), title('subjectsNote'))
      const iconD = grouped ? 0 : Math.min(ICON_MAX, ...rows.map((r, i) => rowH[i] - S.padT - S.padB - 6 - r.textH))
      checks.iconSize = iconD >= 14 ? Math.floor(iconD) : 0
      const boxes = []
      let ry = y + BAR
      rows.forEach((r, i) => {
        if (i > 0) line(X + PAD, ry, X + W - PAD, ry, { color: mix(SUBJ.accent, 0.75), lw: 0.6 })
        const nx = X + PAD
        const mid = nx + colW / 2
        // A teacher's row that has grown keeps its content in the middle, the room shared above and below.
        const lift = r.g ? Math.max(0, (rowH[i] - rowNeed(r, body)) / 2) : 0
        let cy = ry + S.padT + 0.5 + lift
        if (r.g) {
          // The teacher: the icon of their first class in a circle (as a subject's row had), then the name.
          const d = CL.badgeD
          circle(mid, cy + d / 2, d / 2, '#ffffff')
          strokes.push({ type: 'ellipse', x: mid, y: cy + d / 2, r1: d / 2 - 0.4, r2: d / 2 - 0.4, lineColor: SUBJ.edge, lineWidth: 0.8 })
          icon(r.classes[0].sub.icon, mid - d * 0.29, cy + d * 0.21, d * 0.58, SUBJ.accent)
          if (r.g.teacher) put(nx, cy + d + 4, colW, r.nameNode)
        }
        if (!r.g && iconD >= 14) {
          circle(mid, cy + iconD / 2, iconD / 2, '#ffffff')
          strokes.push({ type: 'ellipse', x: mid, y: cy + iconD / 2, r1: iconD / 2 - 0.4, r2: iconD / 2 - 0.4, lineColor: SUBJ.edge, lineWidth: 0.8 })
          icon(r.sub.icon, mid - iconD * 0.29, cy + iconD * 0.21, iconD * 0.58, SUBJ.accent)
          cy += iconD + 5
        }
        if (!r.g) {
          if (r.lead) put(nx, cy, colW, r.lead.node)
          put(nx, cy + r.leadH, colW, r.wrap.node)
          cy += r.nameH
          if (r.teacher) {
            putLine(nx, cy + 1.5, colW, r.teacher, F.teacher, { color: C.muted, align: 'center' })
            cy += 1.5 + F.teacher * LINE
          }
          pill(r.s.level, mid, cy + 4, colW, 'center')
        }
        // The comment, then the Next steps panel right under it; any room left stays below.
        const top = ry + S.padT + lift
        const nh = nextH(r, body)
        const ch = Math.max(body * 1.3, Math.min(commentH(r, body), rowH[i] - 2 * lift - S.padT - S.padB - NS.gap - nh - (r.g ? CL.gap + r.strip : 0)))
        boxes.push({ ...r.comment, base: body, y: top, h: ch })
        const ny = top + ch + NS.gap
        rect(bx, ny, bw, nh, { r: 3, fill: NEXT.tint })
        rect(bx, ny, 2.2, nh, { fill: NEXT.accent })
        boxes.push({ ...r.next, base: body, y: ny + NS.padY, h: nh - 2 * NS.padY })
        // The teacher's classes under the writing: icon, lead and name, level on the right of each cell.
        if (r.g) {
          const cw = cellW(stripCols)
          const sy = ny + nh + CL.gap
          // Every level in the teacher's strip starts at the same distance from its cell, just after the longest name.
          const blockW = Math.min(cw - CL.badge - 5 - 10 - 70, Math.max(...r.classes.map((c) => c.blockW)))
          r.classes.forEach((c, k) => {
            const cx = bx + (k % stripCols) * (cw + CL.colGap)
            const cy0 = sy + Math.floor(k / stripCols) * CL.row
            const midY = cy0 + CL.row / 2
            badge(c.sub.icon, cx + CL.badge / 2, midY, CL.badge, SUBJ.tint, SUBJ.accent)
            const tx = cx + CL.badge + 5
            const px = tx + blockW + 10
            pill(c.s.level, px, midY - PILL_H / 2, cx + cw - px)
            const tw = blockW + 4
            const nameTop = c.lead ? midY - (F.lead * 1.12 + CL.name * HEAD_METRICS.LINE) / 2 + F.lead * 1.12 : midTop(midY, CL.name, true, HF)
            if (c.lead) putLine(tx, nameTop - F.lead * 1.12, tw, c.lead, F.lead, { color: SUBJ.deep })
            putLine(tx, nameTop, tw, c.head, CL.name, HEAD_STYLE)
          })
        }
        ry += rowH[i]
      })
      placeBoxes(boxes)
      y += h + S.gap + GX
    }

    // Also Joined: the areas with a level only, two to a line: icon, lead, name and teacher, level.
    if (others.length) {
      section(X, y, W, alH, NEXT, title('alsoJoined'), title('alsoJoinedNote'))
      const gap = 16
      const cw = (W - 2 * PAD - gap) / 2
      // The widest name and teacher in the strip (grouped page): where every level starts.
      const alsoBlock = Math.min(cw - 20 - 10 - 80, Math.max(0, ...others.map((s) => {
        const { lead, head } = nameParts(nameIn(areaOf(s.subject_key)))
        const t = teacherOf(s)
        const nw = M.width({ text: head, ...T(F.cardTitle, { ...HEAD_STYLE, pitch: 1 }) }) + (t ? 5 + M.width({ text: t, ...T(F.teacher, { pitch: 1 }) }) : 0)
        return Math.max(nw, lead ? M.width({ text: lead, ...T(F.lead, { pitch: 1 }) }) : 0)
      })))
      const top = y + BAR + 3 + (alH - alsoNeed) / 2
      others.forEach((s, i) => {
        const col = i % 2
        const lineNo = Math.floor(i / 2)
        const cx = X + PAD + col * (cw + gap)
        const cy = top + lineNo * ALSO_ROW
        if (lineNo > 0 && col === 0) line(X + PAD, cy, X + W - PAD, cy, { color: mix(NEXT.accent, 0.8), lw: 0.5 })
        if (col === 1) line(cx - gap / 2, cy + 3, cx - gap / 2, cy + ALSO_ROW - 3, { color: mix(NEXT.accent, 0.8), lw: 0.5 })
        const sub = areaOf(s.subject_key)
        const { lead, head } = nameParts(nameIn(sub))
        const mid = cy + ALSO_ROW / 2
        badge(sub.icon, cx + 7.5, mid, 15, NEXT.tint, NEXT.accent)
        const tx = cx + 20
        // On a page grouped by teacher the level follows the name and teacher, lined up across the strip, as in the teachers' rows.
        const p = grouped ? pill(s.level, tx + alsoBlock + 10, mid - PILL_H / 2, cx + cw - tx - alsoBlock - 10) : pill(s.level, cx + cw, mid - PILL_H / 2, cw * 0.5, 'right')
        const tw = grouped ? alsoBlock + 4 : cw - 20 - p.w - 6
        const nameTop = lead ? cy + 2 + F.lead * 1.12 : midTop(mid, F.cardTitle, true, HF)
        if (lead) putLine(tx, cy + 2, tw, lead, F.lead, { color: NEXT.deep })
        const nw = putLine(tx, nameTop, tw, head, F.cardTitle, HEAD_STYLE)
        const teacher = teacherOf(s)
        // The teacher after the name, on its baseline.
        if (teacher && tw - nw - 5 > 20) putLine(tx + nw + 5, nameTop + F.cardTitle * HEAD_METRICS.ASC - F.teacher * ASC, tw - nw - 5, teacher, F.teacher, { color: C.muted })
      })
    }

    // A page grouped by teacher that ends well above the key brings the key and signatures up
    // under it, so the room left is at the foot of the page rather than in the middle.
    if (grouped) {
      const end = others.length ? y + alH : y - S.gap - GX
      bandY = Math.min(bandY, end + BAND_GAP + GX / 2)
    }
    drawFoot()
    return { fills, strokes, nodes, checks }
  }

  // Academic rows: the name column (subject tile, lead, name, teacher, level) on
  // the left, then the course description and the comment.
  const nameW = 80
  const colW = nameW - 4
  const bx = X + PAD + nameW + 4
  const bw = X + W - PAD - bx
  const ROW_MIN = 46
  // One or two lines, whichever the text needs.
  const lines = (b) => b.base * b.style.pitch * (M.height(boxNode(b, b.base), b.w) <= b.base * b.style.pitch + 0.5 ? 1 : 2)
  // The lead of a name ("Intensive English in") as a small line, on two lines if need be, a
  // little smaller: above the name in the academic name column and on the cards.
  const LEAD_SIZES = [F.lead, 6, 5.6]
  // The Vietnamese lead takes two lines in the academic name column. It breaks before
  // "theo chủ đề", so "tăng cường" stays together (23 October 2026).
  const leadBreak = (text) => text.replace(/ (theo chủ đề)$/u, '\n$1')
  const leadFit = (text, w, color, align) => {
    let lead = null
    for (const size of LEAD_SIZES) {
      const style = T(size, { color, pitch: 1.12, ...(align && { align }) })
      let node = { text, ...style }
      if (M.height(node, w) > size * 1.12 + 0.5) node = { text: leadBreak(text), ...style }
      lead = { node, h: M.height(node, w) }
      if (lead.h <= size * 1.12 * 2 + 0.5) break
    }
    return lead
  }
  const rows = tiers.academic.map((s) => {
    const area = areaOf(s.subject_key).name
    const note = noteFor(s.subject_key)
    // The course description on top (left out of a draft while it is still empty), then the comment.
    const topics = !programReport && (note?.description || '').trim()
      ? { ...TOPICS, name: `${area} course description`, labelColor: THEME.vocational.deep, x: bx, w: bw, ...picked(note.description, note.description_vi) }
      : null
    if (topics) topics.h = lines(topics)
    const comment = { ...BODY, name: `${area} comment`, x: bx, w: bw, ...picked(s.comment, s.comment_vi) }
    // The name column: a long name ("Communication & Language") wraps onto two lines, a
    // little smaller if need be, rather than being cut.
    const { lead: leadText, head: areaName } = nameParts(nameIn(areaOf(s.subject_key)))
    const lead = leadText ? leadFit(leadText, colW, THEME.academic.deep, 'center') : null
    let wrap = null
    for (const size of [F.title, 8.6, 8, 7.4]) {
      const style = T(size, { bold: true, color: C.navy, pitch: 1.1, font: HF, align: 'center' })
      let node = { text: areaName, ...style }
      // A Vietnamese name that wraps keeps its last two words together ("Hiểu biết về" /
      // "thế giới"): most Vietnamese words have two syllables, so a break between the last
      // two splits a word (23 October 2026).
      if (vi && M.height(node, colW) > size * 1.1 + 0.5) node = { text: areaName.replace(/ (?=\S+ \S+$)/u, '\n'), ...style }
      wrap = { node, h: M.height(node, colW) }
      if (wrap.h <= size * 1.1 * 2 + 0.5) break
    }
    const teacher = teacherOf(s)
    const leadH = lead ? lead.h + 0.6 : 0
    const nameH = leadH + wrap.h
    const textH = nameH + (teacher ? 1.5 + F.teacher * LINE : 0) + 4 + pillFit(s.level, colW).h
    const label = { teacher, lead, leadH, wrap, nameH, textH }
    return { s, topics, comment, label }
  })

  const cardTiers = ['specialist', 'vocational'].filter((k) => tiers[k].length)
  // A card holds an individual comment (specialist areas, and a vocational area
  // ticked for one, as Early Years Physical Development) or the course description.
  const commentCard = (s) => writingFor(settings, s.subject_key, report.year_group, report).comment
  // On a Global Program report a card without a comment holds only its name, teacher and level.
  const levelOnlyCard = (s) => programReport && !commentCard(s)
  // Each tier's cards share the panel's width (two areas make two wide cards, one
  // area one full-width card). Where a tier mixes the two kinds, a comment card
  // is half as wide again as a description card, so the longer comment and the
  // shorter description come out closer in height.
  const GUT = 12
  const cardWs = Object.fromEntries(cardTiers.map((k) => {
    // A level-only card (Global Program) needs less width still, so the comment beside it has more.
    const shares = tiers[k].map((s) => (commentCard(s) ? 1.5 : levelOnlyCard(s) ? 0.8 : 1))
    const free = W - 2 * PAD - GUT * (shares.length - 1)
    return [k, shares.map((v) => (free * v) / sum(shares))]
  }))
  // Card header: the icon badge, area name and level pill on one line under the
  // band. The teacher's name joins that line when it fits on every card of the
  // tier ('one'), else each card gives it a line of its own ('two'), so the
  // cards of a tier look alike and their text boxes line up. In narrow cards
  // (four in a tier, as the vocational areas of Years 2 to 7 since Movement
  // joined them) the area name would be cut beside the pill, so the pill moves
  // down to the teacher's line ('stacked'), or below it when a teacher's name
  // would be cut beside the pill ('stacked3': "Mr. Caleb & Ms. Thắm V").
  const CARD_HEAD = 3.5
  const HEAD_ONE = CARD_HEAD + PILL_H + 4 // text top when the teacher shares the title line
  const TEACHER_Y = CARD_HEAD + PILL_H + 0.5 // the teacher's own line, when needed
  const HEAD_TWO = TEACHER_Y + F.teacher * LINE + 1
  const STACK_PILL_Y = CARD_HEAD + PILL_H // the pill's top when it shares the teacher's line
  const STACK3_PILL_Y = HEAD_TWO + 0.5 // the pill's top on a line of its own, under the teacher
  const TX = 20 // the card title's indent, after the icon badge
  const TITLE_STYLE = { bold: true, color: C.navy, font: HF }
  // The lead of a name ("Intensive English in Technology", since 22 October 2026) prints
  // as a small line above the class name. Every card of the tier leaves the same room for
  // it, so the class names line up.
  const cards = Object.fromEntries(cardTiers.map((tier) => [tier, tiers[tier].map((s, i) => {
    const sub = areaOf(s.subject_key)
    // A fixed description (Movement) is the same on every report; the others are written each quarter.
    const fixed = fixedDescription(sub)
    const note = fixed || noteFor(s.subject_key)
    const desc = !commentCard(s)
    const cw = cardWs[tier][i]
    const teacher = teacherOf(s)
    const { lead, head } = nameParts(nameIn(sub))
    const kick = lead ? leadFit(lead, cw - TX, THEME[tier].deep) : null
    const titleW = M.width({ text: head, ...T(F.cardTitle, { ...TITLE_STYLE, pitch: 1 }) })
    const teacherW = teacher ? M.width({ text: teacher, ...T(F.teacher, { pitch: 1 }) }) : 0
    const pillBox = pillFit(s.level, cw * 0.55)
    // On the teacher's line ('stacked') the capsule may take the room the teacher leaves, and
    // where even that would cut the level's name ("Moving Beyond" in four cards in a row) it
    // takes a line of its own ('stacked3').
    const stackPillW = cw - TX - (teacher ? teacherW + 6 : 0)
    const pillBesideTeacher = pillFit(s.level, stackPillW).full
    const roomForTeacher = cw - TX - pillBox.w - 4 - titleW - 5
    const teacherBeside = !teacher || teacherW <= roomForTeacher
    // Beside the pill the name may be set a little smaller (as putLine does), but not cut.
    const titleBeside = oneLine(head, F.cardTitle, cw - TX - pillBox.w - 5, TITLE_STYLE).node.text === head
    // Likewise the teacher beside the pill, when the pill moves down to the teacher's line.
    const teacherBesidePill = !teacher || oneLine(teacher, F.teacher, cw - TX - pillBox.w - 5, { color: C.muted }).node.text === teacher
    // Or the teacher at the right of the lead's line ('lead'), where the lead takes one line and both fit.
    const leadW = !kick ? 0 : kick.h <= kick.node.fontSize * 1.12 + 0.5 ? M.width({ text: lead, ...T(kick.node.fontSize, { pitch: 1 }) }) : Infinity
    const teacherOnLead = !teacher || leadW + 8 + teacherW <= cw - TX
    // A comment is set at the shared body size; a course description in the smaller topics style.
    return {
      ...(desc ? { ...TOPICS, usual: F.topics } : BODY), s, sub, head, kick, teacher, titleW, teacherBeside, titleBeside, teacherBesidePill, teacherOnLead, pillH: pillBox.h, levelOnly: levelOnlyCard(s),
      pillFull: pillBox.full, stackPillW, pillBesideTeacher,
      name: `${sub.name} ${desc ? 'course description' : 'comment'}`, w: cw,
      label: desc ? t.topicsCovered : t.comment, labelColor: THEME[tier].deep,
      ...(desc ? picked(note?.description, note?.description_vi) : picked(s.comment, s.comment_vi)),
    }
  })]))
  const tierLayout = Object.fromEntries(cardTiers.map((k) => [k,
    !cards[k].every((c) => c.titleBeside && c.pillFull) ? (cards[k].every((c) => c.teacherBesidePill && c.pillBesideTeacher) ? 'stacked' : 'stacked3')
      : cards[k].every((c) => c.teacherBeside) ? 'one'
        // Since the five-bubble capsules (wider than the old pills, 23 October 2026), three cards
        // in a row rarely leave room for the teacher beside the name; the lead's line has it.
        : cards[k].some((c) => c.kick) && cards[k].every((c) => c.teacherOnLead) ? 'lead' : 'two']))
  const pillTop = { stacked: STACK_PILL_Y, stacked3: STACK3_PILL_Y }
  const kickH = Object.fromEntries(cardTiers.map((k) => [k, Math.max(0, ...cards[k].map((c) => c.kick?.h || 0))]))
  const cardTop = Object.fromEntries(cardTiers.map((k) => [k, kickH[k] +
    (tierLayout[k] in pillTop ? pillTop[tierLayout[k]] + Math.max(...cards[k].map((c) => c.pillH)) + 1.5 : tierLayout[k] === 'two' ? HEAD_TWO : HEAD_ONE)]))
  // A card's text height at comment size `s` (vocational cards keep their own size).
  const cardText = (c, s) => (c.levelOnly ? 0 : M.height(boxNode(c, c.body ? s : c.base), c.w))

  const reviews = reviewRows(settings, { report, sections, history, cohort })
  const periods = (settings.periods || []).map((p) => ({ ...p, short: p.label.replace(/Quarter\s*/i, 'Q').replace(/Semester\s*/i, 'S').replace(/Term\s*/i, 'T') }))
  // Optional learner skills (Global Program) with no level given are left off the page.
  const groups = optionalPart(settings, report, 'skills') && !skillsRated(report) ? [] : skillGroupsFor(settings, report)
  const maxItems = Math.max(0, ...groups.map((g) => g.items.length))
  const SCORE_HEAD = 13.5
  const SCORE_KEY = 10.5
  const SKILL_TOP = 13
  const midMin = Math.max(reviews.length ? BAR + SCORE_HEAD + reviews.length * 17 + SCORE_KEY : 0, groups.length ? BAR + SKILL_TOP + maxItems * 10.8 + 2 : 0)

  // Every part from the homeroom row down to the last card tier shares the page's
  // height down to the band of the key and signatures.
  const flexKeys = ['homeroom', ...(rows.length ? ['academic'] : []), ...(midMin ? ['mid'] : []), ...cardTiers]
  const flexAt = () => bandY - BAND_GAP - startY - S.gap * (flexKeys.length - 1)

  // A row's padding, and the course description with the rule under it.
  const rowFixed = (r) => S.padT + S.padB + (r.topics ? r.topics.h + S.rule : 0)
  const rowNeed = (r, s) => Math.max(ROW_MIN, r.label.textH + S.padT + 3, rowFixed(r) + M.height(boxNode(r.comment, s), bw) + 0.5)
  // A row with room for an icon of `d` above its name (a two-line name, as in the Early Years,
  // needs more), and with room for a 24pt one.
  const iconRow = (r, d) => r.label.textH + S.padT + S.padB + 6 + d
  const comfyRow = (r) => Math.max(ROW_COMFY, iconRow(r, 24))
  const needsAt = (s) => flexKeys.map((k) => {
    if (k === 'homeroom') return showHomeroom ? Math.max(studentNeed, HR_TOP + M.height(boxNode(homeroom, s), homeroom.w) + signRoom(s) + HR_PAD) : studentNeed
    if (k === 'academic') return BAR + sum(rows.map((r) => rowNeed(r, s)))
    if (k === 'mid') return midMin
    return BAR + cardTop[k] + Math.max(...cards[k].map((c) => cardText(c, s))) + S.cardPad
  })
  // The largest comment size at which everything fits, spaced as a full page.
  const bodySizes = sizesOf({ base: F.body, min: F.bodyMin })
  const allNeeds = bodySizes.map(needsAt)
  let bi = allNeeds.findIndex((list) => sum(list) <= flexAt())
  if (bi < 0) bi = bodySizes.length - 1
  const body = bodySizes[bi]
  checks.bodySize = body
  // Then the page opens up as far as it can at that size (SPACE), keeping room for a
  // good-sized subject icon (ICON_FLOOR, or a little smaller where two-line names leave
  // no room for one, as on Vietnamese Early Years pages) in every academic row; room left
  // over after that makes the icons larger. (Every step is measured on each pass, so the
  // measuring settles in as few passes as before.)
  const roomyNeeds = (d) => needsAt(body).map((v, i) => (flexKeys[i] === 'academic' ? BAR + sum(rows.map((r) => Math.max(rowNeed(r, body), iconRow(r, d)))) : v))
  const steps = Array.from({ length: LOOSE_STEPS + 1 }, (_, k) => (LOOSE_STEPS - k) / LOOSE_STEPS)
  const roomAt = [ICON_FLOOR, 17, 14].map((d) => steps.map((tt) => {
    loosen(tt)
    return sum(roomyNeeds(d)) <= flexAt()
  }))
  const floor = roomAt.find((list) => list.includes(true))
  loosen(floor ? steps[floor.indexOf(true)] : 0)
  checks.pitch = BODY.style.pitch
  const flexTotal = flexAt()
  const needs = needsAt(body)
  checks.spare = Math.round((flexTotal - sum(needs)) * 10) / 10
  // A tier of one or two cards has less to say than the usual three, so it takes a smaller share of spare room.
  const weightOf = (k) => WEIGHT[k] * (cardTiers.includes(k) ? Math.min(1, tiers[k].length / 3) : 1)
  // Room to spare goes first to the academic rows, up to enough for a large subject icon.
  const spare = Math.max(0, flexTotal - sum(needs))
  const shareNeeds = needs.map((v, i) => (flexKeys[i] === 'academic'
    ? Math.min(v + spare, BAR + sum(rows.map((r) => Math.max(rowNeed(r, body), comfyRow(r)))))
    : v))
  // A student row with no homeroom comment beside it does not grow: it holds only the photo and name.
  const caps = flexKeys.map((k, i) => (k in GROW ? shareNeeds[i] + (k === 'homeroom' && !showHomeroom ? 0 : GROW[k]) : Infinity))
  // A partial-day page (no academic rows) has far more room than it needs: each part grows
  // a little (the cards by at most 24pt) and the rest is left as white space above the
  // signatures, so no coloured panel stands half empty.
  const roomCaps = rows.length ? caps : caps.map((c, i) => Math.min(c, shareNeeds[i] + 24))
  const shared = shareHeight(shareNeeds, Math.min(flexTotal, sum(roomCaps)), flexKeys.map(weightOf), roomCaps)
  const heights = Object.fromEntries(flexKeys.map((k, i) => [k, shared[i]]))
  const midH = heights.mid || 0

  // =========================================================================
  // Student and homeroom teacher comment
  let y = startY
  const hrH = heights.homeroom
  const colTop = Math.max(y + (hrH - colH) / 2, clearTop)
  const photoY = colTop + (colH - photoD) / 2
  if (photoKey) {
    nodes.push({ absolutePosition: { x: X, y: photoY }, image: photoKey, width: photoD, height: photoD })
  } else {
    circle(X + photoD / 2, photoY + photoD / 2, photoD / 2, C.photoFill)
    strokes.push({ type: 'ellipse', x: X + photoD / 2, y: photoY + photoD / 2, r1: photoD / 2 - 1.2, r2: photoD / 2 - 1.2, lineColor: C.photoRing, lineWidth: 2.4 })
    const initials = (student?.full_name || '?').split(' ').filter(Boolean).map((w) => w[0]).slice(-2).join('').toUpperCase()
    put(X, midTop(photoY + photoD / 2, 14, true, HF), photoD, { text: initials, ...T(14, { bold: true, color: C.initials, align: 'center', pitch: 1, font: HF }) })
  }
  let infoY = colTop + (colH - infoH) / 2
  put(infoX, infoY, infoW, nameNode)
  infoY += fullH + 3
  infoLines.forEach((l) => { put(infoX, infoY, infoW, oneLine(l.text, F.info, infoW, l.style).node); infoY += infoPitch })

  // The homeroom comment as a quotation: a pale blue panel with a brand-blue rule on its left.
  if (showHomeroom) {
    rect(hrX, y, hrW, hrH, { fill: C.homeroomFill })
    rect(hrX, y, 2.6, hrH, { fill: THEME.academic.accent })
    kicker(hrX + 10, y + 6, hrW - 15, t.homeroomComment, C.homeroomInk)
    placeBoxes([{ ...homeroom, base: body, y: y + HR_TOP, h: hrH - HR_TOP - signRoom(body) - HR_PAD }])
  }
  // The signature, bottom right (since 22 October 2026; the name was a "Homeroom:" line
  // beside the photo before): below the comment where the box has room for it, else at the
  // end of the comment's last line, on its baseline.
  if (showHomeroom && signature) {
    const textH = M.height(boxNode(homeroom, body), homeroom.w)
    const below = hrH - HR_TOP - HR_PAD - textH >= HR_SIGN
    const lastTop = y + HR_TOP + textH - body * BODY.style.pitch
    const signY = below ? y + hrH - HR_PAD - HR_SIGN + 1 : lastTop + (body - F.hrSign) * ASC
    putLine(hrX + 10, signY, hrW - 15, signature, F.hrSign, { italics: true, color: C.homeroomInk, align: 'right' })
  }
  y += hrH + S.gap

  // =========================================================================
  // Academic learning
  if (rows.length) {
    const h = heights.academic
    const theme = THEME.academic
    section(X, y, W, h, theme, title('academic'), title('academicNote'))
    // Each row its need, plus as much of the room for an icon as the section has (all of it,
    // or the same part of it in every row); anything over is shared out.
    const plainRows = rows.map((r) => rowNeed(r, body))
    const extra = plainRows.map((v, i) => Math.max(0, comfyRow(rows[i]) - v))
    const part = sum(extra) ? Math.min(1, Math.max(0, h - BAR - sum(plainRows)) / sum(extra)) : 0
    const rowHeights = shareHeight(plainRows.map((v, i) => v + extra[i] * part), h - BAR)
    // One icon size for every academic row, set by the row with the least room (a two-line
    // name takes some), so the icons match; below 14pt none of them shows.
    const iconD = Math.min(ICON_MAX, ...rows.map((r, i) => rowHeights[i] - S.padT - S.padB - 6 - r.label.textH))
    checks.iconSize = iconD >= 14 ? Math.floor(iconD) : 0
    const comments = []
    let ry = y + BAR
    rows.forEach((r, i) => {
      const rowH = rowHeights[i]
      const sub = areaOf(r.s.subject_key)
      if (i > 0) line(X + PAD, ry, X + W - PAD, ry, { color: mix(theme.accent, 0.75), lw: 0.6 })

      // The name column, centred, top down: the subject's icon in a white disc (as large as
      // the rows allow; back above the name by Bowen's wish on 23 October 2026), then the
      // lead, the name, the teacher and the level.
      const nx = X + PAD
      const mid = nx + colW / 2
      let cy = ry + S.padT + 0.5
      const { teacher, lead, leadH, wrap } = r.label
      if (iconD >= 14) {
        circle(mid, cy + iconD / 2, iconD / 2, '#ffffff')
        strokes.push({ type: 'ellipse', x: mid, y: cy + iconD / 2, r1: iconD / 2 - 0.4, r2: iconD / 2 - 0.4, lineColor: theme.edge, lineWidth: 0.8 })
        icon(sub.icon, mid - iconD * 0.29, cy + iconD * 0.21, iconD * 0.58, theme.accent)
        cy += iconD + 5
      }
      if (lead) put(nx, cy, colW, lead.node)
      put(nx, cy + leadH, colW, wrap.node)
      cy += r.label.nameH
      if (teacher) {
        putLine(nx, cy + 1.5, colW, teacher, F.teacher, { color: C.muted, align: 'center' })
        cy += 1.5 + F.teacher * LINE
      }
      pill(r.s.level, mid, cy + 4, colW, 'center')

      // The course description, a dotted rule, then the comment filling the rest of the row.
      let yTop = ry + S.padT
      const yBottom = ry + rowH - S.padB
      if (r.topics) {
        placeBoxes([{ ...r.topics, y: yTop }])
        yTop += r.topics.h + S.rule / 2
        dotted(bx, yTop, bx + bw, yTop, theme.edge)
        yTop += S.rule / 2
      }
      comments.push({ ...r.comment, base: body, y: yTop, h: yBottom - yTop })
      ry += rowH
    })
    placeBoxes(comments)
    y += h + S.gap
  }

  // =========================================================================
  // Progress review scores and How I learn
  if (midH) {
    const splitGap = 6
    const scoresW = reviews.length && groups.length ? Math.round((W - splitGap) * 1.08 / 2.08) : reviews.length ? W : 0
    if (reviews.length) {
      const theme = THEME.scores
      section(X, y, scoresW, midH, theme, t.scores)
      const x = X + PAD
      const w = scoresW - 2 * PAD
      const aw = Math.max(70, w * 0.27)
      const pw = (w - aw) / (periods.length + 1.5)
      const sw = w - aw - pw * periods.length
      const sx = x + aw + periods.length * pw
      const headY = y + BAR + 0.5
      const bodyY = headY + SCORE_HEAD
      const keyRowY = y + midH - SCORE_KEY - 2
      const rh = (keyRowY - bodyY) / reviews.length
      const curIdx = periods.findIndex((p) => Number(p.index) === Number(report.period_index))
      if (curIdx >= 0) rect(x + aw + curIdx * pw + 2, headY + 1.5, pw - 4, keyRowY - headY - 3.5, { r: 4, fill: theme.tint })
      line(x, bodyY, x + w, bodyY, { color: theme.edge, lw: 0.7 })
      dotted(sx, headY + 3, sx, keyRowY - 3, theme.edge)

      const head = (text, cx, cwidth) => putLine(cx + 2, midTop(headY + SCORE_HEAD / 2, F.head, true), cwidth - 4, text.toUpperCase(), F.head, { bold: true, color: theme.deep, spacing: 0.4, align: 'center' })
      putLine(x, midTop(headY + SCORE_HEAD / 2, F.head, true), aw - 6, t.learningArea.toUpperCase(), F.head, { bold: true, color: theme.deep, spacing: 0.4 })
      periods.forEach((p, i) => head(p.short, x + aw + i * pw, pw))
      putLine(sx + 1, headY + 1.5, sw - 2, t.summative.toUpperCase(), F.head, { bold: true, color: theme.deep, spacing: 0.4, align: 'center' })
      putLine(sx + 1, headY + 8.2, sw - 2, t.endOfYearTest, 5.3, { color: theme.deep, align: 'center', min: 0.7 })

      const cell = (c, cx, cwidth, cy) => {
        if (c.state === 'score') {
          // The percentage, with the class reference underneath, centred as one block.
          const ref = c.ref != null ? `${t.classAvg} ${c.ref}%` : ''
          const capTop = cy - (ref ? (CAP * F.score + 1.6 + CAP * F.ref) / 2 : (CAP * F.score) / 2)
          put(cx, capTop - (ASC - CAP) * F.score, cwidth, { text: `${c.pct}%`, ...T(F.score, { bold: true, color: C.navy, align: 'center', pitch: 1 }) })
          if (ref) putLine(cx + 1, capTop + CAP * F.score + 1.6 - (ASC - CAP) * F.ref, cwidth - 2, ref, F.ref, { color: C.muted, align: 'center' })
        } else if (c.state === 'tbd') {
          // Still to come: a light dash (the key under the table says so), not "TBD" in every cell.
          line(cx + cwidth / 2 - 3, cy, cx + cwidth / 2 + 3, cy, { color: C.faint, lw: 1, cap: 'round' })
        } else {
          put(cx, midTop(cy, 6.6, true), cwidth, { text: c.state === 'na' ? 'N/A' : '—', ...T(6.6, { bold: true, color: C.tag, spacing: 0.3, align: 'center', pitch: 1 }) })
        }
      }
      reviews.forEach((r, i) => {
        const ry = bodyY + i * rh
        if (i > 0) line(x, ry, x + w, ry, { color: mix(theme.accent, 0.8), lw: 0.6 })
        const cy = ry + rh / 2
        // The area's short label if it has one ("Math Topics"), else its name. A long one
        // wraps onto two lines, a little smaller (three at 6.6pt if it must), centred on
        // the row, rather than being cut.
        const sub = areaOf(r.key)
        const areaName = (vi ? sub?.short_vi : sub?.short) || nameIn(sub)
        const areaW = aw - 6
        if (M.width({ text: areaName, ...T(7.3, { pitch: 1, bold: true, color: C.navy, font: HF }) }) <= areaW) {
          putLine(x, midTop(cy, 7.3, false, HF), areaW, areaName, 7.3, { bold: true, color: C.navy, font: HF })
        } else {
          let wrap = null
          for (const size of [7.3, 7, 6.6]) {
            const node = { text: areaName, ...T(size, { bold: true, color: C.navy, pitch: 1.1, font: HF }) }
            wrap = { node, size, lines: Math.round(M.height(node, areaW) / (size * 1.1)) }
            if (wrap.lines <= 2) break
          }
          put(x, midTop(cy - ((wrap.lines - 1) * wrap.size * 1.1) / 2, wrap.size, false, HF), areaW, wrap.node)
        }
        r.cells.forEach((c, k) => cell(c, x + aw + k * pw, pw, cy))
        cell(r.summative, sx, sw, cy)
      })
      putLine(x, midTop(keyRowY + SCORE_KEY / 2, F.key), w, t.scoresKey, F.key, { color: C.muted })
    }
    if (groups.length) {
      const theme = THEME.skills
      const px = reviews.length ? X + scoresW + splitGap : X
      section(px, y, X + W - px, midH, theme, t.howILearn)
      const x = px + PAD
      const w = X + W - PAD - x
      const gGap = 16
      const gw = (w - gGap * (groups.length - 1)) / groups.length
      const itemsTop = y + BAR + SKILL_TOP
      const ih = Math.min(13, (y + midH - 2 - itemsTop) / Math.max(1, maxItems))
      groups.forEach((g, gi) => {
        const gx = x + gi * (gw + gGap)
        kicker(gx, y + BAR + 2.5, gw, nameIn(g), theme.deep)
        g.items.forEach((it, k) => {
          const iy = itemsTop + k * ih
          const cy = iy + ih / 2
          if (k > 0) line(gx, iy, gx + gw, iy, { color: mix(theme.accent, 0.82), lw: 0.5 })
          icon(it.icon, gx, cy - 4, 8, theme.accent)
          const SB = { d: 4.6, gap: 1.2 }
          putLine(gx + 11.5, midTop(cy, F.skill), gw - 11.5 - bubblesW(SB) - 6, nameIn(it), F.skill)
          bubbleRow(report.skills?.[it.key], gx + gw - bubblesW(SB), cy, SB)
        })
      })
    }
    y += midH + S.gap
  }

  // =========================================================================
  // Specialist and vocational learning
  for (const tier of cardTiers) {
    const theme = THEME[tier]
    const h = heights[tier]
    const ws = cardWs[tier]
    section(X, y, W, h, theme, title(tier), title(tier === 'specialist' ? 'specialistNote' : 'vocationalNote'))
    const top = cardTop[tier]
    const layout = tierLayout[tier]
    const boxes = cards[tier].map((c, i) => {
      const cw = ws[i]
      const cx = X + PAD + sum(ws.slice(0, i)) + GUT * i
      const cy = y + BAR
      // A hairline between cards, like the rules between the academic rows (23 October 2026).
      if (i > 0) line(cx - GUT / 2, cy + CARD_HEAD + 1, cx - GUT / 2, y + h - S.cardPad, { color: mix(theme.accent, 0.8), lw: 0.6 })
      // The small first line of a long name, then the header (badge, name, teacher, pill) below it.
      if (c.kick) put(cx + TX, cy + CARD_HEAD, cw - TX, c.kick.node)
      const hy = cy + kickH[tier]
      const p = pill(c.s.level, cx + cw, hy + (pillTop[layout] ?? CARD_HEAD), layout === 'stacked' ? c.stackPillW : layout === 'stacked3' ? cw - TX : cw * 0.55, 'right')
      const mid = hy + CARD_HEAD + PILL_H / 2
      badge(c.sub.icon, cx + 7.5, mid, 15, theme.tint, theme.accent)
      const titleMax = cw - TX - (layout in pillTop ? 0 : p.w + 4)
      const tw = putLine(cx + TX, midTop(mid, F.cardTitle, true, HF), titleMax, c.head, F.cardTitle, TITLE_STYLE)
      if (c.teacher && layout === 'lead') putLine(cx + TX, cy + CARD_HEAD - 0.35, cw - TX, c.teacher, F.teacher, { color: C.muted, align: 'right' })
      else if (c.teacher && layout === 'one') putLine(cx + TX + tw + 5, midTop(mid, F.teacher), titleMax - tw - 5, c.teacher, F.teacher, { color: C.muted })
      else if (c.teacher && layout === 'stacked') putLine(cx + TX, midTop(hy + STACK_PILL_Y + PILL_H / 2, F.teacher), cw - TX - p.w - 5, c.teacher, F.teacher, { color: C.muted })
      else if (c.teacher) putLine(cx + TX, hy + TEACHER_Y, cw - TX, c.teacher, F.teacher, { color: C.muted })
      return { ...c, base: c.body ? body : c.base, x: cx, y: cy + top, h: y + h - S.cardPad - (cy + top) }
    })
    placeBoxes(boxes.filter((b) => !b.levelOnly))
    y += h + S.gap
  }

  drawFoot()

  return { fills, strokes, nodes, checks }
}

// ---------------------------------------------------------------------------
// Document

const measured = new Map()

/**
 * Builds the pdfmake document for one or more reports (one page each).
 * @param {object} pdfMake  pdfmake instance with Roboto loaded (browser or Node)
 * @param {Array<{ bundle, settings, teachers, schedule, lang, photoKey? }>} items
 * @param {object} opts
 * @param {object} opts.images  { logo, [photoKey]: data URL }
 * @param {object} [opts.icons] icon name -> SVG markup
 * @param {boolean} [opts.proof] outline boxes that are too full or untranslated (on-screen preview only)
 * @param {string} [opts.headFont] the font for names and headings: HEAD_FONT once Be Vietnam Pro is registered, else 'Roboto'
 * @param {Array<{ key, title, name, w, h }>} [opts.signatures] staff signatures: the image key in `images`, whose they are, and their size in pixels
 * @param {string} [opts.title]
 * @returns {Promise<{ definition: object, checks: Array<object> }>}
 */
export async function reportPdfDefinition(pdfMake, items, { images = {}, icons = {}, proof = false, headFont = 'Roboto', signatures = [], title = '' } = {}) {
  let pages = []
  // Emptied between documents only: emptied half way through a long one (18 pages or so), its
  // measurements never came together and the pages were laid out from guesses.
  if (measured.size > 6000) measured.clear()
  for (let pass = 0; pass < 8; pass++) {
    const M = measurer(measured)
    pages = items.map((item) => buildPage(item, M, { proof, icons, headFont, signatures }))
    if (!M.missing.size) break
    await measure(pdfMake, M.missing, measured)
  }
  const content = []
  pages.forEach((p, i) => {
    if (i > 0) content.push({ text: ' ', fontSize: 1, pageBreak: 'before' })
    content.push({ canvas: [...p.fills, ...p.strokes], absolutePosition: { x: 0, y: 0 } }, ...p.nodes)
  })
  return {
    checks: pages.map((p) => p.checks),
    definition: {
      pageSize: 'A4',
      pageMargins: [0, 0, 0, 0],
      info: { title, author: 'Palm River Academy' },
      defaultStyle: { font: 'Roboto', fontSize: 8, color: C.ink },
      images: Object.fromEntries(Object.entries(images).filter(([, v]) => typeof v === 'string' && v.startsWith('data:'))),
      content,
    },
  }
}
