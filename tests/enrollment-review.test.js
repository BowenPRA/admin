import { describe, it, expect } from 'vitest'
import { blockerOf, childOf, groupForms, leftToDo, likelyStudent, lookAlikes, spellingFix, parentsOnForms, reviewChild, saveReview, startedForms, startValues, suggestFamilyName, familyKids } from '../src/lib/enrollmentReview.js'

// The Enrollments inbox and the one review per family (lib/enrollmentReview.js). Made-up people only.
const form = (id, name, extra = {}, student = {}) => ({
  id, student_name: name, first_name: name.split(' ')[0], dob: '2018-05-06', parent_email: 'rosa@example.com', parent_phone: '', submitted_at: `2026-12-${10 + Number(id.slice(1))}T03:00:00Z`,
  checked_at: null, student_id: null, made_student: false, data: { student: { full_name: name, first_name: name.split(' ')[0], gender: 'Male', nationality: 'israel', start_date: '2027-01-05', ...student }, health: { allergies: 'na' } }, ...extra,
})
const ctx = { students: [], schoolYear: '2026-2027' }

describe('families in the inbox', () => {
  it('put brothers and sisters together by email, phone, family or lead', () => {
    const forms = [
      form('f1', 'ANN STONE'), form('f2', 'Ben Stone', { dob: '2015-01-01', parent_email: 'Tom@example.com, rosa@example.com' }),
      form('f3', 'Mia Reed', { parent_email: 'reed@example.com', parent_phone: '+84 900 000 001' }), form('f4', 'Leo Reed', { parent_email: '', parent_phone: '0900000001', dob: '2016-02-02' }),
      form('f5', 'Ola Bird', { parent_email: 'admin@palmriveracademy.edu.vn' }), form('f6', 'Una Hill', { parent_email: 'admin@palmriveracademy.edu.vn' }),
    ]
    expect(groupForms(forms).map((g) => g.kids.map((k) => k.form.id))).toEqual([['f6'], ['f5'], ['f4', 'f3'], ['f2', 'f1']])
  })
  it('show the most urgent stage, and one child for a form sent twice', () => {
    const forms = [form('f1', 'Ann Stone', { student_id: 's1', checked_at: 'x' }), form('f2', 'Ben Stone', { dob: '2015-01-01' }), form('f3', 'ben stone', { dob: '2015-01-01' })]
    const [g] = groupForms(forms)
    expect(g.stage).toBe('record')
    expect(g.kids).toHaveLength(2)
    expect(g.kids[0].form.id).toBe('f3')
    expect(g.kids[0].older.map((f) => f.id)).toEqual(['f2'])
    expect(groupForms([form('f1', 'Ann Stone', { student_id: 's1' })])[0].stage).toBe('check')
    expect(groupForms([form('f1', 'Ann Stone', { checked_at: 'x' })])[0].stage).toBe('done')
  })
  it('finds the unchecked forms of children who have started or left', () => {
    const forms = ['s1', 's2', 's3', 's4', null].map((student_id, i) => form(`f${i + 1}`, 'Ann Stone', { student_id }))
    const students = [{ id: 's1', status: 'active', start_date: '2026-11-01' }, { id: 's2', status: 'active', start_date: '2027-01-05' }, { id: 's3', status: 'inactive' }, { id: 's4', status: 'pending', start_date: '2026-11-01' }]
    expect(startedForms(forms, students, '2026-12-23').map((f) => f.id)).toEqual(['f1', 'f3'])
  })
})

