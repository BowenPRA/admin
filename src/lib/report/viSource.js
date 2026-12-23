// The English that a report's Vietnamese was made from, kept beside it (23 December 2026), so the
// editor and Translate can tell when the English has changed since. One more column per Vietnamese
// box: homeroom_note_vi has homeroom_note_vi_from, and so on (the newsletter keeps the same thing in
// `vi_from`). The columns come with supabase/updates-2026-12-23-report-vi.sql; until it
// has run, lib/db.js saves without them and nothing is flagged.
//
// Vietnamese with no such note (everything written before this) is never flagged: nobody knows what
// it was made from. It gets one the next time it is typed in or filled in from a translation file.

export const viField = (field) => `${field}_vi`
export const fromField = (field) => `${field}_vi_from`

const norm = (s) => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim()
/** The same words: spaces, line breaks and the way an accent is stored do not count. */
export const sameText = (a, b) => norm(a) === norm(b)

/**
 * Where one Vietnamese box stands, `field` being the English one ('comment'):
 * 'empty' (no English, nothing to translate), 'missing', 'changed' (the English has changed since) or 'ok'.
 */
export function viState(row, field) {
  if (!norm(row?.[field])) return 'empty'
  if (!norm(row[viField(field)])) return 'missing'
  const from = norm(row[fromField(field)])
  return from && from !== norm(row[field]) ? 'changed' : 'ok'
}

/**
 * What to save when someone types in a Vietnamese box: the text, and the English it goes with. While
 * the English has changed since, the note stays as it is: correcting a comma does not make the
 * Vietnamese right, so that is said with a button (stillFits). An emptied box starts again.
 */
export const viPatch = (row, field, text) => ({ [viField(field)]: text, ...(viState(row, field) !== 'changed' && { [fromField(field)]: row?.[field] || '' }) })

/** What to save when someone has read both and the Vietnamese says what the English says now. */
export const stillFits = (row, field) => ({ [fromField(field)]: row?.[field] || '' })

/** How many of a card's Vietnamese boxes are needed, missing and out of date. `parts` = [[row, field], ...]. */
export function viCounts(parts) {
  const states = parts.map(([row, field]) => viState(row, field)).filter((s) => s !== 'empty')
  return { needed: states.length, missing: states.filter((s) => s === 'missing').length, changed: states.filter((s) => s === 'changed').length }
}
