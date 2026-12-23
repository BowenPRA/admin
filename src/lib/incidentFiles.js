// Pictures and documents on an incident: a photo of the injury, a still from the camera,
// a doctor's note. With Supabase they go in the private `adm-incidents` bucket, under the
// incident's id, and the row lists them; offline they are kept as data URLs in the row.
// Picking, pasting and the tiles are the To-Do's (components/todos/TodoFiles.jsx).
// See supabase/updates-2026-11-03-incidents.sql.

import { supabase, hasSupabase } from './supabaseClient.js'
import { incidentsError } from './incidents.js'

const BUCKET = 'adm-incidents'

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`)

const readDataUrl = (blob) => new Promise((resolve, reject) => {
  const r = new FileReader()
  r.onload = () => resolve(String(r.result))
  r.onerror = reject
  r.readAsDataURL(blob)
})

/** Stores one prepared file (prepareTodoFile) for an incident and returns the entry to keep in `incident.files`. */
export async function uploadIncidentFile(incidentId, prepared) {
  const entry = { name: prepared.name, type: prepared.type, size: prepared.blob.size, added_at: new Date().toISOString() }
  if (!hasSupabase) return { ...entry, data: await readDataUrl(prepared.blob) }
  const path = `${incidentId}/${newId()}.${prepared.ext}`
  const { error } = await supabase.storage.from(BUCKET).upload(path, prepared.blob, { contentType: prepared.type, upsert: false })
  if (error) throw new Error(incidentsError(error))
  return { ...entry, path }
}

/** A link the browser can show: signed for an hour (Supabase), or a data URL (offline, or a file not uploaded yet). */
export async function incidentFileUrl(entry) {
  if (entry?.blob) return readDataUrl(entry.blob)
  if (entry?.data) return entry.data
  if (!entry?.path || !hasSupabase) return ''
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(entry.path, 3600)
  if (error) throw new Error(incidentsError(error))
  return data.signedUrl
}

/** Removes stored files (when one is taken off an incident, or the incident is deleted). */
export async function removeIncidentFiles(entries) {
  const paths = (entries || []).map((e) => e?.path).filter(Boolean)
  if (!paths.length || !hasSupabase) return
  const { error } = await supabase.storage.from(BUCKET).remove(paths)
  if (error) throw new Error(incidentsError(error))
}