describe('the form beside the record', () => {
  it('tidies a new child and works the class out from the birthday', () => {
    const c = reviewChild(form('f1', 'ANN STONE'), null, ctx)
    expect(startValues(c)).toMatchObject({ full_name: 'Ann Stone', first_name: 'Ann', nationality: 'Israeli', gender: 'male', dob: '2018-05-06', level: 'Year 4', start_date: '2027-01-05', end_date: '', allergies: '', parents_email: 'rosa@example.com' })
    expect(leftToDo(c)).toEqual(['record'])
  })
  it('fills blanks and adds the family name, but keeps what is there and says when the form differs', () => {
    const s = { id: 's1', status: 'pending', full_name: 'Ann', dob: '2018-05-06', level: 'Year 4', start_date: '2027-02-01', nationality: '', parents_email: 'other@example.com' }
    const c = reviewChild(form('f1', 'ANN STONE', { student_id: 's1' }), s, ctx)
    expect(c.fields.full_name).toMatchObject({ now: 'Ann', suggest: 'Ann Stone', formSays: '' })
    expect(c.fields.start_date).toMatchObject({ now: '2027-02-01', suggest: '2027-02-01', formSays: '2027-01-05' })
    expect(c.fields.parents_email.suggest).toBe('other@example.com')
    expect(leftToDo(c, { hasPhoto: true })).toEqual(['name', 'nationality', 'details', 'lastDay', 'photo'])
  })
  it('asks nothing more about a child who has left', () => {
    const s = { id: 's1', status: 'inactive', full_name: 'Ann Stone', first_name: 'Ann', dob: '2018-05-06', level: 'Year 3', start_date: '2027-01-05', nationality: 'Israeli', gender: 'male', parents_email: 'rosa@example.com' }
    const c = reviewChild(form('f1', 'ANN STONE', { student_id: 's1' }), s, ctx)
    expect(leftToDo(c, { hasPhoto: true })).toEqual([])
    expect(blockerOf(c, startValues(c), false)).toBe('')
  })
  it('finds the record the database would join a form to, only when one fits', () => {
    const f = form('f1', 'ANN STONE')
    const ann = { id: 's1', full_name: 'Ann', dob: '2018-05-06', status: 'pending' }
    expect(likelyStudent(f, [ann, { id: 's2', full_name: 'Ben Stone', dob: '2018-05-06', status: 'active' }])).toBe(ann)
    expect(likelyStudent(f, [ann, { ...ann, id: 's3' }])).toBe(null)
    expect(likelyStudent(f, [{ ...ann, dob: null, lead_id: 'l1' }], 'l1')?.id).toBe('s1')
    expect(likelyStudent(f, [{ ...ann, dob: null }])).toBe(null)
  })
  it('asks for the last day until it is given or not known', () => {
    const c = reviewChild(form('f1', 'Ann Stone'), null, ctx)
    const v = startValues(c)
    expect(blockerOf(c, v, false)).toBe('lastDay')
    expect(blockerOf(c, v, true)).toBe('')
    expect(blockerOf(c, { ...v, end_date: '2027-01-29' }, false)).toBe('')
    expect(blockerOf(c, { ...v, end_date: '2026-12-29' }, false)).toBe('endBeforeStart')
    expect(blockerOf(c, { ...v, full_name: ' ' }, true)).toBe('name')
  })
  it('names the family after the children it will have', () => {
    const kids = [reviewChild(form('f1', 'ANN STONE'), null, ctx), reviewChild(form('f2', 'ben stone', { dob: '2015-01-01' }), null, ctx)]
    const fam = { id: 'fam', name: 'CLEO\'s family' }
    const cleo = { id: 's9', family_id: 'fam', full_name: 'CLEO STONE', first_name: 'CLEO', dob: '2012-01-01', status: 'pending' }
    expect(suggestFamilyName(null, familyKids(null, kids, startValues))).toBe('Ben & Ann\'s family')
    expect(suggestFamilyName(fam, familyKids(fam, kids, startValues, [cleo]))).toBe('Cleo, Ben & Ann\'s family')
    const forms = [form('f1', 'Ann Stone', { parent_name: 'Una Hill' }), form('f2', 'Ben Stone')]
    forms[1].data.parents = [{ name: 'ROSA STONE', relation: 'Mother' }, { name: 'Tom Stone', relation: 'Father' }]
    expect(suggestFamilyName(fam, familyKids(fam, kids, startValues, [cleo]), parentsOnForms(forms))).toBe('Rosa Stone & Tom Stone')
  })
})

