// The trial-day email (Yvonne, 18 November 2026). Each family with a trial booked gets one
// email before the first trial day: when, what to bring, the fee, the enrollment form if it
// has not come in, and the Family Guidebook attached. The office writes the wording under
// Office > Emails > Trial day; The Current fills it in for one family, the office changes what
// it likes and presses Send, and it goes from admin@ through the outbox
// (supabase/updates-2026-11-18-trial-email.sql). Where it stands for each child is in
// lib/trial.js (trialMailState); the flags are on Home, on the Students list and on the
// new-student checklist. Since 1 December 2026 (Bowen) {schedule} also gives each child's
// timetable for the trial days, from the Schedule page (timetableBlocks below).

import { useEffect, useState } from 'react'
import { hasSupabase } from './supabaseClient.js'
import { isTrial, trialOf, trialNote, trialMailOf, trialMailState, TRIAL_FLAG_DAYS } from './trial'
import { parentEmails, formFor, writeOnboarding, startedBy } from './onboarding'
import { contactsOf } from './studentRecords'
import { callName } from './supplyCheck'
import { MONTHS_LONG_EN } from './printFormat'
import { renderFamily, queueTrialMail, listTemplates, DEFAULT_TEMPLATES } from './mail'
import { classForYearGroup, cellOf, parseTime } from './schedule'
import { db } from './db'

export const ENROLL_FORM_URL = 'https://pra.edu.vn/admissions/enroll/'
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const parts = (iso) => { const [y, m, d] = iso.slice(0, 10).split('-').map(Number); return { y, m, d, wd: WEEKDAYS[new Date(y, m - 1, d).getDay()] } }

/** The trial wording (Office > Emails > Trial day), read once; the default until it arrives or when it cannot be read (`enabled` false: a teacher's page). */
export function useTrialTemplate(enabled = true) {
  const [tpl, setTpl] = useState(() => trialTemplate(null))
  useEffect(() => { if (enabled) listTemplates().then((t) => setTpl(trialTemplate(t))).catch(() => {}) }, [enabled])
  return tpl
}

/** The wording with anything missing filled from the default (an older row, or offline). */
export const trialTemplate = (tpls) => {
  const t = tpls?.trial_family || {}
  const d = DEFAULT_TEMPLATES.trial_family
  return { ...d, ...t, guidebook: { ...d.guidebook, ...(t.guidebook || {}) }, subject: { ...d.subject, ...(t.subject || {}) }, body: { ...d.body, ...(t.body || {}) } }
}
export const flagDaysOf = (tpl) => { const n = Number(tpl?.flag_days); return Number.isFinite(n) && n >= 0 ? n : TRIAL_FLAG_DAYS }

/** 'Wednesday 25 November', with the year when it is not this year's. */
export function trialDayText(iso, today = localToday()) {
  const p = parts(iso)
  return `${p.wd} ${p.d} ${MONTHS_LONG_EN[p.m - 1]}${String(p.y) !== today.slice(0, 4) ? ` ${p.y}` : ''}`
}
/** 'Wednesday 25 November', 'Wednesday 25 to Friday 27 November', 'Monday 30 November to Wednesday 2 December'. */
export function trialDaysText(tr, today = localToday()) {
  if (tr.to === tr.from) return trialDayText(tr.from, today)
  const a = parts(tr.from)
  const b = parts(tr.to)
  if (a.y === b.y && a.m === b.m) return `${a.wd} ${a.d} to ${trialDayText(tr.to, today)}`
  if (a.y === b.y) return `${a.wd} ${a.d} ${MONTHS_LONG_EN[a.m - 1]} to ${trialDayText(tr.to, today)}`
  return `${trialDayText(tr.from, today)} to ${trialDayText(tr.to, today)}`
}
/** 'Tom', 'Tom and Lily', 'Tom, Lily and Max'. */
export const andList = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)

