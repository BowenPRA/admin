import { describe, it, expect } from 'vitest'
import { db } from '../src/lib/db.js'
import { blankStudent, changedFields, contactsOf, familyStatus, statusOf } from '../src/lib/studentRecords.js'
import { nextStudentCode, codeTakenBy, normalizeCode } from '../src/lib/studentIds.js'

// Saving from the student and family windows (pages/Students.jsx). Made-up people only.
describe('a window left open does not undo a colleague', () => {
  it('writes only what was typed in it, not every field that has changed since', async () => {
    const row = await db.students.save({ full_name: 'Test Ann', level: 'Year 3', status: 'pending', trial_from: '2026-11-25', trial_to: '2026-11-25', onboarding: { steps: {} } })
    const typed = { ...blankStudent(), ...row, nickname: 'Annie' } // the window, opened and edited
    // Meanwhile a colleague enrolls her, answers meals and sends the trial email; this tab reads the list again.
    await db.students.patch(row.id, { status: 'active', meals: true, photo: 'data:x', onboarding: { steps: { trial_mail: { at: 'x', for: '2026-11-25' } } } })
    const fields = changedFields(typed, row)
    expect(fields).toMatchObject({ nickname: 'Annie' })
    for (const k of ['status', 'meals', 'photo', 'onboarding', 'trial_from']) expect(fields).not.toHaveProperty(k)
    await db.students.patch(row.id, fields)
    expect(await db.students.get(row.id)).toMatchObject({ nickname: 'Annie', status: 'active', meals: true, photo: 'data:x', onboarding: { steps: { trial_mail: { for: '2026-11-25' } } } })
  })
  it('sees a field that was emptied, a No, and a list that changed; not blank against null', () => {
    const opened = { id: '1', updated_at: 'a', notes: 'x', meals: null, dob: null, contacts: [{ name: 'A' }] }
    expect(changedFields({ id: '2', updated_at: 'b', notes: '', meals: false, dob: '', contacts: [{ name: 'B' }] }, opened)).toEqual({ notes: '', meals: false, contacts: [{ name: 'B' }] })
    expect(changedFields({ ...opened, contacts: [{ name: 'A' }] }, opened)).toEqual({})
  })
})

describe('students and families', () => {
  it('a new student starts pending with the next S number; an existing row is not given one', () => {
    const list = [{ student_code: 'S0009' }, { student_code: 'PAL0120' }, { student_code: 'BLE0400' }]
    expect(nextStudentCode(list)).toBe('S0121')
    expect(blankStudent(list)).toMatchObject({ status: 'pending', active: false, student_code: 'S0121' })
    expect(blankStudent()).not.toHaveProperty('status')
    expect(normalizeCode(' pal0115 ')).toBe('S0115')
    expect(codeTakenBy([{ id: 'a', student_code: 'PAL0115' }], 'S0115', 'b')?.id).toBe('a')
  })
  it('a row from before statuses reads its active box; a family follows its children', () => {
    expect([statusOf({ active: false }), statusOf({ active: true }), statusOf({ status: 'pending', active: false })]).toEqual(['inactive', 'active', 'pending'])
    expect(familyStatus([{ status: 'inactive' }, { status: 'pending' }])).toBe('pending')
    expect(familyStatus([])).toBe('past')
  })
  it('a family with no contacts shows the ones on its children', () => {
    expect(contactsOf({ name: 'F' }, [{ parents_email: 'a@example.com; b@example.com', parent_phone: '0900 000 001' }]).map((c) => [c.email, c.phone])).toEqual([['a@example.com', '0900 000 001'], ['b@example.com', '']])
  })
})
