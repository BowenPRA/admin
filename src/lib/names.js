// Students' legal first names, used on progress reports instead of nicknames.
// The office can type one on the student record (first_name); otherwise it is
// worked out from the full name, keeping Vietnamese accents.

import { VN_SURNAMES, VN_CHARS } from './families.js'

/** Lower case without accents, for comparing "Chau" with "Châu". */
export const foldName = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().trim()

const SURNAMES = new Set(VN_SURNAMES.map(foldName))

/**
 * "Nguyễn Minh Anh" -> "Minh Anh"; "Phạm Lê Bảo Châu" -> "Bảo Châu";
 * "Miller Clara Thu Hà" (goes by Clara) -> "Clara"; "Emma Clarke" -> "Emma".
 */
export function guessFirstName(fullName, nickname) {
  const words = String(fullName || '').replace(/\(.*?\)/g, ' ').trim().split(/\s+/).filter(Boolean)
  if (words.length <= 1) return words[0] || ''
  const nick = foldName(nickname)
  const last = words[words.length - 1]
  // Vietnamese order, family name first: the first name is the last two words
  // (Minh Anh, Bảo Châu). A two-word name, or two family names before a
  // one-word name the student goes by (Trần Lê Mia), keeps just the last word.
  if (SURNAMES.has(foldName(words[0]))) {
    if (words.length === 2) return last
    if (SURNAMES.has(foldName(words[words.length - 2])) && !VN_CHARS.test(last) && foldName(last) === nick) return last
    return words.slice(-2).join(' ')
  }
  // Family name first with the name they go by further along (Rossi Marco Hoang, Keller June Mai).
  const hit = words.find((w) => foldName(w) === nick)
  if (hit) return hit
  // A non-Vietnamese family name before Vietnamese first names (Rossi Thảo Vy).
  if (!VN_CHARS.test(words[0]) && VN_CHARS.test(words[1])) return words.slice(1, 3).join(' ')
  return words[0]
}

/**
 * True when the nickname adds nothing to the names printed beside it: it is
 * already one of their words, accents and case aside ("Anaya" in "Anaya
 * Bisht", "Helios" in "Lamberti Helios Serge"). Reports then leave it out.
 */
export function nicknameInName(nickname, ...names) {
  const words = (s) => ` ${foldName(s).replace(/[^a-z0-9]+/g, ' ').trim()} `
  const nick = words(nickname).trim()
  return !!nick && names.some((n) => words(n).includes(` ${nick} `))
}

/** { name, guessed } — the stored legal first name, or the guess from the full name. */
export function legalFirstName(student) {
  const stored = String(student?.first_name || '').trim()
  if (stored) return { name: stored, guessed: false }
  return { name: guessFirstName(student?.full_name, student?.nickname), guessed: true }
}

// ---------------------------------------------------------------------------
// Tidying a name typed on a form ("MINJUN BAEK", "oren  tamir"). Only the capital
// letters and the spaces change: the words, their order and their accents stay as
// typed, and a word somebody wrote in mixed case (McDonald, DeShawn, d'Arcy) is left
// alone. Office screens show it as a suggestion next to what was typed.

// Small words inside a family name, written small: Jan van der Berg, Maria dos Santos.
const PARTICLES = new Set(['van', 'der', 'den', 'von', 'zu', 'zum', 'ter', 'de', 'del', 'della', 'di', 'da', 'dos', 'das', 'do', 'du', 'des', 'bin', 'binti', 'ibn', 'af', 'av'])
const AFTER_DE = new Set(['la', 'las', 'los', 'le', 'den', 'der', 'het'])
// The ones that are also a word in a Vietnamese, Korean or Chinese first name.
const ALSO_A_NAME = new Set(['van', 'do', 'da', 'di', 'du', 'den', 'de', 'bin'])
// Family names from countries where those same words are part of a first name (Trần Minh Van, Kim Da Eun).
const EAST_ASIAN = new Set(['kim', 'lee', 'park', 'choi', 'jung', 'jeong', 'kang', 'cho', 'yoon', 'jang', 'lim', 'han', 'oh', 'seo', 'shin', 'kwon', 'hwang', 'ahn', 'song', 'yoo', 'hong',
  'bae', 'baek', 'ban', 'bang', 'byun', 'cha', 'chae', 'cheon', 'choe', 'chung', 'eom', 'gil', 'go', 'gong', 'goo', 'gu', 'gwon', 'ha', 'ham', 'heo', 'huh', 'hur', 'hyun', 'im', 'jeon', 'ji', 'jin', 'jo', 'joo', 'ju',
  'ko', 'koo', 'ku', 'kwak', 'ma', 'maeng', 'min', 'moon', 'na', 'nam', 'no', 'noh', 'pak', 'pyo', 'roh', 'ryu', 'seok', 'seol', 'seong', 'shim', 'sim', 'son', 'sung', 'suh', 'um', 'woo', 'yeo', 'yeom', 'yi', 'yim', 'yoo', 'you', 'yu', 'yun',
  'wang', 'li', 'zhang', 'liu', 'chen', 'yang', 'zhao', 'huang', 'zhou', 'wu', 'xu', 'sun', 'lin', 'chan', 'wong', 'ng', 'tan'])
