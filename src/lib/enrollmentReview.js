import { emailsOf, TRIAL_FROM_STAGES, todayIso } from './leads'
import { ageOf, endDateOf, isEnrolled, isPast, isPending, startsLater } from './studentRecords'
import { bestFirstName, bestFullName, foldName, tidyFamilyName, tidyName } from './names'
import { tidyNationality } from './nationality'
import { suggestClass } from './placement'
import { trialOf } from './trial'
import { allergyText } from './allergies.js'

// The Enrollments page as an inbox (pages/Enrollments.jsx), and the review of one family's
// forms (components/enrollments/FamilyReview.jsx): which forms belong to one family, what
// each child still needs, what the record should say, and the one save that does the lot.
// What a form is and how it becomes a student: lib/enrollment.js and the adm_enrollment_*
// functions in supabase/. Nothing here needs a new database file.

const when = (f) => String(f.submitted_at || f.created_at || '')
const newestFirst = (a, b) => when(b).localeCompare(when(a))
const day = (v) => String(v || '').slice(0, 10)
const wordsOf = (s) => foldName(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean)
// PRA's own addresses, typed when the office fills a form in for a family, join nobody.
const familyEmails = (v) => emailsOf(v).filter((e) => e.includes('@') && !/@(palmriveracademy|pra)\.edu\.vn$/.test(e))
// Words as the database reads them (adm_fold): accents and capitals aside, split on spaces only, so
// "Ya’ara" is not "Ya'ara" and "Min-Jun" is not "Min Jun".
const sqlWords = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().split(/[ \t\n\r\f\v]+/).filter(Boolean)
// All the letters of a name and nothing else: "Ya’ara", "Ya'ara" and "Yaara" are the same.
const letters = (s) => wordsOf(s).join('')
const phoneKey = (v) => { const d = String(v || '').replace(/\D/g, '').replace(/^(00)?84(?=\d{9}$)/, '0'); return d.length >= 9 ? d : '' }

/** The name on the form: "Full name", or what the list shows. */
const typedName = (f) => f.data?.student?.full_name || f.student_name || ''

/**
 * Where one child's form stands: 'record' (no student yet), 'check' (nobody has marked it
 * checked) or 'done'. A form marked checked with no student was put aside by a person.
 */
export const stageOfForm = (f) => (f.checked_at ? 'done' : f.student_id ? 'check' : 'record')
export const STAGE_ORDER = ['record', 'check', 'done']

/**
 * The forms, one entry for each family: brothers and sisters share a parent's email or phone,
 * the family record or the lead. Each entry: { key, kids, forms, stage, received, parent }.
 * A kid is { form, older, studentId, stage }: a form sent again for the same child (same first
 * name and birthday) is one child, with the newest form in front, whichever of them has the
 * student (one a person put aside without a student never comes in front). The stage is the
 * most urgent of the kids'; families come newest form first.
 */
export function groupForms(forms, students = []) {
  const byId = new Map(students.map((s) => [s.id, s]))
  const up = new Map(forms.map((f) => [f.id, f.id]))
  const find = (x) => { while (up.get(x) !== x) x = up.get(x); return x }
  const seen = new Map()
  for (const f of forms) {
    const fam = byId.get(f.student_id)?.family_id || f.family_id
    const keys = [...familyEmails(f.parent_email).map((e) => `e:${e}`), phoneKey(f.parent_phone) && `p:${phoneKey(f.parent_phone)}`, fam && `f:${fam}`, f.lead_id && `l:${f.lead_id}`].filter(Boolean)
    for (const k of keys) { if (seen.has(k)) up.set(find(f.id), find(seen.get(k))); else seen.set(k, f.id) }
  }
  const sets = new Map()
  for (const f of [...forms].sort(newestFirst)) { const r = find(f.id); sets.set(r, [...(sets.get(r) || []), f]) }
  return [...sets.values()].map((list) => {
    const kids = []
    for (const f of list) {
      const first = letters(f.first_name || f.student_name)
      const same = kids.find((k) => k.some((o) => (f.student_id && f.student_id === o.student_id) || (f.dob && day(f.dob) === day(o.dob) && first === letters(o.first_name || o.student_name) && !(f.student_id && o.student_id))))
      if (same) same.push(f)
      else kids.push([f])
    }
    kids.forEach((mine, i) => {
      const form = mine.find((f) => f.student_id || !f.checked_at) || mine[0]
      const studentId = mine.find((f) => f.student_id)?.student_id || null
      kids[i] = { form, older: mine.filter((f) => f !== form), studentId, stage: mine.every((f) => f.checked_at) ? 'done' : studentId ? 'check' : 'record' }
    })
    kids.sort((a, b) => day(a.form.dob).localeCompare(day(b.form.dob)))
    const stages = kids.map((k) => k.stage)
    return { key: list[0].id, forms: list, kids, stage: STAGE_ORDER.find((s) => stages.includes(s)), received: when(list[0]), parent: list[0] }
  }).sort((a, b) => b.received.localeCompare(a.received))
}

