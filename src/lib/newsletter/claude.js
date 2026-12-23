// "Ask Claude to check" (3 December 2026). Office staff ask Claude to check an issue's
// English and write its Vietnamese, from the editor or by choosing Claude under "English is
// done". A Claude Code cloud routine (repository BowenPRA/newsletter) then signs in with its
// own newsletter login (supabase/updates-2026-12-03-newsletter-claude.sql), writes the
// Vietnamese of the parts that need it, leaves its suggestions for the English beside each
// part, and says it has finished. Staff use each suggestion or keep their own words: the
// routine never changes the English, and the database stops it from trying.
//
// The routine starts a minute or two after the button is pressed: the newsletter-claude
// Edge Function opens an issue on GitHub that starts it (supabase/functions/newsletter-claude).
// If that is not set up or fails, the routine's own timetable (SWEEP) picks the issue up.
//
// Early Years issues can also be drafted: with "Draft from the teachers' answers" ticked,
// Claude writes the opening, the class sections, Cooking and Family Reminders from that
// week's answers (adm_ey_answers), into empty English boxes and new sections only.
//
// "Fix the formatting" (11 December 2026): Claude changes the formatting of the English text
// boxes itself (bullets, the deadline in bold, paragraphs), and the same in the Vietnamese,
// never a word (the database compares the words). Each part it changed shows "Formatting by
// Claude" with Undo, which puts back what was there, until someone presses "Looks fine".
//
// "Suggest photos" (23 December 2026): Claude looks at that week's checked photos and suggests a
// cover and photos for the sections; see photoIdeas.js.
//
// The state lives in two places:
//   issue.settings.claude  { status: requested | working | done | failed | cancelled,
//                            asked_by, asked_on, note, check_en, write_vi, draft, format, photos, via,
//                            started_on, done_on, summary { en, vi }, to_confirm [{ part, en, vi }],
//                            subject, counts { vi, suggest, drafted, format, photos }, error }
//   part.data.claude       { vi: { on, text, items, words, photos, read },
//                            suggest: { <id>: { path, was, value, vi_path, vi_value,
//                                               why { en, vi }, outcome } },
//                            format: { on, fields: [{ path, was, now }], read, undone } }

import { supabase, hasSupabase } from '../supabaseClient.js'
import { applyEdit, setIssueSetting, newsletterError } from './data.js'
import { enSnapshot, issueChecks, viState } from './payload.js'
import { plain } from './text.js'

/** When the routine looks for work by itself, besides being started by the button. */
export const SWEEP = { en: 'Thursday and Friday at 12:00', vi: '12:00 thứ Năm và thứ Sáu' }

const nowIso = () => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')

/** The issue's Claude state ({} when never asked). */
export const claudeOf = (issue) => issue?.settings?.claude || {}

/** 'requested', 'working', 'done', 'failed', 'cancelled' or ''. */
export const claudeStatus = (issue) => claudeOf(issue).status || ''

/**
 * Whether an Early Years issue is still mostly unwritten, so drafting from the teachers'
 * answers is the likely ask: no opening yet, or at most one other part with English.
 */
export function draftLikely(issue, parts) {
  if (issue?.edition !== 'ey') return false
  const has = (p) => !!plain(p.data?.en?.heading) || !!plain(p.data?.en?.body)
  const opening = (parts || []).find((p) => p.type === 'opening')
  const written = (parts || []).filter((p) => p.type === 'story' && has(p)).length
  return !opening || !has(opening) || written <= 1
}

/** Whether a run died: still 'working' 90 minutes after it started. The database lets staff ask again from then on. */
export const claudeStale = (issue) => claudeStatus(issue) === 'working' && Date.now() - Date.parse(claudeOf(issue).started_on || '') > 90 * 60000

/** Whether Claude is asked or at work on it now. */
export const claudeBusy = (issue) => ['requested', 'working'].includes(claudeStatus(issue)) && !claudeStale(issue)

function rpcError(error) {
  const msg = error?.message || String(error)
  if (/adm_newsletter_claude/i.test(msg) && /does not exist|could not find|schema cache/i.test(msg)) {
    return new Error('Claude is not set up for the newsletter yet: run supabase/updates-2026-12-03-newsletter-claude.sql in Supabase, then reload.')
  }
  return newsletterError(error)
}

