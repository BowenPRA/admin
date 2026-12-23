// Photos in the newsletter (23 December 2026): even rows in their own shapes, a photo beside the
// small heading it shows (page, email and PDF), tall covers trimmed for the email, and Claude's
// suggestions on their way into an issue.
import { describe, it, expect } from 'vitest'
import { cropTall, headKey, MAIL_COVER, photoAr, placePhotos, rowsOf, smallHeads } from '../src/lib/newsletter/shape.js'
import { buildPayload, viState } from '../src/lib/newsletter/payload.js'
import { newsletterEmail } from '../src/lib/newsletter/email.js'
import { fitPhotos } from '../src/lib/newsletter/pdfLayout.js'
import { albumPhotosIn, answered, focusOf, openIdeas, ownWeek, roomIn, setPart, setPosition, weekPhotos, loadIdeaPhotos } from '../src/lib/newsletter/photoIdeas.js'
import { askClaude } from '../src/lib/newsletter/claude.js'
import { db } from '../src/lib/db.js'

const tall = (id) => ({ id, w: 1500, h: 2000 }), wide = (id) => ({ id, w: 2000, h: 1500 })
const mixes = Array.from({ length: 256 }, (_, mask) => mask)

describe('rows of photos', () => {
  it('every photo once, in order, all of a row the same height, and the row as wide as the column', () => {
    for (const mask of mixes) for (let n = 1; n <= 8; n++) {
      const list = Array.from({ length: n }, (_, i) => (mask & (1 << i) ? tall(i) : wide(i)))
      const rows = rowsOf(list, { width: 800, gap: 12, target: 270, cap: 420, most: 4 })
      expect(rows.flatMap((r) => r.photos.map((p) => p.id))).toEqual(list.map((p) => p.id))
      for (const r of rows) {
        const w = r.photos.reduce((s, p) => s + r.height * photoAr(p), 0) + 12 * (r.photos.length - 1)
        expect(w).toBeLessThanOrEqual(800.01)
        if (r.height < 420) expect(w).toBeCloseTo(800, 3)
        expect(r.photos.length).toBeLessThanOrEqual(4)
      }
    }
  })
  it('no photo is left alone on a last row when it can share one', () => {
    for (const mask of mixes) for (let n = 3; n <= 8; n++) {
      const rows = rowsOf(Array.from({ length: n }, (_, i) => (mask & (1 << i) ? tall(i) : wide(i))), { width: 800, gap: 12, target: 270, cap: 420, most: 4 })
      expect(rows.at(-1).photos.length).toBeGreaterThan(1)
    }
  })
  it('none is none', () => expect(rowsOf([], { width: 800, gap: 12, target: 270 })).toEqual([]))
})

const issue = { id: 'i', edition: 'ey', issue_date: '2026-12-18', school_year: '2026-2027', quarter: 2, week: 10, slug: 's', settings: {} }
const body = '<p><b>🌟 Weekly Learning Focus</b></p><p>Stars &amp; songs.</p><p><b>🎨 Make &amp; Create</b></p><p>Painted ornaments.</p><p><b>❤️ Growing Together</b></p><p>Three birthdays.</p>'
const viBody = '<p><b>🌟 Trọng tâm tuần</b></p><p>Sao.</p><p><b>🎨 Sáng tạo</b></p><p>Tô màu.</p><p><b>❤️ Cùng lớn lên</b></p><p>Sinh nhật.</p>'
const photo = (id, more = {}) => ({ id, key: `i/${id}.jpg`, w: 1500, h: 2000, en: `Photo ${id}`, vi: '', cleared: true, ...more })
const part = (photos, vi = viBody) => ({ id: 'aaaaaaaa-0000-4000-8000-000000000001', type: 'story', position: 1, data: { en: { heading: '🐣 Nursery | Celebrations', body }, vi: { heading: '🐣 Nursery | Lễ hội', body: vi }, photos } })
const src = (p) => ({ src: `https://files.test/${p.id}.jpg` })
const pay = (photos, vi) => buildPayload(issue, [part(photos, vi)], { audience: 'families', photo: src }).parts[0]