/** Unchecked forms whose child has already started, or has been and left: there is nothing left to prepare for them. */
export function startedForms(forms, students, today = todayIso()) {
  const byId = new Map((students || []).map((s) => [s.id, s]))
  return (forms || []).filter((f) => {
    const s = !f.checked_at && byId.get(f.student_id)
    return !!s && (isPast(s) || (isEnrolled(s) && !startsLater(s, today)))
  })
}

/**
 * The record already on the list that the database will join a form to, by its own rule
 * (adm_enrollment_place in supabase/updates-2026-11-24-enrollment-lead-stage.sql): the same
 * birthday, every word of the form's first name in the record, every word of the record's name on
 * the form, and only one such record. Through the lead a record without a birthday counts too.
 * Word for word the same rule: a match promised here that the database does not see would add the
 * child a second time. A looser likeness is lookAlikes.
 */
export function likelyStudent(form, students, leadId = form.lead_id) {
  const typed = sqlWords(`${form.student_name || ''} ${form.first_name || ''}`)
  const first = sqlWords(form.first_name ?? form.student_name)
  const fits = (s) => {
    const full = sqlWords(s.full_name)
    const all = sqlWords(`${s.full_name || ''} ${s.first_name || ''} ${s.nickname || ''}`)
    return full.length > 0 && first.every((w) => all.includes(w)) && full.every((w) => typed.includes(w))
  }
  const born = form.dob ? students.filter((s) => day(s.dob) === day(form.dob) && fits(s)) : []
  const now = born.filter((s) => !isPast(s))
  if (now.length === 1) return now[0]
  if (!now.length && born.length === 1) return born[0]
  if (!leadId) return null
  const pending = students.filter((s) => s.lead_id === leadId && isPending(s) && (!s.dob || !form.dob || day(s.dob) === day(form.dob)) && fits(s))
  return pending.length === 1 ? pending[0] : null
}

/**
 * Records that look like the form's child although the database would not join them, so that adding
 * the child would make a second record: the same birthday and first name written another way
 * ("Min-Jun", "Min Jun"), or the same whole name in the same family with another birthday or none.
 * A person says whether it is the same child.
 */
export function lookAlikes(form, students, leadId = form.lead_id) {
  const typedFirst = form.first_name || form.student_name
  const first = wordsOf(typedFirst)
  if (!first.length) return []
  const emails = familyEmails(form.parent_email)
  const phone = phoneKey(form.parent_phone)
  return students.filter((s) => {
    if (form.dob && day(s.dob) === day(form.dob)) {
      const all = wordsOf(`${s.full_name || ''} ${s.first_name || ''} ${s.nickname || ''}`)
      const short = letters(typedFirst)
      return first.every((w) => all.includes(w)) || [s.first_name, s.nickname].some((n) => letters(n) === short) || (short.length > 2 && letters(s.full_name).includes(short))
    }
    const family = (leadId && s.lead_id === leadId) || emailsOf(s.parents_email).some((e) => emails.includes(e)) || (!!phone && phoneKey(s.parent_phone) === phone)
    return family && (letters(s.full_name) === letters(form.student_name) || letters(s.full_name) === letters(typedFirst))
  })
}

