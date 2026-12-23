// The no-photo list as The Current knows it: the children whose enrollment form says photos are for
// private use only. It protects particular children, so anything doubtful is shown, not left out.
import { isPast } from './studentRecords.js'

const plain = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim()

/**
 * { students, fromForms }: the students with such a form (pending ones too: a child on trial days is
 * in the class photos; not those who have left), and the forms of children who are not in the student
 * list, for the name written on them: the form is linked to nobody, or to a record that is not there.
 */
export function noPhotoList(forms, students) {
  const marked = (forms || []).filter((f) => f.photo_consent === 'private')
  const byId = new Map((students || []).map((s) => [s.id, s]))
  const ids = new Set(marked.map((f) => f.student_id).filter(Boolean))
  const group = (s) => String(s.class_group || s.level || '')
  // The same child's form sent twice shows once; two children of one name stay two, by their birthdays.
  const loose = new Map(marked.filter((f) => !byId.has(f.student_id)).map((f) => [`${plain(f.student_name)}|${f.dob || ''}`, f]))
  return {
    students: (students || []).filter((s) => ids.has(s.id) && !isPast(s)).sort((a, b) => group(a).localeCompare(group(b))),
    fromForms: [...loose.values()].sort((a, b) => plain(a.student_name).localeCompare(plain(b.student_name))),
  }
}
