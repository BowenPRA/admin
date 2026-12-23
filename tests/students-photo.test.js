import { describe, it, expect, vi, beforeEach } from 'vitest'
import { db } from '../src/lib/db.js'
import { fillFormPhotos, formPhotoCandidates, clampFrame, defaultFrame } from '../src/lib/studentPhoto.js'
import { photoKey } from '../src/lib/photoKey.js'

// The website form's photo put on a student by itself (lib/studentPhoto.js). Made-up people only.
beforeEach(() => {
  vi.restoreAllMocks()
  globalThis.createImageBitmap = async () => ({ width: 800, height: 1200, close() {} })
  globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {}, drawImage() {} }), toDataURL: () => 'data:image/jpeg;base64,FORM' }) }
})
const form = (id, student_id, path, submitted_at = '2026-11-01T02:00:00Z') => {
  vi.spyOn(db.enrollments, 'forStudents').mockImplementation(async (ids) => forms.filter((f) => ids.includes(f.student_id)))
  vi.spyOn(db.enrollments, 'privatesFor').mockImplementation(async (ids) => forms.filter((f) => ids.includes(f.id)).map((f) => ({ enrollment_id: f.id, files: f.files })))
  forms.push({ id, student_id, submitted_at, files: path ? [{ kind: 'student_id', path: `${path}-passport.jpg` }, { kind: 'photo', path, name: path }] : [] })
}
let forms = []
beforeEach(() => { forms = [] })

describe('the automatic form photo', () => {
  it('goes to the form’s own child, from their newest form with a photo', async () => {
    const a = await db.students.save({ full_name: 'Test Ann', status: 'pending' })
    const b = await db.students.save({ full_name: 'Test Ben', status: 'pending' })
    form('f1', a.id, 'one/old.jpg', '2026-10-01T02:00:00Z'); form('f2', a.id, 'one/new.jpg', '2026-11-01T02:00:00Z'); form('f3', a.id, null, '2026-11-02T02:00:00Z')
    vi.spyOn(db.enrollments, 'fileBlob').mockResolvedValue(new Blob(['x']))
    expect(await fillFormPhotos(await db.students.list())).toBe(1)
    expect(await db.students.get(a.id)).toMatchObject({ photo: 'data:image/jpeg;base64,FORM', photo_from: 'auto:one/new.jpg' })
    expect((await db.students.get(b.id)).photo).toBeFalsy()
  })
  it('never replaces a photo somebody put on while the form’s picture was being read', async () => {
    const a = await db.students.save({ full_name: 'Test Ann', status: 'pending' })
    form('f1', a.id, 'two/photo.heic')
    // The download takes a while; meanwhile a colleague frames a photo in the student window.
    vi.spyOn(db.enrollments, 'fileBlob').mockImplementation(async () => { await db.students.patch(a.id, { photo: 'data:image/jpeg;base64,FRAMED', photo_from: 'file' }); return new Blob(['x']) })
    expect(await fillFormPhotos(await db.students.list())).toBe(0)
    expect(await db.students.get(a.id)).toMatchObject({ photo: 'data:image/jpeg;base64,FRAMED', photo_from: 'file' })
  })
  it('leaves out a student with a photo, and one whose photo was removed', () => {
    const list = [{ id: '1', photo: '', photo_from: null }, { id: '2', photo: 'x', photo_from: null }, { id: '3', photo: '', photo_from: 'removed' }]
    expect(formPhotoCandidates(list).map((s) => s.id)).toEqual(['1'])
  })
})

describe('the frame', () => {
  it('stays inside the picture and starts a little above the middle of a tall one', () => {
    expect(clampFrame({ x: -50, y: 5000, size: 9999 }, 400, 600)).toEqual({ size: 400, x: 200, y: 400 })
    expect(defaultFrame(400, 700)).toEqual({ size: 400, x: 200, y: 300 })
    expect(defaultFrame(700, 400)).toEqual({ size: 400, x: 350, y: 200 })
  })
  it('a Vietnamese file name becomes one plain key, however it was typed', () => {
    expect(photoKey('photos/bơ.jpg'.normalize('NFD'))).toBe('photos/b_1a1.jpg')
  })
})