/** Offline (no database): the same rules, on this browser's copy. */
async function offline(issue, action, value) {
  const c = claudeOf(issue)
  let next
  if (action === 'ask') {
    if (issue.status === 'published') throw new Error('This issue is on the website already. Claude checks an issue before it is published.')
    if (c.status === 'working' && !claudeStale(issue)) throw new Error('Claude is checking this issue now. Wait for it to finish.')
    next = { status: 'requested', asked_by: 'offline', asked_on: nowIso(), note: String(value.note || '').trim().slice(0, 1000), check_en: value.check_en !== false, write_vi: value.write_vi !== false, draft: issue.edition === 'ey' && !!value.draft, format: !!value.format, photos: !!value.photos, via: value.via === 'english_done' ? 'english_done' : 'button', runs: c.runs || 0 }
  } else {
    if (c.status === 'working') throw new Error('Claude has already started on this issue.')
    if (c.status !== 'requested') throw new Error('This issue is not waiting for Claude.')
    next = { ...c, status: 'cancelled', cancelled_by: 'offline', cancelled_on: nowIso() }
  }
  await setIssueSetting(issue.id, 'claude', next)
  return next
}

/**
 * Asks Claude to check this issue: { check_en, write_vi, draft, format, photos, note, via }. `draft`
 * (Early Years only) also has Claude write the empty parts of the issue from the
 * teachers' weekly answers; `format` has it fix the formatting of the text boxes itself;
 * `photos` has it suggest a cover and photos (photoIdeas.js).
 * Returns the new state. The database refuses it for a published or scheduled issue, or
 * while Claude works.
 */
export async function askClaude(issue, { check_en = true, write_vi = true, draft = false, format = false, photos = false, note = '', via = 'button' } = {}) {
  const drafting = issue.edition === 'ey' && !!draft
  if (!check_en && !write_vi && !drafting && !format && !photos) throw new Error('Tick at least one: check the English, fix the formatting, suggest photos, or write the Vietnamese.')
  if (!hasSupabase) return offline(issue, 'ask', { check_en, write_vi, draft: drafting, format: !!format, photos: !!photos, note, via })
  const { data, error } = await supabase.rpc('adm_newsletter_claude', { p_issue: issue.id, p_action: 'ask', p_value: { check_en, write_vi, draft: drafting, format: !!format, photos: !!photos, note, via } })
  if (error) throw rpcError(error)
  return data
}

/** Takes the request back while Claude has not started. Returns the new state. */
export async function cancelClaude(issue) {
  if (!hasSupabase) return offline(issue, 'cancel', {})
  const { data, error } = await supabase.rpc('adm_newsletter_claude', { p_issue: issue.id, p_action: 'cancel', p_value: {} })
  if (error) throw rpcError(error)
  return data
}

/**
 * Starts the routine now rather than at its next timetabled check. Resolves to
 * { ok: true } or { ok: false, why } (never throws: the request stands either way).
 */
export async function startClaude(issue) {
  if (!hasSupabase) return { ok: false, why: 'offline' }
  try {
    const { error } = await supabase.functions.invoke('newsletter-claude', { body: { issue: issue.id } })
    if (!error) return { ok: true }
    let msg = error.message
    try { msg = (await error.context?.json())?.error || msg } catch { /* keep the first message */ }
    return { ok: false, why: /not found|404|Failed to send/i.test(msg) ? 'not set up' : msg }
  } catch (e) {
    return { ok: false, why: e.message || String(e) }
  }
}

// ---------------- in a part ----------------

/** Claude's suggestions for this part that nobody has used or skipped yet, in a steady order. */
export function openSuggestions(part) {
  const all = part?.data?.claude?.suggest || {}
  return Object.entries(all).filter(([, s]) => s && !s.outcome && Array.isArray(s.path)).map(([id, s]) => ({ ...s, id }))
    .sort((a, b) => String(a.path.join('.')).localeCompare(String(b.path.join('.'))) || a.id.localeCompare(b.id))
}

const at = (data, path) => path.reduce((x, k) => (x == null ? undefined : x[k]), data)

/** What the box holds now, as plain text (for the comparison and "changed since"). */
export const nowAt = (part, path) => at(part?.data || {}, path)

