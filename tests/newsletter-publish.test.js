// Publishing and scheduling an issue, on the offline store: the order things are saved in, and
// which files an email points at.
import { describe, it, expect, vi, beforeEach } from 'vitest'

const h = vi.hoisted(() => ({ put: [], failPatch: false, failRemove: false }))
vi.mock('../src/lib/newsletter/pdf.js', () => ({
  newsletterPdf: async () => ({ blob: new Blob(['pdf']), pages: 1 }),
  newsletterPdfName: (p, l) => `post-${p.slug}-${l}.pdf`,
}))
vi.mock('../src/lib/newsletter/photos.js', async (orig) => ({
  ...(await orig()),
  putPublic: async (path) => { h.put.push(path); return `https://files.test/${path}` },
  publishPhotos: async (slug, photos, round) => new Map(photos.map((p) => [p.key, { src: `https://files.test/${slug}/r${round}-${p.id}-1600.jpg`, small: '' }])),
  removePublicFolder: async () => { if (h.failRemove) throw new Error('storage said no') },
}))
// The live app has a Gmail sign-in; the tests' copy has none.
vi.mock('../src/lib/gmail.js', async (orig) => ({ ...(await orig()), gmailConfigured: true }))
vi.mock('../src/lib/newsletter/data.js', async (orig) => {
  const real = await orig()
  return { ...real, patchIssue: async (id, fields) => { if (h.failPatch && fields.status === 'published') throw new Error('connection lost'); return real.patchIssue(id, fields) } }
})

const { publishIssue, scheduleIssue, unpublishIssue, issuePhotos, allPhotos, draftsOnPublish, emailKB, EMAIL_WARN_KB } = await import('../src/lib/newsletter/publish.js')
const { createIssue, editPart, getIssue, listParts } = await import('../src/lib/newsletter/data.js')
const { statusOf } = await import('../src/lib/newsletter/payload.js')
const { listNewsletterJobs, getMail, approveNewsletter } = await import('../src/lib/mail.js')

const head = { email: 'head@pra.test', access: 'head' }
const office = { email: 'office@pra.test', access: 'admin' }
const photo = (id, more = {}) => ({ id, key: `i/${id}.jpg`, w: 1600, h: 1200, cleared: true, ...more })
const start = async () => {
  const { issue, parts } = await createIssue(
    { edition: 'post', issue_date: '2027-01-08', school_year: '2026-2027', quarter: 3, week: 1, slug: '2026-27-q3-week-1', status: 'english_done', settings: {} },
    [{ type: 'opening', data: { en: { heading: 'Welcome back', body: '<p>Hello.</p>' }, vi: { heading: 'Chào', body: '<p>Chào.</p>' } } }],
  )
  return { issue, part: parts[0] }
}
const now = async (id) => ({ issue: await getIssue(id), parts: await listParts(id) })

beforeEach(() => { h.put = []; h.failPatch = false; h.failRemove = false })

describe('publish', () => {
  it('puts the issue on the website and marks it as up to date', async () => {
    const { issue } = await start()
    const r = await publishIssue(issue, [])
    const s = await now(issue.id)
    expect(statusOf(s.issue, s.parts)).toBe('published')
    expect(statusOf(r.issue, r.parts)).toBe('published')
    expect(s.issue.publish_count).toBe(1)
    expect(s.issue.published.pdf.en).toMatch(/\/r1-/)
  })

  it('a change that could not be published still shows as not published', async () => {
    const { issue, part } = await start()
    await publishIssue(issue, [])
    await editPart(part.id, ['en', 'heading'], 'Welcome back, everyone')
    h.failPatch = true
    await expect(publishIssue(issue, [])).rejects.toThrow('connection lost')
    // 'published' here would schedule an email of the new words with the old round's photos.
    const s = await now(issue.id)
    expect(statusOf(s.issue, s.parts)).toBe('changed')
    expect(s.issue.published.opening.lead.en).toBe('Welcome back')
  })

  it('coming off the website, the page goes even when its files cannot be removed', async () => {
    const { issue } = await start()
    await publishIssue(issue, [])
    h.failRemove = true
    await expect(unpublishIssue(issue)).rejects.toThrow(/coming off the website.*storage said no/)
    expect((await getIssue(issue.id)).status).toBe('english_done')
  })
})

describe('the Gmail draft', () => {
  it('is not saved again once the scheduled email has gone to the families', () => {
    expect(draftsOnPublish({ status: 'sent', sent_at: '2027-01-08T09:31:00Z' })).toBe(false)
    for (const job of [null, { status: 'cancelled' }, { status: 'failed' }]) expect(draftsOnPublish(job)).toBe(true)
  })
})

