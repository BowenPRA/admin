// Autosave for the report editor. What someone types is saved a moment later, and only the
// fields that changed are sent, so a report left open does not write old values over what
// someone else saved meanwhile. No screen code here, so the tests can run it.
//
// Per key (the report, each section, each shared course description): `waiting` holds the
// fields not sent yet, `sending` the ones on their way, and `chains` keeps the saves in
// order. A save that fails is kept and tried again, soon at first and then every 15 seconds,
// also after the editor has been left: the text exists nowhere else.

const SAVE_DELAY = 900
const RETRY_SOON = 4000 // the first three times
const RETRY_LATER = 15000
const MAX_TRIES = 60 // about 15 minutes; after that the next edit, or the connection coming back, tries again

// The autosavers with something not saved yet, those whose page has been left included.
const active = new Set()

export function createAutosave({ id = '' } = {}) {
  const timers = {}
  const waiting = {}
  const sending = {}
  const chains = {}
  const failed = {}
  let tell = () => {}
  let state = 'idle'
  let open = false
  let taken = false
  let edits = 0

  const set = (next, message = '') => { state = next; tell(next, message) }
  const unsaved = () => Object.keys(waiting).length > 0 || Object.keys(sending).length > 0
  const track = () => { if (unsaved() && !taken) active.add(self); else active.delete(self) }

  function run(key) {
    clearTimeout(timers[key])
    const job = waiting[key]
    if (!job) return chains[key] || Promise.resolve()
    delete waiting[key]
    sending[key] = [...(sending[key] || []), job]
    chains[key] = (chains[key] || Promise.resolve())
      .then(() => job.save(job.fields))
      .then(() => { delete failed[key] }, (e) => {
        console.error(e)
        if (taken) return
        const tries = (failed[key]?.tries || 0) + 1
        failed[key] = { tries, message: e?.message || String(e) }
        // Keep what was not saved (newer typing wins) and try again.
        // The retry sends what is in the boxes now, not this save's older copy:
        // a later save may have gone through since, and must not be undone.
        const now = job.current() || {}
        const fields = Object.fromEntries(Object.keys(job.fields).map((k) => [k, k in now ? now[k] : job.fields[k]]))
        waiting[key] = { ...job, fields: { ...fields, ...(waiting[key]?.fields || {}) } }
        const again = `retry:${key}`
        if (tries < MAX_TRIES && !timers[again]) timers[again] = setTimeout(() => { delete timers[again]; run(key) }, tries <= 3 ? RETRY_SOON : RETRY_LATER)
      })
      .then(() => {
        sending[key] = sending[key].filter((j) => j !== job)
        if (!sending[key].length) delete sending[key]
        track()
        const problem = Object.values(failed)[0]
        if (problem) set('error', problem.message)
        // "Saved ✓" for a moment, then "All changes saved" stays up until the next edit.
        else if (!unsaved()) { set('saved'); setTimeout(() => { if (state === 'saved') set('synced') }, 2500) }
      })
    return chains[key]
  }

  const self = {
    id,
    /** The editor is on screen: `onState(state, message)` drives its save indicator. */
    open(onState) { tell = onState; open = true },
    /** The editor has been left: what is waiting is saved now, and a failed save goes on trying. */
    close() { tell = () => {}; open = false; return self.flush() },
    isOpen: () => open,
    unsaved,
    /** How many changes have been typed so far, to tell whether anything was typed during a load. */
    edits: () => edits,
    /** `current` returns the newest copy of what the key saves, for a retry. */
    queue(key, fields, save, current) {
      edits++
      waiting[key] = { save, current, fields: { ...(waiting[key]?.fields || {}), ...fields } }
      track()
      set('saving')
      clearTimeout(timers[key])
      timers[key] = setTimeout(() => run(key), SAVE_DELAY)
    },
    /** Sends everything still waiting; resolves once that and what was already on its way has been tried. */
    flush: () => Promise.all([...new Set([...Object.keys(waiting), ...Object.keys(sending)])].map(run)),
    /** Hands over what is not saved ({ key: fields }) to a new editor on the same report, and stops. */
    take() {
      const out = {}
      for (const [key, jobs] of Object.entries(sending)) for (const j of jobs) out[key] = { ...out[key], ...j.fields }
      for (const [key, job] of Object.entries(waiting)) { out[key] = { ...out[key], ...job.fields }; delete waiting[key] }
      taken = true
      Object.values(timers).forEach(clearTimeout)
      track()
      return out
    },
  }
  return self
}

/**
 * Waits for the saves of an editor just left, so a report or list read next has them.
 * Not for ever: on a connection that hangs, the page still opens.
 */
export async function savesSettled(ms = 5000) {
  if (!active.size) return
  let timer
  await Promise.race([Promise.all([...active].map((a) => a.flush())), new Promise((r) => { timer = setTimeout(r, ms) })])
  clearTimeout(timer)
}

/** Something typed in a report is still not in the database: logging out would lose it. */
export const reportsUnsaved = () => active.size > 0

/** What an earlier editor of this report could not save yet ({ key: fields }), for the new one to show and save. */
export function takeUnsaved(id) {
  const out = {}
  for (const a of [...active]) {
    if (a.id !== id || a.isOpen()) continue
    for (const [key, fields] of Object.entries(a.take())) out[key] = { ...out[key], ...fields }
  }
  return out
}

/** Closing the tab while something is not saved: save it, and ask first. */
export function onTabClose(e) {
  if (!active.size) return
  active.forEach((a) => a.flush())
  e.preventDefault()
  e.returnValue = ''
}
const flushAll = () => active.forEach((a) => a.flush())
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('beforeunload', onTabClose)
  // Back online: no need to wait for the next try.
  window.addEventListener('online', flushAll)
  // Another tab or app in front: a tablet may close this page without a word.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushAll() })
}

// ---------------- The report's own fields ----------------
// The learner skills are one column ({ ready: 3, ... }), so a click used to send all of them as
// this browser knew them: a report left open since the morning put the morning's levels back over
// the ones given since. Each skill is now a field of its own, 'skills.ready', and only the ones
// clicked are written, into the column as it is in the database at that moment.
const SKILL = 'skills.'
const split = (fields) => {
  const rest = {}
  const skills = {}
  for (const [k, v] of Object.entries(fields)) if (k.startsWith(SKILL)) skills[k.slice(SKILL.length)] = v; else rest[k] = v
  return { rest, skills, some: Object.keys(skills).length > 0 }
}

/** The field name for one learner skill. */
export const skillField = (key) => `${SKILL}${key}`

/** The report with these changes, as the editor shows it. */
export function withReportFields(report, fields) {
  const { rest, skills, some } = split(fields)
  return { ...report, ...rest, ...(some && { skills: { ...(report.skills || {}), ...skills } }) }
}

/** The report's fields by the names autosave uses, for a retry. */
export const reportFields = (report) => ({ ...report, ...Object.fromEntries(Object.entries(report?.skills || {}).map(([k, v]) => [skillField(k), v])) })

/** Writes the changed fields of one report. */
export async function saveReportFields(db, id, fields) {
  const { rest, skills, some } = split(fields)
  if (!some) return db.reports.patch(id, rest)
  const now = await db.reports.get(id)
  if (!now) throw new Error('This report no longer exists.')
  return db.reports.patch(id, { ...rest, skills: { ...(now.skills || {}), ...skills } })
}
