import { describe, it, expect } from 'vitest'
import { byUrgency, canDeleteTodo, dueGroup, dueText, isLate, summarizeTodos } from '../src/lib/todos.js'
import { mergeFiles } from '../src/lib/todoFiles.js'
import { blankIncident, byNewest, classesOf, incidentProblem, staffPeople, whoLine } from '../src/lib/incidents.js'
import { db } from '../src/lib/db.js'

const TODAY = '2026-12-30' // a Wednesday, so the next days cross the year
const todo = (due_date, more = {}) => ({ status: 'open', due_date, ...more })

describe('when a task is due', () => {
  it('goes under the right heading, across the end of the year', () => {
    expect(['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-06', '2027-01-07', null].map((d) => dueGroup(todo(d), TODAY)))
      .toEqual(['late', 'today', 'week', 'week', 'later', 'none'])
  })
  it('reads the way people say it', () => {
    expect(['2026-12-29', '2026-12-27', '2026-12-30', '2026-12-31'].map((d) => dueText(todo(d), TODAY))).toEqual(['1 day late', '3 days late', 'Today', 'Tomorrow'])
    expect(dueText(todo('2026-12-27'), TODAY, 'vi')).toBe('Trễ 3 ngày')
    expect(dueText(todo('2027-01-04'), TODAY)).toMatch(/^Mon 4 Jan/)
  })
  it('is never late once done', () => {
    expect(isLate(todo('2026-12-01'), TODAY)).toBe(true)
    expect(isLate(todo('2026-12-01', { status: 'done' }), TODAY)).toBe(false)
    expect(dueText(todo('2020-12-01', { status: 'done' }), TODAY)).toBe('1 Dec 2020')
  })
  it('sorts by date, then priority, then newest; no date last; done after all', () => {
    const list = [
      { id: 'done', status: 'done', done_at: '2026-12-01' }, { id: 'nodate', status: 'open', priority: 'high' },
      { id: 'low', status: 'open', due_date: '2026-12-30', priority: 'low' }, { id: 'high', status: 'open', due_date: '2026-12-30', priority: 'high' },
      { id: 'early', status: 'open', due_date: '2026-12-29', priority: 'low' },
    ]
    expect(list.sort(byUrgency).map((x) => x.id)).toEqual(['early', 'high', 'low', 'nodate', 'done'])
  })
  it('counts what is mine, late, to check and Claude\'s', () => {
    const me = 'someone@pra.edu.vn'
    expect(summarizeTodos([todo('2026-12-01', { assignee: me }), todo(null, { assignee: 'claude', status: 'check' }), todo('2026-12-01', { status: 'done', assignee: me })], me, TODAY))
      .toEqual({ open: 2, done: 1, mine: 1, late: 1, claude: 1, check: 1 })
  })
})

describe('who may delete a task (the database has the same rule)', () => {
  const me = (email, access = 'admin') => ({ email, access })
  it('is the head, the super admin, whoever added it and whoever asked for it', () => {
    const x = { id: '1', created_by: 'triage@pra.edu.vn', giver: 'Test Person' }
    expect(canDeleteTodo(x, me('anyone@pra.edu.vn', 'head'))).toBe(true)
    expect(canDeleteTodo(x, me('test.p@pra.edu.vn'))).toBe(true)
    expect(canDeleteTodo(x, me('person@pra.edu.vn'))).toBe(false)
    expect(canDeleteTodo({ ...x, created_by: 'person@pra.edu.vn' }, me('person@pra.edu.vn'))).toBe(true)
    expect(canDeleteTodo({ ...x, giver: '' }, me('person@pra.edu.vn'))).toBe(false)
  })
})

describe('files on a task or an incident', () => {
  const f = (path) => ({ path, name: path })
  it('keep the one a colleague added while the form was open', () => {
    const before = [f('a')]
    expect(mergeFiles([f('a'), f('theirs')], before, [f('a'), f('mine')]).map((x) => x.path)).toEqual(['a', 'theirs', 'mine'])
  })
  it('lose only the one taken off here', () => {
    expect(mergeFiles([f('a'), f('b'), f('theirs')], [f('a'), f('b')], [f('b')]).map((x) => x.path)).toEqual(['b', 'theirs'])
    expect(mergeFiles([f('b')], [f('a'), f('b')], [f('a'), f('b')]).map((x) => x.path)).toEqual(['b'])
  })
  it('work for files kept in the row (offline) and for a row with none', () => {
    const d = (data) => ({ data, name: 'x' })
    expect(mergeFiles(undefined, undefined, [d('1')])).toEqual([d('1')])
    expect(mergeFiles([d('1')], [d('1')], [])).toEqual([])
  })
})

describe('incidents', () => {
  it('need a date, someone it is about, and what happened', () => {
    const x = { ...blankIncident('student', TODAY), description: 'Fell in the yard' }
    expect(incidentProblem(x)).toBe('incNeedsStudent')
    expect(incidentProblem({ ...x, student_ids: ['s'] })).toBe('')
    expect(incidentProblem({ ...x, student_ids: ['s'], happened_on: '' })).toBe('incNeedsDate')
    expect(incidentProblem({ ...x, student_ids: ['s'], description: ' ' })).toBe('incNeedsWhat')
    expect(incidentProblem({ ...x, kind: 'staff', staff_name: ' ' })).toBe('incNeedsStaff')
  })
  it('list the newest first, by day, time and number', () => {
    const x = (number, happened_on, happened_at = null) => ({ number, happened_on, happened_at })
    expect([x(1, '2026-12-01', '09:00:00'), x(2, '2026-12-01', '14:15:00'), x(3, '2026-12-01'), x(4, '2026-12-02')].sort(byNewest).map((i) => i.number)).toEqual([4, 2, 1, 3])
  })
  it('name the students still on the list, and their classes in year order', () => {
    const students = [{ id: 'a', full_name: 'An Nguyen', level: 'Year 2' }, { id: 'b', full_name: 'Test Student', nickname: 'Tess', level: 'Nursery' }]
    expect(whoLine({ kind: 'student', student_ids: ['b', 'gone', 'a'] }, students)).toBe('Tess, An Nguyen')
    expect(classesOf(students)).toBe('Nursery, Year 2')
  })
  it('offer staff with no login too, and nobody who has left', () => {
    const labels = staffPeople([{ title: 'Mr.', name: 'Test', email: 'no-login:test' }, { name: 'Gone', email: 'gone@pra.edu.vn', active: false }]).map((p) => [p.label, p.email])
    expect(labels).toContainEqual(['Mr. Test', ''])
    expect(labels.some(([l]) => l === 'Gone')).toBe(false)
  })
  it('are numbered one after another offline, and keep their number when changed', async () => {
    const a = await db.incidents.save({ ...blankIncident('student', TODAY), description: 'one' })
    const b = await db.incidents.save({ ...blankIncident('staff', TODAY), description: 'two' })
    expect([a.number, b.number]).toEqual([1, 2])
    expect((await db.incidents.patch(a.id, { status: 'closed' })).number).toBe(1)
  })
})