/** Whether the English under a suggestion has changed since Claude read it. */
export const suggestionStale = (part, s) => plain(nowAt(part, s.path) ?? '') !== plain(s.was ?? '')

/**
 * Whether someone has corrected the Vietnamese this suggestion would replace: Claude wrote it
 * in the same run as the suggestion, and it reads differently now. (Vietnamese a person wrote
 * before Claude read the issue is what the suggestion was made from, so that one may go.)
 */
export function viCorrected(part, s) {
  const vi = part?.data?.claude?.vi
  if (!vi || !Array.isArray(s.vi_path)) return false
  const wrote = s.vi_path[0] === 'items' ? vi.items?.[s.vi_path[1]] : vi.text?.[s.vi_path[1]]
  const sameRun = Math.abs(Date.parse(vi.on || '') - Date.parse(s.on || '')) < 60 * 60000
  return typeof wrote === 'string' && sameRun && plain(nowAt(part, s.vi_path) ?? '') !== plain(wrote)
}

/**
 * The changes "Use this" makes: the English, Claude's Vietnamese for it (unless someone has
 * corrected the Vietnamese since: theirs stays, and the part shows that its English changed),
 * the note of what the Vietnamese was made from (only when it matched the English before, so a
 * part already waiting for Vietnamese stays flagged), and the suggestion marked as used.
 */
export function acceptEdits(part, s, me) {
  const edits = [[s.path, s.value]]
  const hasVi = Array.isArray(s.vi_path) && typeof s.vi_value === 'string' && s.vi_value.trim() !== '' && !viCorrected(part, s)
  if (hasVi) edits.push([s.vi_path, s.vi_value])
  if (s.path[0] === 'items') {
    const it = part.data?.items?.[s.path[1]]
    if (hasVi && it && String(it.vi_from ?? '').trim() === String(it.en ?? '').trim()) edits.push([['items', s.path[1], 'vi_from'], String(s.value ?? '').trim()])
  } else if (hasVi && viState(part).kind === 'ok') {
    const next = edits.reduce((d, [p, v]) => applyEdit(d, p, v), part.data || {})
    edits.push([['vi_from'], enSnapshot({ ...part, data: next })])
  }
  edits.push([['claude', 'suggest', s.id, 'outcome'], { used: true, by: me?.email || '', on: nowIso() }])
  return edits
}

/** "Keep mine": the suggestion is put away, and remembered as not wanted (Claude learns from it). */
export const keepEdits = (s, me) => [[['claude', 'suggest', s.id, 'outcome'], { kept: true, by: me?.email || '', on: nowIso() }]]

/** Whether this part's Vietnamese was written by Claude and nobody has read it since. */
export const viUnread = (part) => !!part?.data?.claude?.vi && !part.data.claude.vi.read

/** The parts of an issue that go out with such Vietnamese (not a hidden, skipped or empty part). */
export const viToRead = (issue, parts) => issueChecks(issue, parts).counted.filter(viUnread)

/** "Read, it's fine" (also made by writing in the Vietnamese yourself). */
export const readEdits = (me) => [[['claude', 'vi', 'read'], { by: me?.email || '', on: nowIso() }]]

/** Whether Claude changed this part's formatting and nobody has looked at it or undone it yet. */
export const formatUnread = (part) => {
  const f = part?.data?.claude?.format
  return !!f && Array.isArray(f.fields) && f.fields.length > 0 && !f.read && !f.undone
}

/** Whether Undo can still put back what was there: nobody has changed those boxes since Claude. */
export const formatUndoable = (part) => formatUnread(part)
  && part.data.claude.format.fields.every((x) => String(nowAt(part, x.path) ?? '') === String(x.now ?? ''))

/** Undo: every box Claude reformatted back as it was, and the mark put away (remembered: Claude learns from it). */
export const formatUndoEdits = (part, me) => [
  ...part.data.claude.format.fields.map((x) => [x.path, x.was ?? '']),
  [['claude', 'format', 'undone'], { by: me?.email || '', on: nowIso() }],
]

/** "Looks fine": the mark put away, the new formatting kept. */
export const formatReadEdits = (me) => [[['claude', 'format', 'read'], { by: me?.email || '', on: nowIso() }]]
