// Quick find (components/search/QuickFind.jsx): one box that finds a student, a page of the menu and,
// for office accounts, a lead or an enrollment form that has no student yet. This file only decides
// what matches and in which order; what a person may see is decided by what is handed in.

import { foldName } from './names.js'
import { contactsOf, endDateOf, isEnrolled, isPending, startsLater } from './studentRecords.js'
import { normalizeCode } from './studentIds.js'
import { studentsOfLead } from './leads.js'
import { dayText } from './studentDates.js'
import { isTrial, onTrial, trialOf, trialShort } from './trial.js'

const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

/** Lower case, no accents, words with one space between them: "Nguyễn-Anh  (Bống)" -> "nguyen anh bong". */
export const words = (s) => foldName(s).replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
const plain = (s) => foldName(s).replace(/\s+/g, ' ')
/** A phone number as digits only, +84 as 0, so 0912..., +84 912... and 84912... are the same number. */
export const phoneDigits = (s) => {
  const text = String(s || '').trim()
  const digits = text.replace(/\D/g, '')
  return /^(\+\s*84|0084)/.test(text) || (digits.startsWith('84') && digits.length >= 10) ? digits.replace(/^(00)?84/, '0').replace(/^00/, '0') : digits
}
/** The number itself out of "Mẹ (0793 000 111)", for copying. */
export const bareNumber = (s) => (String(s).match(/\+?\d[\d\s.-]{6,}\d/)?.[0] || String(s)).trim()
/** The numbers in a phone box, which may hold both parents'. */
export const phonesIn = (s) => String(s || '').split(/[|,;/\n]+/).map((p) => p.trim()).filter((p) => p.replace(/\D/g, '').length >= 6)
const emailsIn = (s) => String(s || '').split(/[,;\s]+/).filter((e) => e.includes('@'))

const person = ({ name, email, phone }) => ({
  name: String(name || '').trim(), key: words(name),
  emails: emailsIn(email).map((text) => ({ text, key: text.toLowerCase() })),
  phones: phonesIn(phone).map((text) => ({ text, key: phoneDigits(text) })),
})

/**
 * Everything the box looks through, folded once so that typing only compares.
 * `leads` and `forms` are for office accounts and may be left out. A lead or form that already has its
 * student is not listed by itself: the parent's name and address on it lead to that student instead.
 */
export function buildIndex({ students = [], families = [], leads = [], forms = [] }) {
  const kids = new Map()
  students.forEach((s) => { if (s.family_id) kids.set(s.family_id, [...(kids.get(s.family_id) || []), s]) })
  const famById = new Map(families.map((f) => [f.id, f]))
  const extra = new Map() // student id -> parents known only from their lead or form
  const add = (id, p) => extra.set(id, [...(extra.get(id) || []), p])

  const known = new Set(students.map((s) => s.id))
  const looseForms = forms.filter((f) => {
    if (!known.has(f.student_id)) return true
    add(f.student_id, { name: f.parent_name, email: f.parent_email, phone: f.parent_phone })
    return false
  })
  const looseLeads = leads.filter((l) => {
    const { linked, matched } = studentsOfLead(l, students, families)
    const own = linked.length ? linked : matched
    own.forEach((s) => add(s.id, { name: l.family, email: l.email, phone: l.phone }))
    return !own.length
  })

  return {
    students: students.map((s) => {
      const fam = famById.get(s.family_id)
      const parents = [...(fam ? contactsOf(fam, kids.get(fam.id)) : []), { email: `${fam?.email || ''} ${s.parents_email || ''}`, phone: `${fam?.phone || ''} | ${s.parent_phone || ''}` }, ...(extra.get(s.id) || [])]
      const code = normalizeCode(s.student_code).toLowerCase()
      return {
        kind: 'student', id: s.id, s, rank: isEnrolled(s) ? 0 : isPending(s) ? 1 : 2, sortName: plain(s.full_name),
        nick: words(s.nickname), full: words(s.full_name), first: words(s.first_name),
        code, codeNumber: code.replace(/^\D+0*/, ''), rawCode: String(s.student_code || '').toLowerCase(),
        family: fam?.name || '', familyKey: words(fam?.name), parents: parents.map(person),
      }
    }),
    leads: looseLeads.map((l) => ({ kind: 'lead', id: l.id, l, rank: l.archived ? 1 : 0, sortName: plain(l.family), title: words(l.family), others: words(l.children), parents: [person({ email: l.email, phone: l.phone })] })),
    forms: looseForms.map((f) => ({ kind: 'form', id: f.id, f, rank: f.checked_at ? 1 : 0, sortName: plain(f.student_name), title: words(f.student_name), others: '', parents: [person({ name: f.parent_name, email: f.parent_email, phone: f.parent_phone })] })),
  }
}

