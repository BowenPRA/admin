// The no-photo list protects particular children: anything doubtful is on it. Names are made up.
import { describe, expect, it } from 'vitest'
import { noPhotoList } from '../src/lib/noPhotos.js'

const students = [
  { id: 's1', full_name: 'Test Child One', class_group: 'Year 3', status: 'active' },
  { id: 's2', full_name: 'Test Child Two', class_group: 'Nursery', status: 'pending' },
  { id: 's3', full_name: 'Test Child Three', class_group: 'Year 1', status: 'inactive' },
  { id: 's4', full_name: 'Test Child Four', class_group: 'Year 2', status: 'active' },
]
const form = (id, more) => ({ id, photo_consent: 'private', student_id: null, student_name: `Child ${id}`, dob: '2019-05-01', ...more })
const names = (forms, list = students) => { const r = noPhotoList(forms, list); return [r.students.map((s) => s.id), r.fromForms.map((f) => f.student_name)] }

describe('the no-photo list', () => {
  it('has the students whose form says private use only, pending ones too, not those who left', () => {
    expect(names([form('a', { student_id: 's1' }), form('b', { student_id: 's2' }), form('c', { student_id: 's3' }), form('d', { student_id: 's4', photo_consent: 'total' })])).toEqual([['s2', 's1'], []])
  })
  it('has the name on a form that is linked to no student', () => {
    expect(names([form('b'), form('a'), form('c', { photo_consent: 'total' }), form('d', { photo_consent: null })])).toEqual([[], ['Child a', 'Child b']])
  })
  it('has it too when the student it is linked to is not in the list, or no students could be read', () => {
    expect(names([form('a', { student_id: 'gone' })])).toEqual([[], ['Child a']])
    expect(names([form('a', { student_id: 's1' })], [])).toEqual([[], ['Child a']])
  })
  it('shows a form sent twice once, and two children of one name both', () => {
    expect(names([form('1', { student_name: 'Đỗ Thử' }), form('2', { student_name: 'do  thu' }), form('3', { student_name: 'Đỗ Thử', dob: '2020-01-01' })])[1]).toHaveLength(2)
  })
})
