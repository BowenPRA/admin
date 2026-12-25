import { contactsOf } from './studentRecords'
import { foldName } from './names'

// Who may collect a student, and who must not (pages/Pickups.jsx, the class lists).
//   parents  on the family record, else on the website form: they may always collect
//            (the pick-up policy), unless a row says no
//   people   rows of adm_pickups, plus the pick-up people on the website form that no row stands in for
//   banned   rows that say no; a parent with the same name leaves the parents
// People are told apart by name only. A phone number is no proof: families give one number for two
// people, and a banned parent has been found on file with someone else's number.

export const RULES = ['allowed', 'not_allowed', 'removed']
export const SOURCES = ['form', 'email', 'office']

const words = (name) => foldName(name).replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean)

/** The same person: the same words in any order, or a shorter version of the name with two words or more. */
export function samePerson(a, b) {
  const x = words(a)
  const y = words(b)
  if (!x.length || !y.length) return false
  const [short, long] = x.length <= y.length ? [x, y] : [y, x]
  if (short.length === 1 && long.length > 1) return false
  return short.every((w) => long.includes(w))
}
/** A "must not collect" row reaches further: a first name alone is enough, so a doubt never reads as a yes. */
const refuses = (row, name) => {
  const x = words(row.name)
  const y = words(name)
  return x.length > 0 && y.length > 0 && (x.every((w) => y.includes(w)) || y.every((w) => x.includes(w)))
}

const filled = (list) => (list || []).filter((c) => c && (c.name || c.phone || c.email))
const ended = (row, today) => !!row.until && String(row.until).slice(0, 10) < today

/** The rows of one student that say no and hold today. */
export const bannedNow = (rows, today) => (rows || []).filter((r) => r.rule === 'not_allowed' && !ended(r, today))

/** The newest website form of a student. */
export const formOf = (enrollments, studentId) => (enrollments || []).filter((e) => e.student_id === studentId)
  .sort((a, b) => String(b.submitted_at || '').localeCompare(String(a.submitted_at || '')))[0] || null

/** Everything the page shows for one student. `today` = 'YYYY-MM-DD'. */
export function pickupList(student, { family, kids = [], form = null, rows = [], check = null, today }) {
  const own = rows.filter((r) => r.student_id === student.id)
  const now = own.filter((r) => r.rule !== 'removed' && !ended(r, today))
  const banned = bannedNow(now, today)
  const isBanned = (name) => banned.some((b) => refuses(b, name))
  const contacts = filled(family?.contacts?.length ? family.contacts : form?.data?.parents?.length ? form.data.parents : contactsOf(family, kids.length ? kids : [student]))
  const may = contacts.filter((c) => !isBanned(c.name))
  // Someone the office has already dealt with (corrected, taken off, refused) is not brought back by the form.
  const fromForm = filled(form?.data?.pickup).filter((p) => !own.some((r) => samePerson(r.form_name || r.name, p.name || p.phone)))
    .map((p) => ({ name: p.name || p.phone, relation: p.relation || '', phone: p.phone || '', rule: 'allowed', source: 'form', source_date: String(form.submitted_at || '').slice(0, 10), form_id: form.id }))
  const named = [...now.filter((r) => r.rule === 'allowed' && !isBanned(r.name)), ...fromForm.filter((p) => !isBanned(p.name))]
  // A parent named again as a pick-up person is shown once, with what the family record leaves empty.
  const parents = may.map((c) => {
    const p = named.find((n) => samePerson(n.name, c.name))
    return p ? { ...c, relation: c.relation || p.relation, phone: c.phone || p.phone } : c
  })
  const people = named.filter((p) => !may.some((c) => samePerson(c.name, p.name)))
  const past = own.filter((r) => r.rule === 'removed' || ended(r, today))
  const status = check?.confirmed_on ? 'confirmed' : named.length ? 'named' : 'ask'
  return { student, parents, people, banned, past, status, confirmedOn: check?.confirmed_on || null }
}
