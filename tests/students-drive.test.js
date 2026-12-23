import { describe, it, expect } from 'vitest'
import { matchDocuments, kindFromName, missingKinds, FOLDER } from '../src/lib/driveDocs.js'

// Whose a file on Drive is, from its name and folders (lib/driveDocs.js). Made-up people only.
// tree(['2026-2027', 'Year 1 - 26-27', 'Hart Family', 'Passport Mia.jpg'], …) -> adm_drive_files rows.
function tree(...paths) {
  const rows = [{ id: 'root', parent_id: null, name: "Students' enrollment forms", mime: FOLDER, is_folder: true }]
  for (const p of paths) {
    let parent = 'root'
    p.forEach((name, i) => {
      const id = `${parent}/${name}`
      const file = i === p.length - 1
      if (!rows.some((r) => r.id === id)) rows.push({ id, parent_id: parent, name, is_folder: !file, mime: !file ? FOLDER : /\.pdf$/i.test(name) ? 'application/pdf' : 'image/jpeg', size: 1000 + rows.length, md5: file ? `md5-${id}` : null })
      parent = id
    })
  }
  return rows
}
const who = (full_name, extra = {}) => ({ id: full_name, full_name, nickname: '', ...extra })
const given = (rows, students, links) => {
  const m = matchDocuments(rows, students, links)
  return { of: (id) => (m.byStudent.get(id) || []).map((d) => [d.file.name, d.kind]), unplaced: m.unplaced.map((u) => u.file.name) }
}
const Y = ['2026-2027', 'Regular Program', 'Year 1 - 26-27']

describe('whose a file is', () => {
  const mia = who('Mia Hart')
  const leo = who('Grant Leo')
  it('by the full name, by the folder, and by a first name inside the family folder', () => {
    const g = given(tree([...Y, 'Mia Hart form.pdf'], [...Y, 'Hart Family', 'Passport Mia.jpg'], [...Y, 'Grant Leo - Enrollment Form', 'IMG_1234.jpg']), [mia, leo])
    expect(g.of('Mia Hart')).toEqual([['Mia Hart form.pdf', 'form'], ['Passport Mia.jpg', 'student_id']])
    expect(g.of('Grant Leo')).toEqual([['IMG_1234.jpg', 'unsorted']])
    expect(g.unplaced).toEqual([])
  })

  const an = who('Nguyễn Minh Anh')
  const tran = who('Trần Minh Anh')
  it('two students with the same first name: the folder decides', () => {
    const g = given(tree([...Y, 'Nguyễn Minh Anh - Enrollment Form', 'Passport Minh Anh.jpg'], [...Y, 'Trần Minh Anh', 'Trần Minh Anh form.pdf']), [an, tran])
    expect(g.of(an.id)).toEqual([['Passport Minh Anh.jpg', 'student_id']])
    expect(g.of(tran.id)).toEqual([['Trần Minh Anh form.pdf', 'form']])
  })

  it('a mother with a student’s first name, in another child’s folder, is not that student', () => {
    const bo = who('Lê Gia Bảo', { nickname: 'Bơ' })
    const g = given(tree([...Y, 'Lê Gia Bảo - Enrollment Form', 'CCCD Trần Thị Minh Anh.jpg'], [...Y, 'Lê Gia Bảo - Enrollment Form', 'Lê Gia Bảo form.pdf']), [an, bo])
    expect(g.of(an.id)).toEqual([])
    expect(g.of(bo.id)).toEqual([['Lê Gia Bảo form.pdf', 'form'], ['CCCD Trần Thị Minh Anh.jpg', 'parent_id']])
  })
  it('… nor does she take the rest of the family folder with her', () => {
    const bo = who('Lê Gia Bảo', { nickname: 'Bơ' })
    const g = given(tree([...Y, 'Bơ Family', 'CCCD Trần Thị Minh Anh.jpg'], [...Y, 'Bơ Family', 'Lê Gia Bảo form.pdf'], [...Y, 'Bơ Family', 'IMG_0001.jpg']), [an, bo])
    expect(g.of(an.id)).toEqual([])
    expect(g.of(bo.id).map(([n]) => n).sort()).toEqual(['CCCD Trần Thị Minh Anh.jpg', 'IMG_0001.jpg', 'Lê Gia Bảo form.pdf'])
  })
  it('a brother or sister named by first name in the other’s folder still gets their own file', () => {
    const khoa = who('Nguyễn Minh Khoa')
    const ha = who('Nguyễn Thu Hà')
    const g = given(tree([...Y, 'Nguyễn Thu Hà', 'Nguyễn Thu Hà form.pdf'], [...Y, 'Nguyễn Thu Hà', 'Passport Minh Khoa.jpg']), [khoa, ha])
    expect(g.of(khoa.id)).toEqual([['Passport Minh Khoa.jpg', 'student_id']])
    expect(g.of(ha.id)).toEqual([['Nguyễn Thu Hà form.pdf', 'form']])
  })
  it('one file for two children goes to both', () => {
    const lily = who('Grant Lily')
    const g = given(tree([...Y, 'Grant Leo', 'Grant Leo & Grant Lily form.pdf']), [leo, lily])
    expect(g.of(leo.id)).toHaveLength(1)
    expect(g.of(lily.id)).toHaveLength(1)
  })

  it('a name spelled out beats one that is only close', () => {
    const daniel = who('Daniel Grant')
    const daniela = who('Daniela Grant')
    const long = who('Nguyễn Ngọc Minh Anh')
    const g = given(tree([...Y, 'Daniel Grant passport.jpg'], [...Y, 'Daniela Grant passport.jpg'], [...Y, 'Nguyễn Ngọc Minh Anh passport.jpg'], [...Y, 'Nguyễn Minh Anh passport.jpg']), [daniel, daniela, an, long])
    expect(g.of(daniel.id).map(([n]) => n)).toEqual(['Daniel Grant passport.jpg'])
    expect(g.of(daniela.id).map(([n]) => n)).toEqual(['Daniela Grant passport.jpg'])
    expect(g.of(long.id).map(([n]) => n)).toEqual(['Nguyễn Ngọc Minh Anh passport.jpg'])
    expect(g.of(an.id).map(([n]) => n)).toEqual(['Nguyễn Minh Anh passport.jpg'])
  })
  it('a typo in a long name is still that student', () => {
    const jon = who('Jon Hendriksen')
    expect(given(tree([...Y, 'Jon Hendrikson passport.jpg']), [jon, mia]).of(jon.id)).toHaveLength(1)
  })
  it('a lone nickname two students share goes to nobody', () => {
    const a = who('Trần Gia Hân', { nickname: 'Bi' })
    const b = who('Phạm Quốc Huy', { nickname: 'Bi' })
    expect(given(tree([...Y, 'Bi.jpg']), [a, b]).unplaced).toEqual(['Bi.jpg'])
  })
})

