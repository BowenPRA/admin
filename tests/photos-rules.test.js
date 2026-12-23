// The rules of the Photos tab and the Website page that need no database. Names are made up.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { canPublish, cropBox, fileKey, finishPlan, SHAPES, webSizes, websiteList, websiteSlug } from '../src/lib/eventPhotos.js'
import { isPictureFile, nameText, sameFileIn } from '../src/lib/addPhotos.js'
import { alreadyIn, createEvent, driveLinks, eventSlug, folderIdFromLink, schoolYearOf } from '../src/lib/drivePhotos.js'
import { createLoosePost, otherAlbum, postState, restored } from '../src/lib/posts.js'
import { isScheduled } from '../src/lib/facebook.js'
import { needsLooks } from '../src/lib/photoRoutine.js'
import { byDay, change, comparable, pageName, sources, vietnameseShare } from '../src/lib/webStats.js'

afterEach(() => { vi.useRealTimers() })
const event = { id: 'ev1', slug: '2026-12-11-winter-fair', name: 'Winter Fair', event_date: '2026-12-11', school_year: '2026-27', notes: {} }

describe('the website list', () => {
  const photo = (extra) => ({ id: extra.code, event_id: 'ev1', look: 'B', listed: true, cleared: true, tags: {}, files: {}, title: 'A', caption: 'A', website: { want: true, slug: `s-${extra.code}` }, ...extra })
  it('holds only listed photos checked against the no-photo list, and takes the others down', () => {
    const list = websiteList(event, [photo({ code: 'p0001' }), photo({ code: 'p0002', cleared: false }), photo({ code: 'p0003', listed: false }), photo({ code: 'p0004', website: { want: false, slug: 's-p0004' } }), photo({ code: 'p0005', website: {} })])
    expect(list.photos.map((p) => p.code)).toEqual(['p0001'])
    expect(list.take_down).toEqual(['s-p0002', 's-p0003', 's-p0004'])
  })
  // The website's script finds each picture in the laptop's library by the photo's number. A photo added
  // in the tab is not there: its number is either missing or another photo's, which nobody has checked.
  it('leaves out photos added in the tab, which the laptop does not have', () => {
    const list = websiteList(event, [photo({ code: 'p0001' }), photo({ code: 'p0002', tags: { drive_id: 'd1' } }), photo({ code: 'p0003', tags: { file_size: 5 } }), photo({ code: 'p5001' })])
    expect(list.photos.map((p) => p.code)).toEqual(['p0001'])
    expect(list.take_down).toEqual([])
    expect(websiteList({ ...event, notes: { made_in_tab: { by: 'x' } } }, [photo({ code: 'p0001' })]).photos).toEqual([])
  })
  it('a photo needs both the album and the sign-off', () => {
    expect([{ cleared: true }, { cleared: false }, { cleared: true, listed: false }].map(canPublish)).toEqual([true, false, false])
  })
  it('gives each photo its own name', () => {
    expect(websiteSlug({ name: 'Tết Đón Xuân', event_date: '2027-02-05' }, { title: 'Đèn lồng', code: 'p0001' }, ['tet-don-xuan-2027-den-long'])).toBe('tet-don-xuan-2027-den-long-2')
  })
})

describe('storage', () => {
  it('finishing keeps the chosen look and its thumbnail', () => {
    const files = Object.fromEntries(['original', 'A', 'B', 'C'].flatMap((l) => [[l, `e/p0001-${l}.jpg`], [`${l}_thumb`, `e/p0001-${l}_thumb.jpg`]]))
    const plan = finishPlan([{ look: 'A', files }, { look: 'B', files: { web: 'slug', sizes: [480] } }])
    expect(plan.rows).toHaveLength(1)
    expect(plan.rows[0].keep).toEqual({ A: files.A, A_thumb: files.A_thumb })
    expect(plan.drop).toBe(6)
    expect(fileKey({ look: 'A', files: plan.rows[0].keep }, 'A', true)).toBe(files.A_thumb)
  })
  it('knows the sizes the website builds', () => {
    expect(webSizes(1600)).toEqual([480, 960, 1600])
    expect(webSizes(1000)).toEqual([480, 960])
    expect(webSizes(400)).toEqual([400])
  })
})