// "sarah miller" as typed on a lead becomes "Sarah Miller"; a name with any capital stays as written.
const tidyName = (n) => { const s = String(n || '').trim().replace(/\s+/g, ' '); return s && s === s.toLowerCase() ? s.replace(/(^|[\s'-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()) : s }

/**
 * Trial families: trial children whose trial has not ended, grouped by family (a child with
 * no family is a family of one). Each = { key, fam, kids: [{ s, tr, m }], first, needs, urgent,
 * sent, moved }: `needs` some child has not had the email for their trial days, `urgent` one of
 * those starts within the flag days, `sent` every child has had it. Soonest first.
 */
export function trialFamilies(students, families, { today = localToday(), flagDays = TRIAL_FLAG_DAYS } = {}) {
  const byKey = new Map()
  for (const s of students) {
    if (!isTrial(s)) continue
    const tr = trialOf(s)
    if (tr.to < today) continue
    const key = s.family_id || `student:${s.id}`
    if (!byKey.has(key)) byKey.set(key, { key, fam: families.find((f) => f.id === s.family_id) || null, kids: [] })
    byKey.get(key).kids.push({ s, tr, m: trialMailState(s, { today, flagDays }) })
  }
  return [...byKey.values()].map((g) => {
    g.kids.sort((a, b) => a.tr.from.localeCompare(b.tr.from) || callName(a.s).localeCompare(callName(b.s)))
    const open = g.kids.filter((k) => k.m && !k.m.sent)
    return { ...g, first: g.kids[0].tr.from, needs: open.length > 0, urgent: open.some((k) => k.m.soon), moved: open.some((k) => k.m.moved), sent: g.kids.every((k) => k.m?.sent) }
  }).sort((a, b) => a.first.localeCompare(b.first))
}
/**
 * The families on Home's list of trial emails: those with one still to write and those who have had it. A trial
 * that started with none sent is left off: it is too late for the email (Bowen, 23 December 2026).
 */
export const trialMailFamilies = (students, families, opts) => trialFamilies(students, families, opts).filter((g) => g.needs || g.sent)
/** The trial family a child belongs to, or null when the child has no trial still to come. */
export const trialFamilyOf = (student, students, families, opts) =>
  trialFamilies(students, families, opts).find((g) => g.kids.some((k) => k.s.id === student.id)) || null

// ---------------- the timetable for the trial days ----------------

const SHORT_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
// Rows the family does not need: the teachers' own time after pick-up.
const STAFF_ONLY = /teacher time|staff/i
const hm = (n) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`

/** A time range in the trial's note ("8:30 to 9:00, with a parent"), as minutes { start, end }, or null. */
export function noteHours(note) {
  const m = String(note || '').match(/(\d{1,2})[:.h](\d{2})\s*(?:–|—|-|to|until|đến)\s*(\d{1,2})[:.h](\d{2})/i)
  return m ? parseTime(`${m[1]}:${m[2]}–${m[3]}:${m[4]}`) : null
}

/** The days a trial is in class: weekdays from the first to the last trial day, closed days left out. */
export function trialClassDays(tr, closed = new Set()) {
  const out = []
  for (const d = new Date(`${tr.from}T00:00:00`); ; d.setDate(d.getDate() + 1)) {
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    if (iso > tr.to) break
    if (d.getDay() !== 0 && d.getDay() !== 6 && !closed.has(iso)) out.push(iso)
  }
  return out
}

/**
 * One class's timetable on the trial days, as lines: "8:45–9:35 English". A row that differs from
 * day to day names the days: "12:25–13:15 Wed: Boredom; Thu: Review". A lesson that runs on
 * (Learning time, then Learning time) is one line; `hours` (a time in the trial's note) keeps
 * those hours only, the times cut to fit.
 */
export function timetableLines(cls, dates, hours = null) {
  const days = [...new Set(dates.map((iso) => new Date(`${iso}T00:00:00`).getDay() - 1))].filter((d) => d >= 0 && d <= 4).sort()
  const rows = []
  for (const row of cls?.rows || []) {
    const t = parseTime(row.time)
    if (!t || !days.length) continue
    const start = hours ? Math.max(t.start, hours.start) : t.start
    const end = hours ? Math.min(t.end, hours.end) : t.end
    if (start >= end) continue
    const names = days.map((d) => String(cellOf(row, d).s || '').trim())
    if (names.every((n) => !n || STAFF_ONLY.test(n))) continue
    // The days that share a subject, in day order: "Wed and Thu: Snack / Break; Fri: Cooking".
    const bySubject = new Map()
    days.forEach((d, i) => { if (names[i]) { if (!bySubject.has(names[i])) bySubject.set(names[i], []); bySubject.get(names[i]).push(SHORT_DAYS[d]) } })
    const text = bySubject.size === 1 && names.every((n) => n === names[0]) ? names[0]
      : [...bySubject].map(([s, ds]) => `${andList(ds)}: ${s}`).join('; ')
    const prev = rows.at(-1)
    if (prev && prev.text === text && prev.end === start) prev.end = end
    else rows.push({ start, end, text })
  }
  return rows.map((r) => `${hm(r.start)}–${hm(r.end)} ${r.text}`)
}

/**
 * Each child's timetable for the trial days, as blocks of text (a heading line, then the lines).
 * Children in the same class on the same days share one block. Empty without the Schedule (offline
 * before it loads) or for a year group no class takes. `ctx` = { schedule, closed, today }.
 */
export function timetableBlocks(group, { schedule = null, closed = new Set(), today = localToday() } = {}) {
  if (!schedule?.classes?.length) return []
  const name = (s) => callName(s) || s.full_name
  const blocks = new Map()
  for (const { s, tr } of group.kids) {
    const cls = classForYearGroup(schedule, s.level)
    const dates = trialClassDays(tr, closed)
    if (!cls || !dates.length) continue
    const hours = noteHours(trialNote(s))
    const key = [cls.key, tr.from, tr.to, hours ? `${hours.start}-${hours.end}` : ''].join('|')
    if (!blocks.has(key)) blocks.set(key, { names: [], cls, tr, lines: timetableLines(cls, dates, hours) })
    blocks.get(key).names.push(name(s))
  }
  return [...blocks.values()].filter((b) => b.lines.length).map((b) => {
    const teacher = String(b.cls.homeroom || '').trim()
    const head = `${andList(b.names)}'s timetable, ${trialDaysText(b.tr, today)}${teacher ? ` (homeroom teacher ${teacher})` : ''}:`
    return [head, ...b.lines].join('\n')
  })
}

/** The {spots} for one family. `ctx` = { enrollments (null when they could not be read), schedule, closed }. */
export function trialVars(group, { enrollments = null, today = localToday(), schedule = null, closed } = {}) {
  const kidRows = group.kids.map((k) => k.s)
  const contact = contactsOf(group.fam, kidRows).find((c) => String(c.name || '').trim())
  const name = (s) => callName(s) || s.full_name
  const lines = group.kids.map(({ s, tr }) => {
    const note = trialNote(s)
    const when = `${trialDaysText(tr, today)}${note ? `, ${note}` : ''}`
    if (group.kids.length > 1) return `${name(s)} (${s.level}): ${when}`
    return `${tr.to === tr.from ? 'Trial day' : 'Trial days'}: ${when}`
  })
  const timetable = timetableBlocks(group, { schedule, closed, today }).join('\n\n')
  // A form not read yet (enrollments null) is not asked for: The Current cannot tell.
  const noForm = enrollments ? kidRows.filter((s) => !formFor(s, enrollments)) : []
  const form = !noForm.length ? ''
    : `Before the trial day, please fill in our online enrollment form for ${andList(noForm.map(name))}${noForm.length > 1 ? ', one form per child' : ''}, so the teachers can prepare: ${ENROLL_FORM_URL}`
  return {
    parent: tidyName(contact?.name) || 'parents',
    children: andList(kidRows.map(name)),
    first_day: trialDayText(group.first, today).replace(/ \d{4}$/, ''),
    schedule: [lines.join('\n'), timetable].filter(Boolean).join('\n\n'),
    form,
    // For the email window's tick box, not a spot of its own.
    scheduleHead: lines.join('\n'),
    timetable,
  }
}

/** The family's addresses: the parents on the family, else the child's own box. */
export const trialAddresses = (group, students) => [...new Set(group.kids.flatMap(({ s }) => parentEmails(s, group.fam, students)))]

/**
 * The email for one family, filled in from the wording: { to, subject, text, guidebook, timetable, scheduleHead }.
 * `text` is plain text, as the office edits it; mailFrom() turns it into what is sent. `timetable`
 * is the part of {schedule} that withTimetable() takes out or puts back.
 */
export function draftTrialMail(group, tpl, ctx) {
  const t = trialTemplate({ trial_family: tpl })
  const vars = trialVars(group, ctx)
  const out = renderFamily(t, 'en', vars, vars)
  return {
    to: trialAddresses(group, ctx.students || []).join(', '), subject: out.subject, text: out.text,
    guidebook: t.guidebook?.on !== false ? t.guidebook : null,
    timetable: out.text.includes(vars.timetable) ? vars.timetable : '', scheduleHead: vars.scheduleHead,
  }
}

/**
 * The timetable in or out of the text: { text, on, fixed }. `fixed` when the office has changed
 * the timetable or the trial lines above it, so the tick box cannot find its place any more.
 */
export function withTimetable(text, { timetable, scheduleHead }, want) {
  const on = !!timetable && text.includes(timetable)
  if (want === undefined || want === on) return { text, on, fixed: !!timetable && !on && !(scheduleHead && text.includes(scheduleHead)) }
  if (!want) return { text: text.includes(`\n\n${timetable}`) ? text.replace(`\n\n${timetable}`, '') : text.replace(timetable, ''), on: false, fixed: false }
  if (scheduleHead && text.includes(scheduleHead)) return { text: text.replace(scheduleHead, `${scheduleHead}\n\n${timetable}`), on: true, fixed: false }
  return { text, on: false, fixed: true }
}

/** What goes to the outbox: the edited subject and text, written out as the thank-yous are. */
export function mailFrom({ to, subject, text, guidebook }) {
  const out = renderFamily({ subject: { en: subject }, body: { en: text } }, 'en', {}, {})
  return {
    to: String(to || '').trim(), subject: out.subject, text: out.text, html: out.html,
    attachments: guidebook?.url ? [{ url: guidebook.url, name: guidebook.name || 'Family Guidebook.pdf' }] : [],
  }
}

/** Gaps left for the office to fill: "[Lunch: …]". */
export const gapsIn = (text) => String(text || '').match(/\[[^\]\n]{2,}\]/g) || []