/**
 * What to put on a record so that the database joins this form to it: the name spelled as on the form
 * (and the birthday when the record has none), or null when that is not enough.
 */
export function spellingFix(form, record, students, leadId = form.lead_id) {
  const fix = { full_name: String(form.student_name || '').trim(), ...(record.dob || !form.dob ? {} : { dob: day(form.dob) }) }
  return likelyStudent(form, students.map((s) => (s.id === record.id ? { ...s, ...fix } : s)), leadId)?.id === record.id ? fix : null
}

/** The lead the database takes for a form: the one linked, else the first on the list with a parent's address, one not archived before one that is. */
function leadIdOf(form, leads) {
  if (form.lead_id || !leads) return form.lead_id || null
  const emails = emailsOf(form.parent_email).filter((e) => e.includes('@'))
  return leads.filter((l) => emailsOf(l.email).some((e) => emails.includes(e)))
    .sort((a, b) => !!a.archived - !!b.archived || String(a.created_at || '').localeCompare(String(b.created_at || '')))[0]?.id || null
}

const waitsForStudent = (f) => !f.student_id && !f.checked_at

/**
 * One kid of groupForms with everything the list and the review show: reviewChild of the newest form
 * beside the record (the one an earlier form is joined to, or the one the database will join this form
 * to), and `looksLike`: records a person has to look at first, because the form `stuck` would not be
 * joined to them by itself. `fix` is what would make it join (spellingFix).
 */
export function childOf(kid, { students = [], leads = null, schoolYear } = {}) {
  const { form, older, studentId } = kid
  const leadId = leadIdOf(form, leads)
  const record = studentId ? students.find((s) => s.id === studentId) || null : null
  const student = studentId ? record : likelyStudent(form, students, leadId)
  let stuck = null
  let looksLike = []
  if (record) {
    stuck = [form, ...older].filter(waitsForStudent).find((f) => likelyStudent(f, students, leadIdOf(f, leads))?.id !== record.id) || null
    if (stuck) looksLike = [record]
  } else if (!studentId && !student) {
    looksLike = lookAlikes(form, students, leadId)
    if (looksLike.length) stuck = form
  }
  const fix = looksLike.length === 1 ? spellingFix(stuck, looksLike[0], students, leadIdOf(stuck, leads)) : null
  return { ...reviewChild(form, student, { students, schoolYear }), older, recordId: studentId || null, lead: leadOfForm(form, leads), leadIds: Object.fromEntries([form, ...older].map((f) => [f.id, leadIdOf(f, leads)])), looksLike, stuck, fix }
}

/** The lead of a form's family: the one linked, or the one with a parent's address (null when the Leads list could not be read). */
export function leadOfForm(form, leads) {
  const emails = familyEmails(form.parent_email)
  return (leads || []).find((l) => l.id === form.lead_id) || (leads || []).find((l) => emailsOf(l.email).some((e) => emails.includes(e))) || null
}

/** The family record a form's child is in or will join: the student's, else one with a parent's address. */
export function familyOfForm(form, student, students, families) {
  const byId = (id) => (id && families.find((f) => f.id === id)) || null
  const own = byId(student?.family_id) || byId(form.family_id)
  const emails = familyEmails(form.parent_email)
  if (own || !emails.length) return own
  const has = (v) => emailsOf(v).some((e) => emails.includes(e))
  return families.find((f) => has(f.email) || (Array.isArray(f.contacts) && f.contacts.some((c) => has(c?.email)))) || byId(students.find((s) => s.family_id && has(s.parents_email))?.family_id)
}

// "None", "no", "n/a", "không": an answer that means nothing to note.
export const allergiesOf = (form) => allergyText(form.data?.health?.allergies)

