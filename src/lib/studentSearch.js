// The search box on Students: any words in any order, accents and capitals aside, in the names, the
// ID, the class, the family, the parents' names, their emails and their phone numbers.

import { foldName } from './names'
import { normalizeCode } from './studentIds'
import { contactsOf } from './studentRecords'

const digits = (v) => String(v || '').replace(/\D/g, '')
/** A phone number as its digits, with +84 written as 0. */
const local = (d) => d.replace(/^(00)?84(?=\d{9})/, '0')

/** What can be found about one student: { text, words, number, phones }. `fam` is their family, `kids` its children. */
export function searchIndex(s, fam = null, kids = []) {
  const contacts = fam ? contactsOf(fam, kids) : []
  const text = foldName([
    s.full_name, s.nickname, s.first_name, s.student_code, normalizeCode(s.student_code), s.level, s.class_group,
    fam?.name, fam?.email, s.parents_email, ...contacts.flatMap((c) => [c.name, c.email]),
  ].filter(Boolean).join(' ').replace(/\s+/g, ' '))
  const phones = [fam?.phone, s.parent_phone, ...contacts.map((c) => c.phone)].filter(Boolean)
    .flatMap((p) => String(p).split(/[|,;/\n]+/)).map((p) => local(digits(p))).filter((p) => p.length >= 6)
  return { text, words: new Set(text.split(' ')), number: normalizeCode(s.student_code).replace(/^\D+0*/, ''), phones }
}

/**
 * Whether the student fits what was typed. A number of one or two digits is a class or an ID, so it has to be
 * a word of its own: "Year 7" is not a Year 3 child whose ID is S0071. A number of four digits or more is also
 * looked for in the phone numbers.
 */
export function matchesSearch(index, typed) {
  const needle = foldName(String(typed || '').replace(/\s+/g, ' '))
  if (!needle) return true
  if (needle.split(' ').every((w) => (/^\d{1,2}$/.test(w) ? index.words.has(w) : index.text.includes(w)))) return true
  if (/^\d+$/.test(needle) && needle.replace(/^0+/, '') === index.number) return true
  const d = local(digits(needle))
  return d.length >= 4 && /^[\d\s+().-]+$/.test(needle) && index.phones.some((p) => p.includes(d))
}