/**
 * What a colleague changed since the email window was opened, read just before a real send: { kind: 'sent', rec }
 * when the email has gone meanwhile, { kind: 'moved' } when a child's trial days, or their time or note, are not
 * the ones written in this email. null when nothing did. The database checks neither: the family would get a second
 * email, or the old days, and the child would be marked as told.
 */
export async function trialMailNews(group) {
  for (const { s, tr } of group.kids) {
    const now = await db.students.get(s.id).catch(() => null)
    if (!now) continue
    const rec = trialMailOf(now)
    if (rec && rec.at !== trialMailOf(s)?.at) return { kind: 'sent', rec }
    const t = isTrial(now) ? trialOf(now) : null
    if (t?.from !== tr.from || t.to !== tr.to || trialNote(now) !== trialNote(s)) return { kind: 'moved' }
  }
  return null
}

/**
 * Sends it (or a test to yourself). The database notes it on each child; offline this
 * browser does. Returns the outbox row.
 */
export async function sendTrialMail(group, mail, { test = false, me } = {}) {
  const ids = group.kids.map((k) => k.s.id)
  const row = await queueTrialMail({ studentIds: ids, mail, test, me })
  if (!hasSupabase && !test) {
    for (const { s, tr } of group.kids) {
      await writeOnboarding(db, s, (ob) => {
        if (!ob.started_at) Object.assign(ob, startedBy(me?.email))
        ob.steps.trial_mail = { at: new Date().toISOString(), by: me?.email || '', job: row.id, for: tr.from, to: row.to_addr }
        return ob
      })
    }
  }
  return row
}
