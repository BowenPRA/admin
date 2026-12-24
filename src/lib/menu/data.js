// The weekly menus in the database (supabase/updates-2026-12-24-menu.sql): reading a week,
// saving boxes, the kitchen's file, and asking Claude to read it. Scheduling and tests are in
// lib/mail.js, with the other emails. Without Supabase (offline development) all of it is kept
// in this browser, with the same rules.
//
// Claude: the office attaches the kitchen's PDF or picture and presses "Ask Claude to read it".
// The newsletter-claude Edge Function starts the newsletter routine (BowenPRA/newsletter,
// routine/read-menu.md), which fills in the week in both languages and lists what does not match.
// It never schedules or sends, and the database stops it from trying.

import { supabase, hasSupabase } from '../supabaseClient.js'
import { genId } from '../db.js'
import { prepareProofFile } from '../proof.js'
import { MEALS } from './week.js'

const BUCKET = 'adm-menu'
export const MENU_ACCEPT = 'application/pdf,image/*'
const COLS = 'id, monday, school_year, quarter, week, en, vi, file, claude, updated_by, updated_at'

const nowIso = () => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')

function menuError(e) {
  const msg = e?.message || String(e)
  if (/adm_menu/i.test(msg) && /does not exist|could not find|schema cache/i.test(msg)) {
    return new Error('The weekly menu is not set up in the database yet: run supabase/updates-2026-12-24-menu.sql in Supabase, then reload.')
  }
  if (/bucket not found/i.test(msg)) return new Error('The menu\'s file folder is not set up yet: run supabase/updates-2026-12-24-menu.sql in Supabase, then reload.')
  return e instanceof Error ? e : new Error(msg)
}
const throwIf = (error) => { if (error) throw menuError(error) }

// ---------------- offline: this browser ----------------
const LS = 'pra-admin-menus-v1'
const lsRead = () => { try { return JSON.parse(localStorage.getItem(LS) || '[]') } catch { return [] } }
const lsWrite = (rows) => localStorage.setItem(LS, JSON.stringify(rows))
function lsChange(id, fn) {
  const rows = lsRead()
  const row = rows.find((r) => r.id === id)
  if (!row) throw new Error('This menu no longer exists.')
  fn(row)
  Object.assign(row, { updated_by: 'offline', updated_at: nowIso() })
  lsWrite(rows)
  return structuredClone(row)
}

// ---------------- reading and writing ----------------
/** The menu of a week (its Monday, or `id`), or null when nobody has started it. */
export async function getMenu({ monday, id }) {
  if (!hasSupabase) return lsRead().find((r) => (id ? r.id === id : r.monday === monday)) || null
  const { data, error } = await supabase.from('adm_menus').select(COLS).eq(id ? 'id' : 'monday', id || monday).maybeSingle()
  throwIf(error)
  return data
}

/** Makes the week's menu (emptyMenu in week.js), or returns the one a colleague has just made. */
export async function startMenu(menu, schoolYear) {
  if (!hasSupabase) {
    const rows = lsRead()
    const there = rows.find((r) => r.monday === menu.monday)
    if (there) return there
    const row = { id: genId(), school_year: schoolYear, file: null, claude: {}, ...menu, updated_by: 'offline', updated_at: nowIso() }
    lsWrite([...rows, row])
    return row
  }
  const { data, error } = await supabase.rpc('adm_menu_start', { p_monday: menu.monday, p_school_year: schoolYear, p_quarter: menu.quarter, p_week: menu.week, p_en: menu.en, p_vi: menu.vi })
  throwIf(error)
  return data
}

/** Saves boxes: [{ lang, meal, day, dishes }]. Only those change. Returns the menu. */
export async function saveBoxes(id, edits) {
  if (!hasSupabase) return lsChange(id, (m) => { for (const e of edits) m[e.lang][e.meal][e.day] = e.dishes })
  const { data, error } = await supabase.rpc('adm_menu_edit', { p_menu: id, p_edits: edits })
  throwIf(error)
  return data
}