// First names that follow "Vân" (Rossi Vân Anh): there, "van" is not the Dutch word.
const AFTER_VAN = new Set(['an', 'anh', 'chi', 'dung', 'giang', 'ha', 'hai', 'hanh', 'hien', 'hoa', 'hung', 'huong', 'khanh', 'khoa', 'kiet', 'lam', 'lan', 'linh', 'long', 'mai', 'minh', 'my', 'nam', 'nga', 'ngan', 'nghia', 'ngoc', 'nhi', 'nhu',
  'phong', 'phuong', 'quan', 'quang', 'quynh', 'son', 'tam', 'thanh', 'thao', 'thu', 'thuy', 'tien', 'toan', 'trang', 'trinh', 'trung', 'tu', 'tuan', 'tung', 'tuyen', 'uyen', 'vy', 'yen'])
const ROMAN = new Set(['ii', 'iii', 'iv'])
const APOSTROPHE = /['’‘`´]/
const upper = (s) => s.toLocaleUpperCase('en')
const lower = (s) => s.toLocaleLowerCase('en')
const cap = (s) => (s ? upper(s[0]) + lower(s.slice(1)) : s)
const isUpper = (w) => w === upper(w) && w !== lower(w)
const isLower = (w) => w === lower(w) && w !== upper(w)

/** One part of a word, with no hyphen in it: "O'BRIEN" -> "O'Brien", "ma'ayan" -> "Ma'ayan", "mcdonald" -> "McDonald". */
function capPart(part, first) {
  const at = part.search(APOSTROPHE)
  if (at > 0 && at < part.length - 1) {
    const head = part.slice(0, at)
    const mark = part[at]
    const rest = part.slice(at + 1)
    // "jane d'arcy" keeps its small d; "D'ARCY" its capital. Only one letter before the mark starts a new capital.
    if (head === 'd' && !first) return `d${mark}${capPart(rest, false)}`
    return head.length === 1 ? `${upper(head)}${mark}${capPart(rest, true)}` : `${cap(head)}${mark}${lower(rest)}`
  }
  const mc = part.match(/^(mc)(\p{L}{3,})$/iu)
  if (mc) return `Mc${cap(mc[2])}`
  const mac = part.match(/^(mac)(donald|gregor|leod|arthur|millan|kenna|intyre|pherson|farlane)$/i)
  if (mac) return `Mac${cap(mac[2])}`
  return cap(part)
}
const capWord = (w, first) => w.split('-').map((p, i) => capPart(p, first && i === 0)).join('-')

/**
 * "MINJUN BAEK" -> "Minjun Baek"; "jan van der berg" -> "Jan van der Berg"; "NGUYỄN THỊ BẢO NGỌC"
 * -> "Nguyễn Thị Bảo Ngọc"; "DeShawn McDonald" stays as it is.
 */
export function tidyName(raw) {
  const text = String(raw ?? '').normalize('NFC').replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/\s+/g, ' ')
    .replace(/\s*-\s*/g, '-').replace(/\s+([,)])/g, '$1').replace(/^[\s,.;-]+|[\s,;-]+$/g, '')
  if (!text) return ''
  const words = text.split(' ')
  const core = (w) => w.replace(/[^\p{L}'’‘`´-]/gu, '')
  const mixedAround = words.some((w) => { const c = core(w); return c.length > 1 && !isUpper(c) && !isLower(c) })
  const folded = words.map((w) => foldName(core(w)))
  // These words are small only in a western name: not in Trần Minh Van or Kim Da Eun. A Korean or Chinese
  // family name stands first or last.
  const eastern = folded.some((f, i) => (SURNAMES.has(f) && !PARTICLES.has(f)) || ((i === 0 || i === folded.length - 1) && EAST_ASIAN.has(f)))
  const small = (i) => {
    const f = folded[i]
    if (AFTER_DE.has(f) && /^(de|van|von)$/.test(folded[i - 1])) return true
    if (!PARTICLES.has(f)) return false
    if (!ALSO_A_NAME.has(f)) return true
    // "van der", "de la": two small words together are never a first name.
    if (AFTER_DE.has(folded[i + 1]) && /^(de|van|von)$/.test(f)) return true
    return !eastern && !(f === 'van' && AFTER_VAN.has(folded[i + 1]))
  }
  return words.map((word, i) => {
    const c = core(word)
    if (!c) return word
    const [pre, post] = [word.slice(0, word.indexOf(c[0])), word.slice(word.lastIndexOf(c[c.length - 1]) + 1)]
    const body = word.slice(pre.length, word.length - post.length)
    const put = (s) => `${pre}${s}${post}`
    const f = foldName(c)
    const first = i === 0
    const last = i === words.length - 1
    if (body.includes('.')) return isLower(c) ? put(upper(body[0]) + body.slice(1).replace(/\.(\p{L})/gu, (m) => upper(m))) : word // initials: j.k. -> J.K.
    if (c.length === 1) return !first && !last && isLower(c) && /[ye]/.test(c) ? word : put(upper(body)) // García y López
    if (!isUpper(c) && !isLower(c)) {
      if (/^\p{Ll}\p{Lu}{2,}$/u.test(c)) return put(capWord(body, first)) // hANNAH: the caps lock was on
      return /^Mc\p{Ll}{3,}$/u.test(c) ? put(capWord(body, first)) : word
    }
    if (last && !first && ROMAN.has(f)) return put(upper(body))
    // TJ, JP: initials with no vowel, and two capitals beside a name written normally.
    if (isUpper(c) && c.length === 2 && !SURNAMES.has(f) && !EAST_ASIAN.has(f) && !PARTICLES.has(f) && !AFTER_DE.has(f) && (mixedAround || !/[aeiouy]/i.test(f))) return word
    if (!first && !last) {
      // Typed small beside words written normally: somebody meant it (Anna van der Berg, Minh van Tran).
      if (isLower(c) && mixedAround && (PARTICLES.has(f) || AFTER_DE.has(f))) return word
      if (f === lower(c) && small(i)) return put(lower(body))
    }
    return put(capWord(body, first))
  }).join(' ')
}

const wordsOf = (s) => foldName(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean)

/**
 * The full name a record should have, from the record's name and the one on the family's form:
 * "Ollie" and "Ollie Stone" -> "Ollie Stone" (the family name is added); "Tran Bao" and
 * "TRẦN BẢO" -> "Trần Bảo" (the accents are kept). Two different names: the record's, tidied.
 */
export function bestFullName(recorded, typed) {
  const mine = tidyName(recorded)
  const theirs = tidyName(typed)
  if (!mine || !theirs) return mine || theirs
  const [a, b] = [wordsOf(mine), wordsOf(theirs)]
  if (!a.length || !a.every((w) => b.includes(w))) return mine
  // Each word as the record writes it, unless only the form has its accents.
  const known = new Map(mine.split(' ').map((w) => [foldName(w), w]))
  const pick = (w) => { const k = known.get(foldName(w)); return !k || (VN_CHARS.test(w) && !VN_CHARS.test(k)) ? w : k }
  if (a.length === b.length) {
    const form = new Map(theirs.split(' ').map((w) => [foldName(w), w]))
    return mine.split(' ').map((w) => pick(form.get(foldName(w)) || w)).join(' ')
  }
  return theirs.split(' ').map(pick).join(' ')
}

/** The first name to keep: the one there or the one typed, tidied; worked out from the full name when that is all there is. */
export function bestFirstName(recorded, typed, fullName) {
  const mine = tidyName(recorded) || tidyName(typed)
  const full = tidyName(fullName)
  if (!mine || (full.includes(' ') && foldName(mine) === foldName(full))) return guessFirstName(full)
  return mine
}

const nameInFamily = (k) => tidyName(k.nickname) || tidyName(k.first_name) || guessFirstName(tidyName(k.full_name))

const PARENT = /^(mother|father|mom|mum|mama|mommy|mummy|dad|daddy|papa|parent|me|bo|ba|cha|ma)$/
const MOTHER = /^(mother|mom|mum|mama|mommy|mummy|me|ma)$/
const FATHER = /^(father|dad|daddy|papa|bo|ba|cha)$/
const parentKind = (p) => { const w = wordsOf(p?.relation); return w.some((x) => MOTHER.test(x)) ? 'mother' : w.some((x) => FATHER.test(x)) ? 'father' : '' }
/**
 * One adult written two ways ("Rosa Stone" on one child's form, "Rosa Maria Stone" on the other's): all of
 * one name's words are in the other's, or they share an address or a phone and are the same parent. Two names
 * on the same form, and a mother and a father, are always two people: couples share an address.
 */
function sameAdult(a, b) {
  const [wa, wb] = [wordsOf(a.name), wordsOf(b.name)]
  if (wa.join(' ') === wb.join(' ')) return true
  const [ka, kb] = [parentKind(a), parentKind(b)]
  if ((ka && kb && ka !== kb) || (a.form != null && a.form === b.form)) return false
  if (wa.every((w) => wb.includes(w)) || wb.every((w) => wa.includes(w))) return true
  const mail = (p) => String(p.email || '').trim().toLowerCase()
  const phone = (p) => String(p.phone || '').replace(/\D/g, '').slice(-9)
  const contact = (!!mail(a) && mail(a) === mail(b)) || (phone(a).length === 9 && phone(a) === phone(b))
  return contact && (ka ? ka === kb : wa.some((w) => wb.includes(w)))
}
const isParent = (p) => wordsOf(p?.relation).some((w) => PARENT.test(w))

/**
 * What a family record is called: both parents with their full names, "Rosa Stone & Tom Stone",
 * or the one there is, "Rosa Stone". `parents` is [{ name, relation, email?, phone?, form? }] (`form`
 * tells the forms apart, see sameAdult); an aunt or a friend who
 * filled in the form is left out when a mother or father is given. With no parent's name it is
 * the children's first names, the eldest first: "Ella & Maya's family".
 */
export function familyNameFor(kids, parents = []) {
  const people = (parents || []).filter((p) => tidyName(p?.name))
  const real = people.filter(isParent)
  const adults = []
  for (const p of real.length ? real : people) {
    const i = adults.findIndex((a) => sameAdult(a, p))
    if (i < 0) adults.push(p)
    // The fuller of two spellings stays.
    else if (wordsOf(p.name).length > wordsOf(adults[i].name).length && wordsOf(adults[i].name).every((w) => wordsOf(p.name).includes(w))) adults[i] = { ...adults[i], name: p.name }
  }
  if (adults.length) return adults.slice(0, 2).map((p) => tidyName(p.name)).join(' & ')
  const names = [...(kids || [])].sort((a, b) => String(a.dob || '9999').localeCompare(String(b.dob || '9999'))).map(nameInFamily).filter(Boolean).filter((n, i, all) => all.indexOf(n) === i)
  if (!names.length) return ''
  return names.length === 1 ? `${names[0]}'s family` : `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}'s family`
}

/**
 * A better name for a family record, or the one it has. Only a name made by itself from a child
 * ("MINJUN's family") is replaced; a name somebody typed is only tidied, and only when it is all
 * capitals or all small letters.
 */
export function tidyFamilyName(current, kids, parents = []) {
  const now = String(current || '').trim()
  if (!now) return familyNameFor(kids, parents)
  const made = now.match(/^(.+?)['’]s family$/i)
  if (!made) return isUpper(now) || isLower(now) ? tidyName(now) : now
  const theirs = new Set((kids || []).flatMap((k) => [k.nickname, k.first_name, k.full_name]).flatMap(wordsOf))
  return wordsOf(made[1]).every((w) => theirs.has(w)) ? familyNameFor(kids, parents) : `${tidyName(made[1])}'s family`
}