const same = (a, b) => String(a ?? '').trim() === String(b ?? '').trim()
/** The fields of the review, in the order they are shown. `always` ones are shown even when there is nothing to decide. */
export const REVIEW_FIELDS = ['full_name', 'first_name', 'dob', 'gender', 'nationality', 'level', 'parents_email', 'parent_phone', 'address', 'allergies', 'start_date', 'end_date']

/**
 * One child's form beside their record. For each field: `wrote` (the family's words), `now`
 * (the record, blank when there is none), `suggest` (what the record should say) and `formSays`
 * (the form's answer when it differs from what the record keeps: shown, never put in by itself).
 * `asks` is true for a child who has not started: their last day is asked for.
 */
export function reviewChild(form, student, { students = [], schoolYear } = {}) {
  const d = form.data?.student || {}
  const s = student || {}
  const isNew = !student
  const waiting = isNew || isPending(student)
  const typed = typedName(form)
  const typedFirst = d.first_name || form.first_name || ''
  const full = bestFullName(s.full_name, typed)
  const dob = day(form.dob || d.dob)
  // The family's own words again when they say something else than the record: shown, never put in by themselves.
  const other = (typedText, now) => (typedText && [...new Set(wordsOf(typedText))].sort().join(' ') !== [...new Set(wordsOf(now))].sort().join(' ') ? typedText : '')
  const emails = familyEmails(form.parent_email)
  const phone = phoneKey(form.parent_phone)
  const gender = /^(male|female)$/i.test(d.gender || '') ? d.gender.toLowerCase() : ''
  const start = /^\d{4}-\d{2}-\d{2}/.test(d.start_date || '') ? day(d.start_date) : ''
  const age = suggestClass({ id: s.id, dob: day(s.dob) || dob }, students, schoolYear)
  const field = (key, wrote, now, suggest, compare) => {
    const has = !isNew && !same(now, '')
    return [key, { key, wrote: wrote || '', now: isNew ? '' : String(now ?? ''), suggest: String(suggest ?? ''), formSays: has && compare && !same(compare, now) && !same(compare, suggest) ? compare : '' }]
  }
  const fields = Object.fromEntries([
    field('full_name', typed, s.full_name, full, wordsOf(typed).every((w) => wordsOf(full).includes(w)) ? '' : tidyName(typed)),
    field('first_name', typedFirst, s.first_name, bestFirstName(s.first_name, typedFirst, full)),
    field('dob', dob, day(s.dob), day(s.dob) || dob, dob),
    field('gender', d.gender, s.gender, s.gender || gender, gender),
    field('nationality', d.nationality, s.nationality, tidyNationality(s.nationality || d.nationality), tidyNationality(d.nationality)),
    // A child in class stays in their class; the birthday's class is a hint for one who has not started.
    field('level', '', s.level, s.level || age?.level || '', waiting && age && age.level !== s.level && age.yearGroup !== s.level ? age.level : ''),
    field('parents_email', form.parent_email, s.parents_email, s.parents_email || emails.join(', ') || form.parent_email || '', emails.every((e) => emailsOf(s.parents_email).includes(e)) ? '' : emails.join(', ')),
    field('parent_phone', form.parent_phone, s.parent_phone, s.parent_phone || form.parent_phone || '', !phone || String(s.parent_phone || '').split(/[|,;/\n]+/).some((x) => phoneKey(x) === phone) ? '' : form.parent_phone),
    field('address', d.address, s.address, s.address || d.address || '', other(d.address, s.address)),
    field('allergies', form.data?.health?.allergies, s.allergies, s.allergies || allergiesOf(form), other(allergiesOf(form), s.allergies)),
    field('start_date', start || d.start_date, day(s.start_date), day(s.start_date) || start, start),
    field('end_date', '', endDateOf(s), endDateOf(s)),
  ])
  const tr = trialOf(s)
  return { form, student: student || null, isNew, asks: waiting, fields, trial: { from: tr?.from || '', to: tr?.to || '' }, age: ageOf(day(s.dob) || dob) }
}