describe('a photo beside the words it shows', () => {
  it('is found by its small heading, whatever the emoji, the capitals or the "&"', () => {
    expect(smallHeads(body)).toEqual(['🌟 Weekly Learning Focus', '🎨 Make & Create', '❤️ Growing Together'])
    expect(headKey('🎨 Make &amp; Create:')).toBe(headKey('make & create'))
    expect(pay([photo('a', { at: 'Make & Create' }), photo('b', { at: '❤️ Growing Together' }), photo('c')]).photos.map((p) => p.at)).toEqual([1, 2, undefined])
  })
  it('stands there in both languages, and under the section once the heading or the Vietnamese no longer fits', () => {
    const p = pay([photo('a', { at: 'Make & Create' }), photo('b', { at: 'Dancing' })])
    for (const lang of ['en', 'vi']) expect([...placePhotos(p, lang).beside.keys()]).toEqual([1])
    expect(placePhotos(p, 'en').rest.map((x) => x.alt.en)).toEqual(['Photo b'])
    expect(placePhotos(pay([photo('a', { at: 'Make & Create' })], '<p>Chưa chia mục.</p>'), 'vi').beside.size).toBe(0)
    expect(placePhotos(pay([photo('a', { at: 'Make & Create' })], ''), 'vi').beside.size).toBe(1) // no Vietnamese yet: the English shows
  })
  it('in the email it comes right after its own paragraph, and no photo or word is lost', () => {
    const { html } = newsletterEmail(buildPayload(issue, [part([photo('a', { at: 'Make & Create' }), photo('b')])], { audience: 'families', photo: src }))
    const en = html.slice(0, html.indexOf('name="tieng-viet"'))
    const at = (s) => en.lastIndexOf(s)
    expect(at('Painted ornaments')).toBeLessThan(at('a.jpg'))
    expect(at('a.jpg')).toBeLessThan(at('Growing Together'))
    expect(at('Three birthdays')).toBeLessThan(at('b.jpg'))
    for (const w of ['Weekly Learning Focus', 'Stars &amp; songs', 'Make &amp; Create']) expect(en).toContain(w)
    expect(en.match(/a\.jpg/g)).toHaveLength(1)
  })
})

describe('covers', () => {
  it('a tall one is trimmed round the faces, inside the photo; a wide one is left alone', () => {
    expect(cropTall(2000, 1500, '50% 50%', MAIL_COVER)).toBe(null)
    expect(cropTall(1500, 2000, '50% 50%', MAIL_COVER)).toEqual({ x: 0, y: 400, w: 1500, h: 1200 })
    expect(cropTall(1500, 2000, '50% 5%', MAIL_COVER).y).toBe(0)
    expect(cropTall(1500, 2000, '50% 98%', MAIL_COVER)).toEqual({ x: 0, y: 800, w: 1500, h: 1200 })
    expect(cropTall(1500, 2000, null, MAIL_COVER).y).toBe(300)
  })
  it('the email shows the trimmed copy when there is one, else the whole photo', () => {
    const withCover = (photoOf) => newsletterEmail(buildPayload({ ...issue, settings: { cover: photo('cov') } }, [part([])], { audience: 'families', photo: photoOf })).html
    expect(withCover((p) => ({ ...src(p), mail: { src: 'https://files.test/cov-email.jpg', w: 1200, h: 960 } }))).toMatch(/cov-email\.jpg/)
    expect(withCover(src)).toMatch(/cov\.jpg/)
  })
})

describe('the PDF', () => {
  const run = async (pages) => { const tried = []; const r = await fitPhotos(async (s) => { tried.push(s); return { pages: pages(s), s } }); return [r.s, tried.length] }
  it('keeps its photos big unless smaller ones save a page, and then as big as still saves it', async () => {
    expect(await run(() => 1)).toEqual([1, 1])
    expect(await run(() => 3)).toEqual([1, 2])
    expect(await run((s) => (s > 0.9 ? 3 : 2))).toEqual([0.84, 3])
    expect(await run((s) => (s > 0.75 ? 3 : 2))).toEqual([0.7, 4])
    expect(await run((s) => (s > 0.6 ? 3 : 2))).toEqual([0.56, 4])
  })
})

