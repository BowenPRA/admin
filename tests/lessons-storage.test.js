import { beforeEach, describe, it, expect, vi } from 'vitest'

// Supabase as the storage code sees it: what was asked, and answers set by each test.
const calls = vi.hoisted(() => ({ upload: [], sign: [], answer: null, signAnswer: null }))
vi.mock('../src/lib/supabaseClient.js', () => ({
  hasSupabase: true,
  supabase: {
    storage: {
      from: (bucket) => ({
        upload: async (path, blob, opts) => { calls.upload.push({ bucket, path, type: blob.type, opts }); return calls.answer?.(path) || { data: { path }, error: null } },
        createSignedUrls: async (paths) => { calls.sign.push(paths); return calls.signAnswer(paths) },
      }),
    },
  },
}))
const { prepareLessonFile, storageName, uploadLessonFile } = await import('../src/lib/lessonFiles.js')
const { pageKey, pageUrl, pdfPage, preparePages } = await import('../src/lib/lessonBooks.js')

beforeEach(() => { calls.upload = []; calls.sign = []; calls.answer = null; calls.signAnswer = null })

describe('files on a request', () => {
  it('go to storage as the type the bucket takes, whatever the computer calls them', async () => {
    const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    // WPS Office names Word files its own way; some computers give no type at all.
    for (const [name, type, want] of [['Plan.docx', 'application/wps-office.docx', DOCX], ['Plan.docx', '', DOCX], ['Pages.PDF', '', 'application/pdf']]) {
      const ready = await prepareLessonFile(new File(['x'], name, { type }))
      expect(ready).toMatchObject({ name, type: want })
      await uploadLessonFile('r1', ready, 'teacher@example.org')
      expect(calls.upload.at(-1)).toMatchObject({ bucket: 'adm-lessons', type: want })
    }
  })
  it('refuses what the bucket would refuse', async () => {
    await expect(prepareLessonFile(new File(['x'], 'song.mp3', { type: 'audio/mpeg' }))).rejects.toThrow('not a picture, a PDF or an Office file')
  })
  it('get a safe name that is not taken', () => {
    expect(storageName('Bài tập Đọc (1).PDF')).toBe('Bai-tap-doc-1.pdf')
    expect(storageName('page.jpg', ['r1/page.jpg', 'r1/page-2.jpg'])).toBe('page-3.jpg')
    expect(storageName('日本.pdf')).toBe('file.pdf')
  })
  it('take the next name when a save that failed left a file behind', async () => {
    calls.answer = (path) => (path === 'r1/page.jpg' ? { data: null, error: new Error('The resource already exists') } : null)
    const entry = await uploadLessonFile('r1', { blob: new Blob(['x'], { type: 'image/jpeg' }), name: 'page.jpg', type: 'image/jpeg' }, '', [])
    expect(entry).toMatchObject({ name: 'page.jpg', path: 'r1/page-2.jpg' })
  })
  it('any other refusal is an error', async () => {
    calls.answer = () => ({ data: null, error: new Error('Bucket not found') })
    await expect(uploadLessonFile('r1', { blob: new Blob(['x']), name: 'a.pdf', type: 'application/pdf' }, '')).rejects.toThrow('updates-2026-11-05-lessons.sql')
    expect(calls.upload).toHaveLength(1)
  })
})

describe('book pictures', () => {
  const book = (id) => ({ id, page_offset: 2 })
  it('are kept by PDF page', () => {
    expect(pdfPage(book('wb'), '40')).toBe(42)
    expect(pageKey(book('wb'), 40)).toBe('wb/0042.jpg')
  })
  it('missing bucket: numbered tiles, no error, and it is not asked for again at once', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    calls.signAnswer = () => ({ data: null, error: new Error('Bucket not found') })
    expect(await preparePages(book('b1'), [1, 2])).toBe(false)
    expect(await preparePages(book('b1'), [1, 2])).toBe(false)
    expect(calls.sign).toHaveLength(1)
    expect(pageUrl(book('b1'), 1)).toBe('')
    warn.mockRestore()
  })
  it('some pages have a picture and some do not', async () => {
    calls.signAnswer = (paths) => ({ data: paths.map((path, i) => (i ? { path: null, signedUrl: null, error: 'Either the object does not exist' } : { path, signedUrl: 'https://example.org/1', error: null })), error: null })
    expect(await preparePages(book('b2'), [1, 2])).toBe(true)
    expect([1, 2, 3].map((p) => pageUrl(book('b2'), p))).toEqual(['https://example.org/1', '', ''])
    expect(await preparePages(book('b2'), [1, 2])).toBe(false)
    expect(calls.sign).toHaveLength(1)
  })
})
