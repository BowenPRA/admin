// Reading and saving the answers to the Early Years weekly questions (eyQuestions.js).
// One row per question, per class, per week (supabase/updates-2026-10-22-ey-questions.sql),
// so two teachers answering different questions of one form never overwrite each other.
// Without Supabase (offline development) the answers are kept in this browser.

import { supabase, hasSupabase } from '../supabaseClient.js'
import { addDays, quarterWeek, toDate } from './dates.js'

const TABLE = 'adm_ey_answers'
const LS = 'pra-admin-ey-answers-v1'
const CONFLICT = 'school_year,quarter,week,class_key,question'

const setupHint = 'The Early Years questions are not set up in the database yet. Run supabase/updates-2026-10-22-ey-questions.sql in Supabase, then reload.'
function answersError(e) {
  const msg = e?.message || String(e)
  if (/adm_ey_answers/i.test(msg) && /does not exist|not found|schema cache|could not find/i.test(msg)) return new Error(`${setupHint} (${msg})`)
  return new Error(msg)
}

const lsRead = () => { try { return JSON.parse(localStorage.getItem(LS) || '[]') } catch { return [] } }
const lsWrite = (rows) => localStorage.setItem(LS, JSON.stringify(rows))
const same = (a, b) => a.school_year === b.school_year && Number(a.quarter) === Number(b.quarter) && Number(a.week) === Number(b.week) && a.class_key === b.class_key && a.question === b.question

/** Every answer of a quarter (both classes, every week). */
export async function listAnswers({ school_year, quarter }) {
  if (!hasSupabase) return lsRead().filter((r) => r.school_year === school_year && Number(r.quarter) === Number(quarter))
  const { data, error } = await supabase.from(TABLE).select('*').eq('school_year', school_year).eq('quarter', quarter).limit(2000)
  if (error) throw answersError(error)
  return data || []
}

/** Saves one answer; returns the saved row (with who saved it and when). */
export async function saveAnswer({ school_year, quarter, week, class_key, question, answer }) {
  const row = { school_year, quarter: Number(quarter), week: Number(week), class_key, question, answer: String(answer ?? '') }
  if (!hasSupabase) {
    const rows = lsRead()
    const i = rows.findIndex((r) => same(r, row))
    const saved = { ...(i >= 0 ? rows[i] : { id: Math.random().toString(36).slice(2), created_at: new Date().toISOString() }), ...row, updated_by: 'offline', updated_at: new Date().toISOString() }
    if (i >= 0) rows[i] = saved; else rows.push(saved)
    lsWrite(rows)
    return saved
  }
  const { data, error } = await supabase.from(TABLE).upsert(row, { onConflict: CONFLICT }).select('*').single()
  if (error) throw answersError(error)
  return data
}

/**
 * The quarter and week being answered on `today`: that of its Friday, as the newsletter counts the
 * issue the answers are for. Only a week shared by two quarters differs from the day's own (22 to
 * 26 March 2027: Quarter 3 ends on the Wednesday, and the newsletter is Quarter 4 Week 1).
 */
export function answerWeek(today, calendar) {
  const monday = addDays(today, -((toDate(today).getUTCDay() + 6) % 7))
  return quarterWeek(addDays(monday, 4), calendar)
}

/** The key the page keeps an answer under: '2|nursery|communication.1'. */
export const answerId = (week, classKey, question) => `${week}|${classKey}|${question}`

/** The answers just read (by answerId) laid over those on screen: one saved here while the reading was on its way is newer, and stays. */
export function newestAnswers(shown, read) {
  const out = new Map(shown || [])
  for (const [id, r] of read) if (!(out.get(id)?.updated_at > r.updated_at)) out.set(id, r)
  return out
}