// ---------------- the kitchen's file ----------------
const dataUrl = (blob) => new Promise((resolve, reject) => {
  const r = new FileReader()
  r.onload = () => resolve(String(r.result))
  r.onerror = reject
  r.readAsDataURL(blob)
})

/** Attaches a PDF or a picture (scaled down like a payment screenshot) in place of the one there was. */
export async function attachFile(menu, file) {
  const f = await prepareProofFile(file)
  if (!hasSupabase) {
    const data = await dataUrl(f.blob)
    return lsChange(menu.id, (m) => { m.file = { name: f.name, type: f.type, size: f.blob.size, data } })
  }
  const path = `${menu.id}/${genId()}.${f.ext}`
  const up = await supabase.storage.from(BUCKET).upload(path, f.blob, { contentType: f.type, upsert: false })
  throwIf(up.error)
  const { data, error } = await supabase.rpc('adm_menu_file', { p_menu: menu.id, p_file: { name: f.name, path, type: f.type, size: f.blob.size } })
  // Refused (scheduled meanwhile, say): the file nobody points to does not stay behind. The same for the one replaced.
  const old = error ? path : menu.file?.path
  if (old) await supabase.storage.from(BUCKET).remove([old]).catch(() => null)
  throwIf(error)
  return data
}

/** A link the browser can open, good for an hour. */
export async function fileUrl(file) {
  if (file?.data) return file.data
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(file.path, 3600)
  throwIf(error)
  return data.signedUrl
}

// ---------------- Claude ----------------
export const claudeState = (menu) => menu?.claude?.status || ''
/** A run that died: still 'working' 90 minutes after it started. From then on staff may write, cancel or ask again. */
export const claudeStale = (menu) => claudeState(menu) === 'working' && Date.now() - Date.parse(menu.claude.started_on || '') > 90 * 60000
export const claudeBusy = (menu) => ['requested', 'working'].includes(claudeState(menu)) && !claudeStale(menu)

const claude = async (id, action, value, offline) => {
  if (!hasSupabase) return lsChange(id, offline)
  const { data, error } = await supabase.rpc('adm_menu_claude', { p_menu: id, p_action: action, p_value: value })
  throwIf(error)
  return data
}

/** Asks Claude to read the attached file and fill in the week. */
export const askToRead = (menu, note = '') => claude(menu.id, 'ask', { note }, (m) => {
  if (!m.file) throw new Error('Attach the kitchen\'s menu first.')
  m.claude = { status: 'requested', asked_by: 'offline', asked_on: nowIso(), note }
})
export const cancelAsk = (menu) => claude(menu.id, 'cancel', {}, (m) => { m.claude = { ...m.claude, status: 'cancelled' } })
/** Ticks a line of "to confirm" off, or puts it back. */
export const settle = (menu, index, settled) => claude(menu.id, 'settle', { index, settled }, (m) => {
  const line = m.claude.to_confirm[index]
  if (settled) line.settled = { by: 'offline', on: nowIso() }
  else delete line.settled
})

/** Starts the routine now. { ok } or { ok: false, why }: the request stands either way. */
export async function startReading(menu) {
  if (!hasSupabase) return { ok: false, why: 'offline' }
  try {
    const { error } = await supabase.functions.invoke('newsletter-claude', { body: { menu: menu.id } })
    if (!error) return { ok: true }
    let why = error.message
    try { why = (await error.context?.json())?.error || why } catch { /* keep the first message */ }
    return { ok: false, why }
  } catch (e) { return { ok: false, why: e.message || String(e) } }
}

/** Claude's lines to confirm, Monday to Friday, each with its place in the saved list (for settle). */
export const toConfirm = (menu) => (claudeState(menu) === 'done' && Array.isArray(menu.claude.to_confirm) ? menu.claude.to_confirm : []).map((c, index) => ({ ...c, index }))
  .sort((a, b) => a.day - b.day || MEALS.indexOf(a.meal) - MEALS.indexOf(b.meal))