// A database with the same promises as the real one, kept in memory.
// It joins a form as adm_enrollment_place does: same birthday, words split on spaces only, exactly one record.
const sqlFold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().split(/\s+/).filter(Boolean)
const sqlFits = (f, s) => s.dob === f.dob && sqlFold(f.first_name).every((w) => sqlFold(`${s.full_name} ${s.first_name || ''} ${s.nickname || ''}`).includes(w)) && sqlFold(s.full_name).every((w) => sqlFold(`${f.student_name} ${f.first_name}`).includes(w))
function fakeDb({ forms, students = [], families = [], leads = [], join: forced = null, fail = {} }) {
  const t = { enrollments: forms.map((f) => ({ ...f })), students: students.map((s) => ({ ...s })), families: families.map((f) => ({ ...f })), leads: leads.map((l) => ({ ...l })) }
  const calls = []
  const table = (name) => ({
    get: async (id) => { const r = t[name].find((x) => x.id === id); return r ? { ...r } : null },
    patch: async (id, fields) => {
      if (fail[`${name}:${id}`]) throw new Error(fail[`${name}:${id}`])
      calls.push([name, id, fields]); return Object.assign(t[name].find((x) => x.id === id), fields)
    },
  })
  const db = { enrollments: table('enrollments'), students: table('students'), families: table('families'), leads: table('leads') }
  db.students.list = async () => t.students.map((s) => ({ ...s }))
  db.enrollments.makeStudent = async (id) => {
    calls.push(['make', id])
    const f = t.enrollments.find((x) => x.id === id)
    const fits = t.students.filter((s) => sqlFits(f, s))
    const join = forced || (fits.length === 1 ? fits[0].id : null)
    if (join) { const s = t.students.find((x) => x.id === join); s.nationality ||= f.data.student.nationality; Object.assign(f, { student_id: join }); return }
    let fam = t.families.find((x) => x.email === f.parent_email)
    if (!fam) t.families.push(fam = { id: `fam-${id}`, email: f.parent_email, name: `${f.first_name}'s family` })
    t.students.push({ id: `new-${id}`, family_id: fam.id, full_name: f.student_name, first_name: f.first_name, nationality: f.data.student.nationality, dob: f.dob, level: 'Year 4', gender: 'male', status: 'pending', start_date: '2027-01-05', parents_email: f.parent_email, allergies: 'na' })
    Object.assign(f, { student_id: `new-${id}`, made_student: true })
  }
  return { db, t, calls }
}
const ready = (f, student, change = {}) => { const c = reviewChild(f, student, ctx); return { ...c, older: [], values: { ...startValues(c), ...change } } }