/** Whether a field has something for a person to look at: a change to the record, or an answer that differs from it. */
export const toLookAt = (f) => !same(f.suggest, f.now) || !!f.formSays

/**
 * What is left to do for a child, as the words the list shows: ['record'] when there is no
 * student yet, 'sentAgain' first when a newer form is still to be joined to the record, then the parts to look at ('name', 'nationality', 'details', 'lastDay',
 * 'photo'), empty when only reading the form is left. `hasPhoto`: the form came with one.
 */
export function leftToDo(child, { hasPhoto = false } = {}) {
  if (!child.form.student_id && !child.recordId) return ['record']
  const f = child.fields
  const look = (...keys) => keys.some((k) => toLookAt(f[k]))
  return [
    !child.form.student_id && 'sentAgain', look('full_name', 'first_name') && 'name', look('nationality') && 'nationality',
    look('dob', 'gender', 'level', 'parents_email', 'parent_phone', 'address', 'allergies', 'start_date') && 'details',
    child.asks && !f.end_date.now && 'lastDay', child.asks && hasPhoto && !child.student.photo && child.student.photo_from !== 'removed' && 'photo',
  ].filter(Boolean)
}

/** The values the review starts with: every suggestion taken. */
export const startValues = (child) => ({ ...Object.fromEntries(REVIEW_FIELDS.map((k) => [k, child.fields[k].suggest])), trial_from: child.trial.from, trial_to: child.trial.to })

/** What stops a save, as a word for the page: a record that may be the same child (until a person says 'different'; 'later' leaves this child out of the save), a name, a class, dates the wrong way round, the last day not answered. */
export function blockerOf(child, values, lastDayUnknown, decision = '') {
  if (decision === 'later') return ''
  if (child.looksLike?.length && !(decision === 'different' && !child.recordId)) return 'sameChild'
  if (!values.full_name.trim()) return 'name'
  if (!values.level) return 'class'
  if (values.start_date && values.end_date && values.end_date < values.start_date) return 'endBeforeStart'
  if (values.trial_from && values.trial_to && values.trial_to < values.trial_from) return 'trialBackwards'
  if (child.asks && !values.end_date && !lastDayUnknown) return 'lastDay'
  return ''
}

/** The family's children as the review leaves them, for the family's name: those in the forms and any already in the family. */
export function familyKids(family, children, valuesOf, students = []) {
  const mine = children.map((c) => ({ ...(c.student || {}), ...valuesOf(c), nickname: c.student?.nickname || '' }))
  const ids = new Set(children.map((c) => c.student?.id).filter(Boolean))
  const others = family ? students.filter((s) => s.family_id === family.id && !ids.has(s.id)) : []
  const here = others.filter((s) => !isPast(s))
  return [...mine, ...(here.length || mine.length ? here : others)]
}
/** The adults on the family's forms, for the family's name: the fullest form's first, then anyone only another form names. */
export function parentsOnForms(forms, family) {
  const lists = (forms || []).map((f) => (Array.isArray(f.data?.parents) && f.data.parents.length ? f.data.parents : f.parent_name ? [{ name: f.parent_name, relation: '' }] : []).map((p) => ({ ...p, form: f.id })))
  const all = [...lists].sort((a, b) => b.length - a.length).flat()
  return all.length ? all : (Array.isArray(family?.contacts) ? family.contacts : [])
}
export const suggestFamilyName = (family, kids, parents = []) => tidyFamilyName(family?.name, kids, parents)

// ---------------------------------------------------------------------------
// Saving

/**
 * Problems the review explains in words: { name, step, error?, fields?, other? }. `step`:
 * nothing written: 'add' (failed), 'joined' (someone joined the form to a record not shown),
 *   'notJoined' (the record shown no longer fits the form), 'looksLike' (a record that may be the
 *   same child), 'second' (the database added a child instead of joining);
 * form left "To check": 'record', 'changed', 'lead', 'checked', 'leftOlder' (an earlier form that could not be joined);
 * saved all the same: 'photo', 'family', 'otherFamily' (isNote).
 */