const startsWords = (text, parts) => { const list = text.split(' '); return !!text && parts.every((p) => list.some((w) => w.startsWith(p))) }

/** What was typed, in the forms it is compared in. */
export function readQuery(q) {
  const raw = plain(q)
  const text = words(q)
  const digits = /^[\d\s+().-]+$/.test(raw) && raw.replace(/\D/g, '').length >= 4 ? phoneDigits(raw) : ''
  return { raw, text, parts: text ? text.split(' ') : [], digits, email: /^\S{3,}$/.test(raw) ? raw : '' }
}

/** A parent's name, address or number: { kind, text } of what matched, or null. */
function parentMatch(parents, q) {
  for (const p of parents) if (q.text.length > 1 && startsWords(p.key, q.parts)) return { kind: 'parent', text: p.name }
  if (q.digits) for (const p of parents) { const hit = p.phones.find((x) => x.key.includes(q.digits)); if (hit) return { kind: 'phone', text: hit.text } }
  if (q.email) for (const p of parents) { const hit = p.emails.find((x) => x.key.includes(q.email)); if (hit) return { kind: 'email', text: hit.text } }
  return null
}

/**
 * How well one student fits: { score, why }, lower first, or null. 0 the whole name or ID, 1 a name that
 * starts with it, 2 every word typed starts a word of the names, 3 somewhere inside a name, 4 part of the
 * ID, 5 the family's name, 6 a parent. `why` is what to say when it was not the name or the ID.
 */
export function matchStudent(e, q) {
  if (!q.text) return null
  const names = [e.nick, e.full, e.first].filter(Boolean)
  const byFirst = (test) => (!test(e.nick) && !test(e.full) && test(e.first) ? { kind: 'firstName', text: e.s.first_name } : null)
  if (names.includes(q.text)) return { score: 0, why: byFirst((n) => n === q.text) }
  if (e.code && (q.text === e.code || q.raw === e.rawCode || (/^\d+$/.test(q.text) && q.text.replace(/^0+/, '') === e.codeNumber))) return { score: 0, why: null }
  if (names.some((n) => n.startsWith(q.text))) return { score: 1, why: byFirst((n) => n.startsWith(q.text)) }
  if (startsWords(`${e.full} ${e.nick}`, q.parts)) return { score: 2, why: null }
  if (startsWords(names.join(' '), q.parts)) return { score: 2, why: { kind: 'firstName', text: e.s.first_name } }
  if (q.text.length > 1 && q.parts.every((p) => e.full.includes(p) || e.nick.includes(p))) return { score: 3, why: null }
  if (q.text.length > 1 && e.code && e.code.startsWith(q.text)) return { score: 4, why: null }
  if (q.text.length > 1 && startsWords(e.familyKey, q.parts)) return { score: 5, why: { kind: 'family', text: e.family } }
  const parent = parentMatch(e.parents, q)
  return parent && { score: 6, why: parent }
}

function matchOther(e, q) {
  if (!q.text) return null
  if (e.title.startsWith(q.text)) return { score: 1, why: null }
  if (startsWords(e.title, q.parts)) return { score: 2, why: null }
  if (startsWords(e.others, q.parts)) return { score: 3, why: null } // the children are on the line already
  const parent = parentMatch(e.parents, q)
  return parent && { score: 6, why: parent }
}