describe('saving a reviewed family', () => {
  it('adds each child once, saves only what differs, names the family and marks the forms checked', async () => {
    const forms = [form('f1', 'ANN STONE'), form('f2', 'ben stone', { dob: '2015-01-01' })]
    const { db, t, calls } = fakeDb({ forms })
    const r = await saveReview(db, { children: [ready(forms[0], null, { end_date: '2027-01-29' }), ready(forms[1], null, { level: 'Year 7' })], family: { opened: null, name: 'Ben & Ann\'s family' }, by: 'office@example.com' })
    expect(r).toMatchObject({ saved: ['Ann', 'Ben'], made: 2, problems: [] })
    expect(t.students).toHaveLength(2)
    expect(calls.find((c) => c[0] === 'students' && c[1] === 'new-f1')[2]).toEqual({ full_name: 'Ann Stone', first_name: 'Ann', nationality: 'Israeli', end_date: '2027-01-29', allergies: '' })
    expect(t.families.map((f) => f.name)).toEqual(['Ben & Ann\'s family'])
    expect(t.enrollments.every((f) => f.checked_at)).toBe(true)
  })
  it('does not add a child someone else has added meanwhile', async () => {
    const f = form('f1', 'ANN STONE')
    const { db, calls, t } = fakeDb({ forms: [{ ...f, student_id: 's1', made_student: true }], students: [{ id: 's1', full_name: 'Ann S' }] })
    const r = await saveReview(db, { children: [ready(f, null)], family: null })
    expect(r.problems).toMatchObject([{ step: 'joined', name: 'Ann' }])
    expect(calls).toEqual([])
    expect(t.enrollments[0].checked_at).toBe(null)
  })
  it('writes nothing over a record it did not show, and fills the one it did', async () => {
    const f = form('f1', 'ANN STONE')
    const s = { id: 's1', full_name: 'Ann', status: 'pending', level: 'Year 4', nationality: '' }
    const hidden = fakeDb({ forms: [f], students: [s], join: 's1' })
    expect((await saveReview(hidden.db, { children: [ready(f, null)], family: null })).problems[0].step).toBe('joined')
    expect(hidden.t.students[0].full_name).toBe('Ann')
    // Shown: the database fills the blank with "israel" on joining, and that is not taken for a colleague's change.
    const shown = fakeDb({ forms: [f], students: [{ ...s, dob: '2018-05-06' }], join: 's1' })
    expect((await saveReview(shown.db, { children: [ready(f, { ...s, dob: '2018-05-06' })], family: null })).problems).toEqual([])
    expect(shown.t.students[0]).toMatchObject({ full_name: 'Ann Stone', nationality: 'Israeli' })
  })
  it('leaves a field a colleague changed since the review opened, and says which', async () => {
    const f = form('f1', 'ANN STONE', { student_id: 's1' })
    const opened = { id: 's1', full_name: 'ANN STONE', status: 'pending', level: 'Year 4', address: 'Old street' }
    const { db, t } = fakeDb({ forms: [f], students: [{ ...opened, full_name: 'Anna Stone', address: 'New street' }] })
    const r = await saveReview(db, { children: [ready(f, opened)], family: null })
    expect(r.problems).toMatchObject([{ step: 'changed', fields: ['full_name'] }])
    expect(t.students[0]).toMatchObject({ full_name: 'Anna Stone', address: 'New street', nationality: 'Israeli' })
    expect(t.enrollments[0].checked_at).toBe(null)
  })
  it('keeps the rest when one child fails, and carries on on the next try', async () => {
    const forms = [form('f1', 'ANN STONE', { student_id: 's1' }), form('f2', 'BEN STONE', { student_id: 's2', dob: '2015-01-01' })]
    const kids = [{ id: 's1', full_name: 'ANN STONE', level: 'Year 4', status: 'pending', lead_id: 'l1' }, { id: 's2', full_name: 'BEN STONE', level: 'Year 7', status: 'pending' }]
    const fail = { 'students:s1': 'Failed to fetch' }
    const { db, t } = fakeDb({ forms, students: kids, leads: [{ id: 'l1', stage: 'contacted' }], fail })
    const children = [ready(forms[0], kids[0], { trial_from: '2027-01-05' }), ready(forms[1], kids[1])]
    const r = await saveReview(db, { children, family: null })
    expect(r).toMatchObject({ saved: ['Ben'], problems: [{ name: 'Ann', step: 'record', error: 'Failed to fetch' }] })
    expect(t.enrollments.map((f) => !!f.checked_at)).toEqual([false, true])
    delete fail['students:s1']
    expect((await saveReview(db, { children: [children[0]], family: null })).problems).toEqual([])
    expect(t.students[0]).toMatchObject({ trial_from: '2027-01-05', trial_to: '2027-01-05' })
    expect(t.leads[0].stage).toBe('trial')
  })
  it('never renames a family someone has renamed', async () => {
    const f = form('f1', 'ANN STONE', { student_id: 's1' })
    const s = { id: 's1', full_name: 'Ann Stone', level: 'Year 4', family_id: 'fam', status: 'pending' }
    const { db, t } = fakeDb({ forms: [f], students: [s], families: [{ id: 'fam', name: 'Rosa Stone' }] })
    await saveReview(db, { children: [ready(f, s)], family: { opened: { id: 'fam', name: 'ANN\'s family' }, name: 'Ann\'s family' } })
    expect(t.families[0].name).toBe('Rosa Stone')
  })
})