const problem = (child, step, extra = {}) => ({ name: child ? child.values.first_name || child.values.full_name : '', formId: child?.form.id || '', step, ...extra })
/** A problem that leaves nothing to press again: everything was saved, and a person should know. */
export const isNote = (p) => ['photo', 'family', 'otherFamily'].includes(p.step)

/**
 * Joins one form to its student through the database, only when it will do what the review showed:
 * join the record `promised`, or add the child when that is null. The form and the students are read
 * again first, and the result is checked. Returns { sid, made } or { wrong: step, other }.
 */
async function joinForm(db, form, promised, { leadId = null, different = false } = {}) {
  const now = await db.enrollments.get(form.id)
  if (!now) throw new Error('This form no longer exists.')
  if (now.student_id) return now.student_id === promised ? { sid: promised, made: false } : { wrong: 'joined' }
  const students = await db.students.list()
  const nameOf = (id) => students.find((s) => s.id === id)?.full_name || ''
  const expected = likelyStudent(now, students, now.lead_id || leadId)
  if (promised ? expected?.id !== promised : expected) return { wrong: promised ? 'notJoined' : 'joined', other: nameOf(promised || expected.id) }
  if (!promised && !different) {
    const alike = lookAlikes(now, students, now.lead_id || leadId)
    if (alike.length) return { wrong: 'looksLike', other: alike.map((s) => s.full_name).join(', ') }
  }
  await db.enrollments.makeStudent(form.id)
  const after = await db.enrollments.get(form.id)
  if (!after?.student_id) throw new Error('The database did not add the student.')
  if (promised) return after.student_id === promised ? { sid: promised, made: false } : { wrong: after.made_student ? 'second' : 'joined', other: nameOf(promised) }
  return after.made_student ? { sid: after.student_id, made: true } : { wrong: 'joined' }
}

/**
 * Saves a reviewed family, child by child, and says what did not work. For each child: joins the
 * forms that have no student yet (adding the pending student when there is none), before any name is
 * changed, because the database finds the record by its name; saves the fields that differ from the
 * record as it is now; moves the lead to Trial when trial days were booked; and marks checked the
 * forms that have a student, never one that was not joined. Then the family's name. A step that fails
 * stops that child only; its form stays "To check", and pressing the button again carries on from there.
 *
 * `children`: childOf's result with { values, photo?, different? }: `photo` is { photo, photo_from },
 * null for none, or left out when nobody chose: then `cutPhoto(child)` fetches the form's own.
 * `different`: a person said the records in looksLike are other children. `family`: { opened, name }.
 * `by`: the signed-in person's email. Returns { saved: [names], made, problems }.
 */