describe('crops', () => {
  it('stay inside the picture for any focus and shape', () => {
    for (const shape of Object.keys(SHAPES)) for (const [w, h] of [[2000, 1500], [1500, 2000], [2000, 700]]) for (const focus of [null, [0, 0], [1, 1], [0.5, 0.2]]) {
      const b = cropBox(w, h, shape, focus)
      expect(b.x >= 0 && b.y >= 0 && b.x + b.w <= w && b.y + b.h <= h).toBe(true)
      const [rw, rh] = shape.split(':').map(Number)
      expect(Math.abs(b.w / b.h - rw / rh)).toBeLessThan(0.01)
    }
  })
})

describe('is this photo already in the album', () => {
  const album = [
    { original_name: 'IMG_0001.HEIC', tags: { drive_id: 'a', file_size: 100 } },
    { original_name: 'IMG_0007.HEIC', tags: { file_size: 700 } },
    { original_name: 'Laptop 001.jpg', tags: {} },
  ]
  const isIn = alreadyIn(album)
  it('knows a Drive photo by its Drive file', () => { expect(isIn({ id: 'a', name: 'Renamed.HEIC', size: 100 })).toBe(true) })
  it('does not leave out another teacher’s photo that has the same camera name', () => { expect(isIn({ id: 'b', name: 'IMG_0001.HEIC', size: 250 })).toBe(false) })
  it('knows a copy, or a photo that came from this computer, by its name and size', () => {
    expect(isIn({ id: 'c', name: 'img_0001.heic', size: 100 })).toBe(true)
    expect(isIn({ id: 'd', name: 'IMG_0007.HEIC', size: 700 })).toBe(true)
  })
  it('knows a photo the laptop sent by its name', () => { expect(isIn({ id: 'e', name: 'Laptop 001.jpg', size: 1 })).toBe(true) })
  it('knows a file on this computer by its name and size', () => {
    const same = sameFileIn(album)
    expect([same({ name: 'img_0007.heic', size: 700 }), same({ name: 'IMG_0007.HEIC', size: 701 })]).toEqual([true, false])
  })
})

describe('links, names and dates', () => {
  it('reads folder and photo links', () => {
    expect(driveLinks('https://drive.google.com/drive/u/0/folders/AAAAAAAAAAAAAAAAAAAAA?usp=sharing\nhttps://drive.google.com/file/d/BBBBBBBBBBBBBBBBBBBBB/view, hello')).toEqual([{ id: 'AAAAAAAAAAAAAAAAAAAAA', kind: 'folder' }, { id: 'BBBBBBBBBBBBBBBBBBBBB', kind: 'file' }])
    expect(folderIdFromLink('PRA Shared Drive / PHOTOS')).toBe('')
  })
  it('takes the caption and score from a name the library gave, and nothing from a camera’s', () => {
    expect(nameText('Thanksgiving 014 celebration - a family with a basket [6.0].HEIC')).toEqual({ caption: 'A family with a basket', score: 6 })
    expect(nameText('IMG_4021.HEIC')).toEqual({ caption: '', score: null })
  })
  it('names an event in plain letters and keeps names apart', () => {
    expect(eventSlug('2026-09-25', 'Tết Trung Thu Đêm Hội')).toBe('2026-09-25-tet-trung-thu-dem-hoi')
    expect(eventSlug('2026-09-25', 'Fair', ['2026-09-25-fair'])).toBe('2026-09-25-fair-2')
  })
  it('turns the year in August', () => { expect(['2026-07-31', '2026-08-01', '2027-05-01'].map(schoolYearOf)).toEqual(['2025-26', '2026-27', '2026-27']) })
  it('takes pictures only', () => { expect([{ type: '', name: 'a.HEIC' }, { type: 'image/png', name: 'a' }, { type: 'video/mp4', name: 'a.mp4' }, { type: '', name: 'folder' }].map(isPictureFile)).toEqual([true, true, false, false]) })
  it('dates an event made before 7 am with the day it is in Vietnam', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-21T23:30:00Z'), toFake: ['Date'] }) // 06:30 on 22 December
    const ev = await createEvent({ name: 'Early', date: '2026-12-22', by: 'Test Staff' })
    expect(ev.notes.made_in_tab.on).toBe('2026-12-22')
  })
  it('keeps one Other photos album a year', async () => {
    const a = await otherAlbum({ by: 'Test Staff', date: '2026-12-22' })
    expect((await otherAlbum({ date: '2027-05-01' })).id).toBe(a.id)
    expect((await otherAlbum({ date: '2027-08-20' })).id).not.toBe(a.id)
  })
})