describe('the same child written another way', () => {
  const kid = { id: 's1', full_name: 'Ya\'ara Stone', first_name: 'Ya\'ara', dob: '2018-05-06', status: 'pending', level: 'Year 4' }
  const f = form('f1', 'Ya’ara Stone')
  const open = (forms, students, leads = []) => groupForms(forms, students)[0].kids.map((k) => childOf(k, { students, leads, schoolYear: '2026-2027' }))
  const go = (c, extra = {}) => ({ ...c, values: startValues(c), ...extra })

  it('promises to join only what the database would join', () => {
    expect(likelyStudent(f, [kid])).toBe(null)
    expect(likelyStudent(form('f1', 'Min-Jun Baek'), [{ ...kid, full_name: 'Min Jun Baek', first_name: 'Min Jun' }])).toBe(null)
    expect(likelyStudent(form('f1', 'ANN STONE'), [{ ...kid, full_name: 'Ann Stone', first_name: 'Ann' }])?.id).toBe('s1')
  })
  it('points out a record that looks like the child', () => {
    expect(lookAlikes(f, [kid]).map((s) => s.id)).toEqual(['s1'])
    expect(lookAlikes(form('f1', 'Min-Jun Baek'), [{ ...kid, full_name: 'Minjun Baek', first_name: '' }])).toHaveLength(1)
    expect(lookAlikes(form('f1', 'Ollie Stone'), [{ ...kid, full_name: 'Ollie Stone-Hill', first_name: 'Ollie' }])).toHaveLength(1)
    // The birthday typed wrong, the same name and parent's address.
    expect(lookAlikes(form('f1', 'Ann Stone', { dob: '2026-05-06' }), [{ ...kid, full_name: 'Ann Stone', parents_email: 'rosa@example.com' }])).toHaveLength(1)
    // Two records fit, so the database would add a third.
    expect(lookAlikes(form('f1', 'Ann Stone'), ['a', 'b'].map((id) => ({ ...kid, id, full_name: 'Ann Stone', first_name: 'Ann' })))).toHaveLength(2)
    // A twin, and a stranger with the same first name.
    expect(lookAlikes(form('f1', 'Ann Stone'), [{ ...kid, full_name: 'Ben Stone', first_name: 'Ben' }, { ...kid, id: 's2', full_name: 'Ann Reed', first_name: 'Ann', dob: '2015-01-01' }])).toEqual([])
  })
  it('stops the review until a person has said, and never adds the child by itself', async () => {
    const [c] = open([f], [kid])
    expect(c.looksLike.map((s) => s.id)).toEqual(['s1'])
    expect(blockerOf(c, startValues(c), true)).toBe('sameChild')
    expect(blockerOf(c, startValues(c), true, 'different')).toBe('')
    const { db, t, calls } = fakeDb({ forms: [f], students: [kid] })
    const r = await saveReview(db, { children: [go(c)], family: null })
    expect(r.problems).toMatchObject([{ step: 'looksLike', other: 'Ya\'ara Stone' }])
    expect(calls).toEqual([])
    expect((await saveReview(db, { children: [go(c, { different: true })], family: null })).problems).toEqual([])
    expect(t.students).toHaveLength(2)
  })
  it('joins once the record has the form\'s spelling', async () => {
    const fix = spellingFix(f, kid, [kid])
    expect(fix).toEqual({ full_name: 'Ya’ara Stone' })
    const now = { ...kid, ...fix }
    const { db, t } = fakeDb({ forms: [f], students: [now] })
    expect(await saveReview(db, { children: [go(open([f], [now])[0])], family: null })).toMatchObject({ made: 0, problems: [] })
    expect(t.students).toHaveLength(1)
    expect(t.enrollments[0]).toMatchObject({ student_id: 's1', checked_at: expect.any(String) })
    // A birthday that differs is for a person to put right.
    expect(spellingFix(form('f1', 'Ann Stone', { dob: '2026-05-06' }), kid, [kid])).toBe(null)
  })
  it('writes nothing and leaves the form when the record it promised no longer fits, or the database did otherwise', async () => {
    const ann = { ...kid, full_name: 'Ann Stone', first_name: 'Ann' }
    const g = form('f1', 'ANN STONE')
    const [c] = open([g], [ann])
    expect(c.student.id).toBe('s1')
    const moved = fakeDb({ forms: [g], students: [{ ...ann, full_name: 'Anna Stone', first_name: 'Anna' }] })
    expect((await saveReview(moved.db, { children: [go(c)], family: null })).problems).toMatchObject([{ step: 'notJoined' }])
    expect(moved.calls).toEqual([])
    const other = fakeDb({ forms: [g], students: [ann] })
    other.db.enrollments.makeStudent = async () => { other.t.students.push({ id: 'dup', full_name: 'ANN STONE' }); Object.assign(other.t.enrollments[0], { student_id: 'dup', made_student: true }) }
    expect((await saveReview(other.db, { children: [go(c)], family: null })).problems).toMatchObject([{ step: 'second' }])
    expect(other.calls).toEqual([])
    expect(other.t.enrollments[0].checked_at).toBe(null)
  })
  it('sees a record a colleague added after the window opened', async () => {
    const [c] = open([form('f1', 'ANN STONE')], [])
    const { db, calls } = fakeDb({ forms: [c.form], students: [{ ...kid, full_name: 'Ann Stone', first_name: 'Ann' }] })
    expect((await saveReview(db, { children: [go(c)], family: null })).problems).toMatchObject([{ step: 'joined' }])
    expect(calls).toEqual([])
  })
})