export async function saveReview(db, { children, family, by, cutPhoto = null }) {
  const problems = []
  const saved = []
  const homes = [] // the family record each child is in: [{ child, id }]
  let made = 0
  for (const child of children) {
    const { form, values, student } = child
    const older = child.older || []
    const waits = [form, ...older].filter(waitsForStudent)
    const joined = new Set([form, ...older].filter((f) => f.student_id).map((f) => f.id))
    let step = 'add'
    try {
      let sid = child.recordId || form.student_id || null
      let madeHere = false
      // The record as it was before the database joined a form to it and filled its blanks.
      const before = student && waits.length ? await db.students.get(student.id) : null
      let stop = null
      const left = []
      for (const f of waits) {
        const had = sid
        const r = await joinForm(db, f, sid || student?.id || null, { leadId: child.leadIds?.[f.id], different: child.different })
        if (r.wrong) {
          // An earlier form of a child just added is left as it is; anything else stops the child before a word is written.
          if (madeHere || (had && f !== form && !child.recordId)) { left.push(problem(child, 'leftOlder', { other: r.other })); continue }
          stop = problem(child, r.wrong, { other: r.other || '' }); break
        }
        joined.add(f.id)
        sid = r.sid
        if (r.made) { madeHere = true; made++ }
      }
      if (stop) { problems.push(stop); continue }
      problems.push(...left)

      step = 'record'
      let photo = child.photo || null
      if (child.photo === undefined && cutPhoto && !student?.photo && student?.photo_from !== 'removed') {
        // A photo that cannot be read must not hold up the rest.
        try { photo = await cutPhoto(child) } catch (e) { problems.push(problem(child, 'photo', { error: e?.message || String(e) })) }
      }
      const row = await db.students.get(sid)
      if (!row) throw new Error('This student no longer exists.')
      const photoByItself = String(row.photo_from || '').startsWith('auto:')
      // Nobody chose this photo, so one put on or taken off meanwhile stays as it is.
      if (child.photo === undefined && ((row.photo && !photoByItself) || row.photo_from === 'removed')) photo = null
      const want = { ...Object.fromEntries(REVIEW_FIELDS.map((k) => [k, String(values[k] ?? '').trim()])), trial_from: values.trial_from || '', trial_to: values.trial_from ? values.trial_to || values.trial_from : '', ...(photo || {}) }
      const changes = {}
      const conflicts = []
      const read = (from, k) => (/_date$|^dob$|^trial_(from|to)$/.test(k) ? day(from?.[k]) : from?.[k])
      for (const [k, v] of Object.entries(want)) {
        const now = read(row, k)
        if (same(v, now)) continue
        if (!madeHere) {
          const opened = read(student, k)
          const cur = before ? read(before, k) : now
          // Left as the review found it: not a change made here, whatever a colleague has put there since.
          if (same(v, opened) && same(now, cur)) continue
          // Changed by someone else since the review opened. The photo the form fill puts in by itself is not that.
          if (!same(cur, opened) && !(k.startsWith('photo') && photoByItself)) { conflicts.push(k); continue }
        }
        changes[k] = v
      }
      if (Object.keys(changes).length) await db.students.patch(sid, changes)
      if (row.family_id) homes.push({ child, id: row.family_id })
      if (conflicts.length) { problems.push(problem(child, 'changed', { fields: conflicts })); continue }
      // Also on a second try after this step failed, when the trial days themselves are saved already.
      if ((changes.trial_from || (want.trial_from && want.trial_to >= todayIso())) && row.lead_id) {
        step = 'lead'
        const lead = await db.leads.get(row.lead_id)
        if (lead && TRIAL_FROM_STAGES.includes(lead.stage)) await db.leads.patch(lead.id, { stage: 'trial', archived: false, updated_by: by || null })
      }
      step = 'checked'
      const at = new Date().toISOString()
      for (const f of [form, ...older]) if (joined.has(f.id) && !f.checked_at) await db.enrollments.patch(f.id, { checked_at: at })
      saved.push(values.first_name || values.full_name)
    } catch (e) { problems.push(problem(child, step, { error: e?.message || String(e) })) }
  }
  // The database finds a family by a parent's email, so children put together here by a phone number can
  // be in two family records. The first child's family gets the name, and the others are said.
  for (const h of homes) if (h.id !== homes[0].id) problems.push(problem(h.child, 'otherFamily', { other: homes[0].child.values.first_name || homes[0].child.values.full_name }))
  const familyId = homes[0]?.id || (children.length ? family?.opened?.id : null) || null
  const name = String(family?.name || '').trim()
  if (familyId && name) {
    try {
      const row = await db.families.get(familyId)
      const seen = family.opened?.id === familyId
      // The name the review showed, or (a family it did not show) one the form made by itself; never a name someone typed since.
      const mine = seen ? same(row?.name, family.opened.name) : /['’]s family$/i.test(row?.name || '')
      if (row && mine && !same(row.name, name)) await db.families.patch(familyId, { name })
    } catch (e) { problems.push(problem(null, 'family', { error: e?.message || String(e) })) }
  }
  return { saved, made, problems }
}