describe('posts', () => {
  const later = () => new Date(Date.now() + 3600000).toISOString()
  it('say where they stand', async () => {
    expect(postState(await createLoosePost({ photoIds: ['x'] }))).toBe('draft')
    expect(postState({ status: 'posted', facebook: { post_id: '1', scheduled_for: later() } })).toBe('scheduled')
    expect(postState({ status: 'posted', facebook: { post_id: '1', scheduled_for: '2026-12-01T00:00:00Z' } })).toBe('posted')
    expect(isScheduled({ facebook: null })).toBe(false)
  })
  it('come back from Deleted posts as they were, so one already out is not posted again', () => {
    const out = { id: '1', status: 'dropped', posted_at: '2026-12-01T03:00:00Z', posted_by: 'Test Staff', facebook: { post_id: 'fb1' } }
    expect(postState({ ...out, ...restored(out) })).toBe('posted')
    expect(postState({ ...out, facebook: null, ...restored({ ...out, facebook: null }) })).toBe('posted')
    const draft = { id: '2', status: 'dropped', posted_at: null }
    expect(postState({ ...draft, ...restored(draft) })).toBe('draft')
  })
})

describe('looks still to make', () => {
  it('are for listed photos as taken, and none once the event is finished', () => {
    const photos = [{ files: { original: 'a' } }, { files: { original: 'a', A: 'b' } }, { files: { original: 'a' }, listed: false }, { files: { web: 'x' } }]
    expect(needsLooks(event, photos)).toHaveLength(1)
    expect(needsLooks({ notes: { finished: {} } }, photos)).toHaveLength(0)
  })
})

describe('website numbers', () => {
  it('put an hour in its day in Vietnam', () => {
    const days = byDay({ since: '2026-12-20T17:00:00.000Z', until: '2026-12-22T03:00:00.000Z', hours: [{ t: '2026-12-21T16:00:00Z', views: 2, visits: 1 }, { t: '2026-12-21T17:00:00Z', views: 5, visits: 3 }] })
    expect(days).toEqual([{ date: '2026-12-21', views: 2, visits: 1 }, { date: '2026-12-22', views: 5, visits: 3 }])
  })
  it('a badly written address does not break the page', () => {
    expect(pageName('/100%/', 'Home')).toEqual({ name: '100%', vi: false })
    expect(vietnameseShare([{ key: '/vi/%E0%A4%A/', views: 1 }, { key: '/', views: 1 }])).toBe(50)
    expect(pageName('/vi/learning/early-years/', 'Home')).toEqual({ name: 'Learning › Early years', vi: true })
  })
  it('are not compared with days before the counter was on the website', () => {
    const stretch = (since, days) => ({ since, days })
    expect(comparable(stretch('2026-12-15T17:00:00.000Z', 7))).toBe(true)
    expect(comparable(stretch('2026-11-03T17:00:00.000Z', 90))).toBe(false)
  })
  it('add up the sources and leave out our own pages', () => {
    expect(sources([{ key: 'm.facebook.com', visits: 2 }, { key: 'l.facebook.com', visits: 3 }, { key: 'pra.edu.vn', visits: 9 }, { key: '', visits: 4 }], 'pra.edu.vn', 'Direct')).toEqual([{ name: 'Facebook', visits: 5 }, { name: 'Direct', visits: 4 }])
    expect([change(15, 10), change(5, 0)]).toEqual([50, null])
  })
})