describe('a form sent again', () => {
  const kid = { id: 's1', full_name: 'ANN STONE', first_name: 'ANN', dob: '2018-05-06', status: 'pending', level: 'Year 4', nationality: 'Israeli', gender: 'male', allergies: 'milk', parent_phone: '0900 000 001', parents_email: 'rosa@example.com', start_date: '2027-01-05', family_id: 'fam' }
  const old = form('f1', 'ANN STONE', { student_id: 's1', made_student: true })
  const again = form('f2', 'Ann Stone', { parent_phone: '+84 900 000 002' }, { start_date: '2027-02-01' })
  again.data.health = { allergies: 'milk and nuts' }
  const open = (forms, students) => childOf(groupForms(forms, students)[0].kids[0], { students, leads: [], schoolYear: '2026-2027' })
  const go = (c) => ({ ...c, values: startValues(c) })

  it('shows the newest answers beside the record the older form made', () => {
    const [g] = groupForms([old, again], [kid])
    expect(g.kids).toHaveLength(1)
    expect(g).toMatchObject({ stage: 'check', kids: [{ form: { id: 'f2' }, studentId: 's1', stage: 'check' }] })
    const c = open([old, again], [kid])
    expect(c.student.id).toBe('s1')
    expect(c.isNew).toBe(false)
    expect([c.fields.allergies.formSays, c.fields.parent_phone.formSays, c.fields.start_date.formSays]).toEqual(['milk and nuts', '+84 900 000 002', '2027-02-01'])
    expect(c.fields.parents_email.formSays).toBe('')
    expect(leftToDo(c)[0]).toBe('sentAgain')
  })
  it('joins the newest form before the name is changed, then checks both', async () => {
    const { db, t, calls } = fakeDb({ forms: [old, again], students: [kid] })
    expect((await saveReview(db, { children: [go(open([old, again], [kid]))], family: null })).problems).toEqual([])
    expect(calls.map((c) => c[0])).toEqual(['make', 'students', 'enrollments', 'enrollments'])
    expect(t.students).toHaveLength(1)
    expect(t.enrollments.map((f) => [f.student_id, !!f.checked_at])).toEqual([['s1', true], ['s1', true]])
  })
  it('never marks a form checked that could not be joined', async () => {
    const apart = { ...again, student_name: 'Ann-Lee Stone' }
    const c = open([old, apart], [{ ...kid, full_name: 'Ann Lee Stone' }])
    expect(c.looksLike.map((s) => s.id)).toEqual(['s1'])
    expect(blockerOf(c, startValues(c), true)).toBe('sameChild')
    const { db, t, calls } = fakeDb({ forms: [old, apart], students: [{ ...kid, full_name: 'Ann Lee Stone' }] })
    expect((await saveReview(db, { children: [go(c)], family: null })).problems).toMatchObject([{ step: 'notJoined' }])
    expect(calls).toEqual([])
    expect(t.enrollments.map((f) => !!f.checked_at)).toEqual([false, false])
    // Two forms of a new child: the older one, spelled another way, stays to check.
    const two = [form('f1', 'Ann-Lee Stone', { first_name: 'Ann' }), form('f2', 'Ann Lee Stone', { first_name: 'Ann' })]
    const fresh = fakeDb({ forms: two })
    expect((await saveReview(fresh.db, { children: [go(open(two, []))], family: null })).problems).toMatchObject([{ step: 'leftOlder' }])
    expect(fresh.t.students).toHaveLength(1)
    expect(fresh.t.enrollments.map((f) => [f.student_id, !!f.checked_at])).toEqual([[null, false], ['new-f2', true]])
  })
  it('keeps a form somebody put aside out of the way', () => {
    const [g] = groupForms([old, { ...again, checked_at: 'x' }], [kid])
    expect(g.kids[0].form.id).toBe('f1')
    expect(open([old, { ...again, checked_at: 'x' }], [kid]).looksLike).toEqual([])
  })
})