const rankAll = (list, q, match) => list.map((e) => { const m = match(e, q); return m && { ...m, e } }).filter(Boolean)
  .sort((a, b) => a.score - b.score || a.e.rank - b.e.rank || a.e.sortName.localeCompare(b.e.sortName))

/** Pages of the menu by name: `pages` = [{ to, names: [in every language] }]. Not from one letter. */
export function matchPages(pages, q) {
  if (q.text.length < 2) return []
  return pages.map((p) => {
    const names = p.names.map(words)
    const score = names.some((n) => n.startsWith(q.text) || q.text === `${n}s`) ? 1 : names.some((n) => startsWords(n, q.parts)) ? 2 : null
    return score && { score, e: { kind: 'page', id: p.to, ...p } }
  }).filter(Boolean).sort((a, b) => a.score - b.score)
}

/**
 * The results for what was typed: { groups: [{ id, items, more }], best }. Students come first unless a page
 * fits the words better (typing "invoice"). `more` is how many matched beyond the ones listed.
 */
export function quickFind(index, pages, query, { limit = 8, few = 4 } = {}) {
  const q = readQuery(query)
  const cut = (id, all, n) => ({ id, items: all.slice(0, n), more: Math.max(0, all.length - n) })
  const students = cut('students', rankAll(index.students, q, matchStudent), limit)
  const pageHits = cut('pages', matchPages(pages, q), few)
  const forms = cut('forms', rankAll(index.forms, q, matchOther), few)
  const leads = cut('leads', rankAll(index.leads, q, matchOther), few)
  // Three letters are as likely a parent's name (Hoa) as a page (Hoá đơn).
  const pageFirst = q.text.length > 3 && pageHits.items.length && pageHits.items[0].score < (students.items[0]?.score ?? 9)
  return (pageFirst ? [pageHits, students, forms, leads] : [students, forms, leads, pageHits]).filter((g) => g.items.length)
}

/** Where a student stands, in a word and a date: { key, vars, tone } for t() and the chip. */
export function standing(s, lang = 'en', today = localToday()) {
  const start = String(s.start_date || '').slice(0, 10)
  if (isEnrolled(s)) return startsLater(s, today) ? { key: 'qfStarts', vars: { date: dayText(start, lang, today) }, tone: 'sky' } : { key: 'enrolled', tone: 'green' }
  if (isPending(s)) {
    if (isTrial(s)) {
      const tr = trialOf(s)
      if (onTrial(s, today)) return { key: 'qfTrialNow', tone: 'teal' }
      return { key: tr.to < today ? 'qfTrialOver' : 'qfTrial', vars: { dates: trialShort(tr, lang) }, tone: tr.to < today ? 'amber' : 'teal' }
    }
    return start > today ? { key: 'qfStarts', vars: { date: dayText(start, lang, today) }, tone: 'amber' } : { key: 'pending', tone: 'amber' }
  }
  const end = endDateOf(s)
  return end ? { key: 'qfLeft', vars: { date: dayText(end, lang, today) }, tone: 'slate' } : { key: 'past', tone: 'slate' }
}

// The last students opened on this computer: only their ids are kept, so a name shows only to
// someone whose account can read that student.
const RECENT_KEY = 'pra-admin-recent-students'
export const RECENT_MAX = 6
export function recentStudents() {
  try { const v = JSON.parse(localStorage.getItem(RECENT_KEY)); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [] } catch { return [] }
}
export function rememberStudent(id) {
  if (!id) return
  try { localStorage.setItem(RECENT_KEY, JSON.stringify([id, ...recentStudents().filter((x) => x !== id)].slice(0, RECENT_MAX))) } catch { /* ignore */ }
}

/** At sign-out: the next person on a shared computer starts with an empty list. */
export function forgetRecentStudents() { try { localStorage.removeItem(RECENT_KEY) } catch { /* ignore */ } }

/** Opens the box from anywhere on the page (Layout listens). */
export const QUICK_FIND_EVENT = 'pra-quick-find'
export const openQuickFind = () => window.dispatchEvent(new Event(QUICK_FIND_EVENT))
