// "Ask Claude to choose and write" (1 December 2026). Staff press it on an event once its
// photos are in. A Claude Code cloud routine (repository BowenPRA/photos, weekdays at about
// 10:00 and 15:00, like the inbox triage) then signs in with its own photos login
// (supabase/updates-2026-12-01-photos-routine.sql), chooses and orders the photos, delists
// the rest, writes titles, captions, tags, privacy flags, the description, the To confirm
// list and a draft post, adds the edited looks, and sets the event back to ready.
// Signing photos off stays with staff: the database stops the routine from doing it.
//
// The state lives on the event:
//   status          'requested' = asked, waiting for the routine; 'working' = the routine has it;
//                   'ready' = nothing waiting
//   notes.claude    { asked_by, asked_on, note, started_on, done_on, summary, kept, left_out, ... }
//                   (the routine writes the rest; see the_current_photos.py in the repository)

import { db } from './db.js'
import { todayISO } from './money.js'

/**
 * Where the event stands with Claude: 'asked', 'working', 'failed' (three runs failed and it
 * was handed back; notes.claude.error says why), 'done' (its last run has finished), or ''.
 */
export function claudeState(event) {
  if (event?.status === 'requested') return 'asked'
  if (event?.status === 'working') return 'working'
  if (event?.notes?.claude?.error) return 'failed'
  return event?.notes?.claude?.done_on ? 'done' : ''
}

/** "Ready to check": Claude has finished and some photo still waits for a person's sign-off. */
export const readyToCheck = (event, photos) => claudeState(event) === 'done' && photos.some((p) => p.listed !== false && !p.cleared)

/** Asks Claude to choose and write this event at the routine's next run. */
export async function askClaude(event, { note = '', by = '' } = {}) {
  // Read again: the routine, or another person, may have written on the event since the page was opened.
  const fresh = (await db.photoEvents.get(event.id)) || event
  if (fresh.status === 'working') throw new Error('Claude has already started on this event.')
  const claude = { ...(fresh.notes?.claude || {}), asked_by: by, asked_on: new Date().toISOString(), note: note.trim() }
  delete claude.cancelled_on
  delete claude.error
  claude.failures = 0
  const fields = { status: 'requested', notes: { ...(fresh.notes || {}), claude } }
  await db.photoEvents.patch(event.id, fields)
  return fields
}

// The looks only (8 December 2026). Photos added in the tab (Add photos, from Drive or this
// computer) come in as taken, with no looks A, B, C. The album then asks the routine for the
// looks alone: notes.looks.asked_on. At its next run the routine makes them (`looks` in
// the_current_photos.py), sets those photos to look B, and writes notes.looks.done_on. It
// chooses and writes nothing. A full "choose and write" run makes the looks anyway.

/** Photos still as taken: no looks A, B, C, not on the website. None once the event is finished. */
export const needsLooks = (event, photos) => (event?.notes?.finished ? [] : photos.filter((p) => p.listed !== false && p.files?.original && !p.files?.A && !p.files?.web))

/** The album has asked the routine for looks, and the routine has not made them yet. */
export const looksAsked = (event) => !!event?.notes?.looks?.asked_on

/** Asks the routine for the looks A, B, C at its next run. Gives back the fields now on the event. */
export async function askLooks(event, by = '') {
  const fresh = (await db.photoEvents.get(event.id)) || event
  const notes = { ...(fresh.notes || {}), looks: { asked_on: new Date().toISOString(), asked_by: by } }
  await db.photoEvents.patch(event.id, { notes })
  return { notes }
}

/**
 * Notes that the event is finished (one look kept of each photo). A request for looks still waiting
 * is taken back: at its next run the routine would make the deleted looks again. Gives back the fields now on the event.
 */
export async function markFinished(event, { by = '', removed = 0 } = {}) {
  const fresh = (await db.photoEvents.get(event.id)) || event
  const notes = { ...(fresh.notes || {}), finished: { by, on: todayISO(), removed } }
  if (notes.looks?.asked_on) delete notes.looks
  await db.photoEvents.patch(event.id, { notes })
  return { notes }
}

/** Takes the request back while the routine has not started on it. */
export async function cancelAsk(event) {
  const fresh = await db.photoEvents.get(event.id)
  if (fresh?.status !== 'requested') throw new Error(fresh?.status === 'working' ? 'Claude has already started on this event.' : 'This event is not waiting for Claude.')
  const fields = { status: 'ready', notes: { ...(fresh.notes || {}), claude: { ...(fresh.notes?.claude || {}), cancelled_on: new Date().toISOString() } } }
  await db.photoEvents.patch(event.id, fields)
  return fields
}