describe('the photo and the family when saving', () => {
  const kid = (id, first, extra) => ({ id, full_name: `${first} Stone`, first_name: first, status: 'pending', level: 'Year 4', dob: '2018-05-06', ...extra })
  it('fetches the form\'s photo itself when none was chosen, and says when it cannot be read', async () => {
    const forms = [form('f1', 'Ann Stone', { student_id: 's1' }), form('f2', 'Ben Stone', { student_id: 's2' }), form('f3', 'Cleo Stone', { student_id: 's3' }), form('f4', 'Dan Stone', { student_id: 's4' }), form('f5', 'Eve Stone', { student_id: 's5' })]
    const kids = [kid('s1', 'Ann'), kid('s2', 'Ben'), kid('s3', 'Cleo', { photo_from: 'removed' }), kid('s4', 'Dan', { photo: 'own' }), kid('s5', 'Eve')]
    const { db, t } = fakeDb({ forms, students: kids })
    const cutPhoto = async (c) => { if (c.form.id === 'f2') throw new Error('not a picture'); return { photo: 'cut', photo_from: 'form:x' } }
    const r = await saveReview(db, { children: forms.map((f, i) => ({ ...ready(f, kids[i]), ...(i === 4 ? { photo: null } : {}) })), family: null, cutPhoto })
    expect(t.students.map((s) => s.photo)).toEqual(['cut', undefined, undefined, 'own', undefined])
    expect(r).toMatchObject({ saved: ['Ann', 'Ben', 'Cleo', 'Dan', 'Eve'], problems: [{ step: 'photo', name: 'Ben' }] })
    expect(t.enrollments.every((f) => f.checked_at)).toBe(true)
  })
  it('says when brothers and sisters ended up in two families, and names the first', async () => {
    const forms = [form('f1', 'Ann Stone', { parent_phone: '0900000001' }), form('f2', 'Ben Stone', { dob: '2015-01-01', parent_email: 'tom@example.com', parent_phone: '0900000001' })]
    expect(groupForms(forms)).toHaveLength(1)
    const { db, t } = fakeDb({ forms })
    const r = await saveReview(db, { children: forms.map((f) => ready(f, null)), family: { opened: null, name: 'Rosa Stone & Tom Stone' } })
    expect(r.saved).toEqual(['Ann', 'Ben'])
    expect(r.problems).toMatchObject([{ step: 'otherFamily', name: 'Ben', other: 'Ann' }])
    expect(t.families.map((f) => f.name)).toEqual(['Rosa Stone & Tom Stone', 'Ben\'s family'])
  })
})