describe("Claude's photo suggestions", () => {
  const parts = [{ id: 'o', type: 'opening', position: 0 }, { id: 's', type: 'story', position: 100, data: { photos: [photo('x', { album_photo: 'p9' })] } }, { id: 'c', type: 'closing', position: 1000000 }]
  const idea = { id: 's1', kind: 'set', after: null, icon: 'camera', heading: { en: '📸 This Week', vi: '📸 Tuần này' }, photos: [{ photo: 'p1' }] }
  it('wait until they are answered, and never on a published issue', () => {
    const saved = { on: 'x', ideas: [idea, { ...idea, id: 's2' }] }
    const is = (s, status = 'draft') => ({ status, settings: { photo_ideas: s } })
    expect(openIdeas(is(saved)).map((x) => x.id)).toEqual(['s1', 's2'])
    expect(openIdeas(is(answered(saved, 's1', { used: true }))).map((x) => x.id)).toEqual(['s2'])
    expect(openIdeas(is(saved, 'published'))).toEqual([])
    expect(openIdeas({ status: 'draft', settings: {} })).toEqual([])
  })
  it('two new sets keep their order, both before the closing', () => {
    const first = setPosition(parts, null)
    const second = setPosition([...parts, { id: 'n', type: 'photos', position: first }], null)
    expect(first).toBeGreaterThan(100)
    expect(second).toBeGreaterThan(first)
    expect(second).toBeLessThan(1000000)
    expect(setPosition(parts, 'o')).toBeLessThan(100)
  })
  it('a set carries its Vietnamese heading, marked as written by Claude', () => {
    const p = { id: 'n', type: 'photos', data: setPart(idea, [photo('y')]) }
    expect(viState(p).kind).toBe('ok')
    expect(p.data.claude.vi.read).toBe(null)
  })
  it('knows the room in a section, the photos in use and the focus of an album photo', () => {
    expect(roomIn(parts[1])).toBe(3)
    expect([...albumPhotosIn({ settings: { cover: { album_photo: 'p2' } } }, parts)]).toEqual(['p2', 'p9'])
    expect(focusOf([0.4844, 0.36])).toBe('48% 36%')
    expect([focusOf(null), focusOf([]), focusOf(['a', 1])]).toEqual([null, null, null])
  })
  it('come only from checked, listed photos of the two weeks before the issue', async () => {
    await db.photoEvents.save({ id: 'e1', slug: 'w', name: 'Week', event_date: '2026-12-14' })
    await db.photoEvents.save({ id: 'e2', slug: 'old', name: 'Old', event_date: '2026-11-30' })
    await db.photoEvents.save({ id: 'e3', slug: 'next', name: 'Next', event_date: '2026-12-21' })
    await db.photoEvents.save({ id: 'e4', slug: 'last', name: 'Last week', event_date: '2026-12-07' })
    await db.eventPhotos.saveMany([['ok', 'e1', true, true], ['lastweek', 'e4', true, true], ['unchecked', 'e1', false, true], ['delisted', 'e1', true, false], ['older', 'e2', true, true], ['later', 'e3', true, true]]
      .map(([id, event_id, cleared, listed]) => ({ id, event_id, code: id, cleared, listed, files: {} })))
    const list = await weekPhotos(issue)
    expect(list.map((p) => p.id).sort()).toEqual(['lastweek', 'ok'])
    expect(ownWeek(issue, list).map((p) => p.id)).toEqual(['ok']) // last week's are not counted as this week's
    const got = await loadIdeaPhotos(issue, [{ photos: ['ok', 'unchecked', 'delisted', 'older'].map((x) => ({ photo: x })) }])
    expect([...got.keys()]).toEqual(['ok'])
  })
  it('count as a tick of their own', async () => {
    await expect(askClaude(issue, { check_en: false, write_vi: false })).rejects.toThrow(/Tick at least one/)
  })
})