describe('the office’s corrections', () => {
  const mia = who('Mia Hart')
  const twice = () => { const rows = tree([...Y, 'Mia Hart', 'IMG_1.jpg'], ['2025-2026', 'Mia Hart', 'IMG_1.jpg']); rows.filter((r) => !r.is_folder).forEach((r) => { r.md5 = 'same' }); return rows }
  it('Not this student’s takes away every copy of the file', () => {
    const rows = twice()
    const file = rows.find((r) => !r.is_folder)
    expect(given(rows, [mia]).of(mia.id)).toHaveLength(1)
    expect(given(rows, [mia], [{ file_id: file.id, student_id: mia.id, hidden: true }]).of(mia.id)).toEqual([])
  })
  it('a copy the office gave to the student stays', () => {
    const rows = twice()
    const [a, b] = rows.filter((r) => !r.is_folder)
    expect(given(rows, [mia], [{ file_id: a.id, student_id: mia.id, hidden: true }, { file_id: b.id, student_id: mia.id, kind: 'photo', hidden: false }]).of(mia.id)).toEqual([['IMG_1.jpg', 'photo']])
  })
})

describe('what a file is', () => {
  it('parents in Vietnamese too', () => {
    expect(kindFromName('CCCD mẹ Mia.jpg').kind).toBe('parent_id')
    expect(kindFromName('Hộ chiếu bố.jpg').kind).toBe('parent_id')
    expect(kindFromName('Passport Bơ.jpg').kind).toBe('student_id')
    expect(kindFromName('Giấy khai sinh Mia.pdf')).toEqual({ kind: 'student_id', label: 'birth' })
  })
  it('the photo on the record counts as the photo', () => {
    expect(missingKinds([{ kind: 'form' }], { photo: 'x' })).toEqual(['student_id'])
    expect(missingKinds([{ kind: 'unsorted' }], {})).toEqual(['form', 'student_id', 'photo'])
  })
})