describe('the length of the email', () => {
  const kb = (html) => new TextEncoder().encode(html).length / 1024
  it('is measured on the email that goes out, in bytes: Vietnamese letters take more than one', async () => {
    const { issue, part } = await start()
    await editPart(part.id, ['vi', 'body'], `<p>${'Chúng tôi mời gia đình đến dự. '.repeat(40)}</p>`)
    const s = await now(issue.id)
    const before = await emailKB(s.issue, s.parts)
    const job = await scheduleIssue(issue, [], '2027-01-08T09:30:00.000Z', { me: head })
    const { html } = await getMail(job.id)
    expect(before).toBeCloseTo(kb(html), 5)
    expect(before).toBeGreaterThan(html.length / 1024)
  })
  it('passes the size to warn at when an issue is very long', async () => {
    const { issue, part } = await start()
    const s = await now(issue.id)
    expect(await emailKB(s.issue, s.parts)).toBeLessThan(EMAIL_WARN_KB)
    await editPart(part.id, ['en', 'body'], `<p>${'A long week. '.repeat(8000)}</p>`)
    const long = await now(issue.id)
    expect(await emailKB(long.issue, long.parts)).toBeGreaterThan(EMAIL_WARN_KB)
  })
})

describe('schedule', () => {
  const at = '2027-01-08T09:30:00.000Z'
  it('an email already scheduled keeps its own PDFs when the issue is scheduled again', async () => {
    const { issue, part } = await start()
    const first = await scheduleIssue(issue, [], at, { me: head })
    const files = (await getMail(first.id)).attachments.map((a) => a.url.replace('https://files.test/', ''))
    expect(files).toHaveLength(2)
    h.put = []
    await editPart(part.id, ['en', 'heading'], 'Changed after approval')
    await new Promise((r) => setTimeout(r, 5))
    const second = await scheduleIssue(issue, [], at, { me: office })
    expect(h.put.filter((p) => files.includes(p))).toEqual([])
    expect((await getMail(second.id)).attachments.map((a) => a.url)).toEqual(h.put.map((p) => `https://files.test/${p}`))
  })

  it('one schedule at a time; the office’s own waits for approval, and a replaced one cannot be approved', async () => {
    const { issue } = await start()
    const a = await scheduleIssue(issue, [], at, { me: office })
    const b = await scheduleIssue(issue, [], at, { me: office })
    expect([a.status, b.status]).toEqual(['waiting', 'waiting'])
    expect((await listNewsletterJobs([issue.id]))[issue.id].id).toBe(b.id)
    await expect(approveNewsletter(a.id, head)).rejects.toThrow('not waiting for approval')
    expect((await approveNewsletter(b.id, head)).status).toBe('ready')
  })

  it('an edit after scheduling is not in the email', async () => {
    const { issue, part } = await start()
    const job = await scheduleIssue(issue, [], at, { me: head })
    await editPart(part.id, ['en', 'heading'], 'Later words')
    const mail = await getMail(job.id)
    expect(mail.html).toContain('Welcome back')
    expect(mail.html).not.toContain('Later words')
  })

  it('refuses a photo nobody checked against the no-photo list', async () => {
    const { issue } = await createIssue(
      { edition: 'ey', issue_date: '2027-01-08', school_year: '2026-2027', quarter: 3, week: 1, slug: 'x', status: 'english_done', settings: { cover: photo('c', { cleared: false }) } },
      [{ type: 'story', data: { en: { heading: 'Nursery', body: '<p>Hi.</p>' }, vi: {}, photos: [] } }])
    await expect(scheduleIssue(issue, [], at, { me: head })).rejects.toThrow(/not checked against the no-photo list/)
    expect(h.put).toEqual([])
  })
})

describe('photos', () => {
  const parts = [
    { id: 'a', type: 'story', position: 1, data: { photos: [photo('p1')] } },
    { id: 'b', type: 'class', position: 2, data: { photos: [photo('p2', { cleared: false })] } },
  ]
  const issue = { settings: { cover: photo('c') } }
  it('a hidden part’s photos are never copied to the public folder', () => {
    expect(issuePhotos(issue, parts).map((p) => p.id)).toEqual(['c', 'p1'])
  })
  it('deleting an issue takes every photo it holds', () => {
    expect(allPhotos(issue, parts).map((p) => p.id)).toEqual(['c', 'p1', 'p2'])
  })
})
