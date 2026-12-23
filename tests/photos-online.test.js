// The Photos tab against a make-believe Supabase: a small in-memory database, file store and
// facebook-post function. Nothing here reaches the network. Names are made up.
import { beforeEach, describe, expect, it, vi } from 'vitest'

const world = vi.hoisted(() => ({
  tables: {}, files: new Map(), calls: [], refuseUpload: null, refuseRemove: null, invoke: null,
}))

vi.mock('../src/lib/supabaseClient.js', () => {
  const copy = (x) => JSON.parse(JSON.stringify(x))
  const rowsOf = (t) => (world.tables[t] ||= [])
  class Query {
    constructor(table) { this.t = table; this.tests = []; this.op = 'read'; this.one = false }
    select() { return this }
    order() { return this }
    range(a, b) { this.span = [a, b]; return this }
    eq(k, v) { this.tests.push((r) => r[k] === v); return this }
    in(k, v) { this.tests.push((r) => v.includes(r[k])); return this }
    single() { this.one = true; return this }
    maybeSingle() { this.one = true; return this }
    upsert(rows) { this.op = 'upsert'; this.rows = Array.isArray(rows) ? rows : [rows]; return this }
    update(fields) { this.op = 'update'; this.fields = fields; return this }
    delete() { this.op = 'delete'; return this }
    run() {
      const all = rowsOf(this.t)
      const hit = (r) => this.tests.every((f) => f(r))
      if (this.op === 'upsert') {
        const out = []
        for (const r of this.rows) {
          if (this.t === 'adm_event_photos' && all.some((x) => x.id !== r.id && x.event_id === r.event_id && x.code === r.code)) {
            return { data: null, error: { message: 'duplicate key value violates unique constraint "adm_event_photos_event_id_code_key"' } }
          }
          const i = all.findIndex((x) => x.id === r.id)
          if (i >= 0) all[i] = { ...all[i], ...copy(r) }; else all.push(copy(r))
          out.push(copy(all.find((x) => x.id === r.id)))
        }
        return { data: this.one ? out[0] : out, error: null }
      }
      let out = all.filter(hit)
      if (this.op === 'update') out.forEach((r) => Object.assign(r, copy(this.fields)))
      if (this.op === 'delete') {
        world.tables[this.t] = all.filter((r) => !hit(r))
        if (this.t === 'adm_photo_events') for (const t of ['adm_event_photos', 'adm_event_posts']) world.tables[t] = rowsOf(t).filter((r) => !out.some((e) => e.id === r.event_id))
      }
      if (this.span) out = out.slice(this.span[0], this.span[1] + 1)
      out = copy(out)
      return { data: this.one ? out[0] || null : out, error: null }
    }
    then(ok, no) { return new Promise((r) => { setTimeout(r, 1) }).then(() => this.run()).then(ok, no) }
  }
  const bucket = {
    async upload(key, blob) {
      if (world.refuseUpload?.(key)) return { data: null, error: { message: 'The connection dropped' } }
      world.files.set(key, await blob.text())
      return { data: { path: key }, error: null }
    },
    async remove(keys) {
      if (world.refuseRemove?.(keys)) return { data: null, error: { message: 'The connection dropped' } }
      keys.forEach((k) => world.files.delete(k))
      return { data: [], error: null }
    },
    async list(folder, { limit = 100, offset = 0 } = {}) {
      const names = [...world.files.keys()].filter((k) => k.startsWith(`${folder}/`)).map((k) => ({ name: k.slice(folder.length + 1), id: k, metadata: { size: new Blob([world.files.get(k)]).size } }))
      return { data: names.slice(offset, offset + limit), error: null }
    },
    async createSignedUrls(keys) { return { data: keys.map((path) => ({ path, signedUrl: `https://signed.test/${path}` })), error: null } },
  }
  return {
    hasSupabase: true,
    supabase: {
      from: (t) => new Query(t),
      storage: { from: () => bucket },
      functions: { invoke: async (name, { body }) => { world.calls.push(body); return world.invoke(body) } },
    },
  }
})

const { db } = await import('../src/lib/db.js')
const { addPictures } = await import('../src/lib/addPhotos.js')
const { finishEvent, freshPhotos, moveToWebsite, removeEvent, removePhoto, stillPublic } = await import('../src/lib/eventPhotos.js')
const { planUpload, runUpload } = await import('../src/lib/eventUpload.js')
const { postToFacebook, pullScheduled, scheduledWith, takeOffFacebook } = await import('../src/lib/facebook.js')
const { askClaude, markFinished } = await import('../src/lib/photoRoutine.js')

const HOUR = 3600 * 1000
const soon = () => new Date(Date.now() + 5 * HOUR).toISOString()
const photosNow = () => world.tables.adm_event_photos || []
const put = (table, ...rows) => { (world.tables[table] ||= []).push(...rows) }
const event = { id: 'ev1', slug: '2026-12-11-winter-fair', name: 'Winter Fair', event_date: '2026-12-11', school_year: '2026-27', notes: {} }
const looks = (code, names = ['original', 'A', 'B', 'C']) => Object.fromEntries(names.flatMap((l) => [[l, `${event.slug}/${code}-${l}.jpg`], [`${l}_thumb`, `${event.slug}/${code}-${l}_thumb.jpg`]]))
const storeAll = (files, text = 'x') => Object.values(files).forEach((k) => world.files.set(k, text))
const picture = (name, extra = {}) => ({ name, size: 1000 + name.length, read: async () => new Blob([name]), ...extra })

let openBitmaps = 0
beforeEach(() => {
  Object.assign(world, { tables: {}, files: new Map(), calls: [], refuseUpload: null, refuseRemove: null, invoke: null })
  put('adm_photo_events', { ...event })
  openBitmaps = 0
  globalThis.createImageBitmap = async (blob) => { openBitmaps++; return { width: 4000, height: 3000, text: await blob.text(), close() { openBitmaps-- } } }
  globalThis.document = {
    createElement: () => {
      let text = ''
      return { getContext: () => ({ drawImage: (img) => { text = img.text ?? 'picture' } }), toBlob: (done) => done(new Blob([text])) }
    },
  }
  // A picture on the public website loads when its address is in `live`.
  world.live = new Set()
  globalThis.Image = class { naturalWidth = 1440; naturalHeight = 1800; set src(url) { const at = url.split('?')[0]; const ok = at.startsWith('https://signed.test/') || world.live.has(at); this.naturalWidth = ok ? 1440 : 0; setTimeout(() => (ok ? this.onload : this.onerror)(), 0) } }
  world.online = true
  globalThis.fetch = async () => { if (!world.online) throw new TypeError('Failed to fetch'); return {} }
})

describe('adding photos to an album', () => {
  it('two people adding at once never put one picture under the other’s record', async () => {
    const job = (who) => addPictures({ event, items: Array.from({ length: 6 }, (_, i) => picture(`${who}${i}.jpg`)) })
    const [a, b] = await Promise.all([job('ann'), job('binh')])
    expect([...a.failed, ...b.failed]).toEqual([])
    expect(photosNow()).toHaveLength(12)
    expect(new Set(photosNow().map((p) => p.code)).size).toBe(12)
    for (const p of photosNow()) expect(world.files.get(p.files.original)).toBe(p.original_name)
  })

  it('keeps the photos already in when Google’s sign-in ends half way, and leaves no file without a record', async () => {
    const lost = new Error('signin')
    const items = [picture('one.jpg'), picture('two.jpg'), picture('three.jpg', { read: async () => { throw lost } }), picture('four.jpg')]
    const out = await addPictures({ event, items, atOnce: 1, stop: (e) => e === lost })
    expect(out.stopped).toBe(lost)
    expect(out.added.map((p) => p.original_name)).toEqual(['one.jpg', 'two.jpg'])
    expect(photosNow()).toHaveLength(2)
    expect([...world.files.keys()].sort()).toEqual(photosNow().flatMap((p) => Object.values(p.files)).sort())
    expect(openBitmaps).toBe(0)
  })

  it('leaves nothing in storage for a photo whose thumbnail could not be sent', async () => {
    world.refuseUpload = (key) => /_thumb/.test(key)
    const out = await addPictures({ event, items: [picture('one.jpg')] })
    expect(out.failed).toHaveLength(1)
    expect(world.files.size).toBe(0)
    expect(photosNow()).toHaveLength(0)
  })

  it('does not bring in a second time what someone else has just brought in from the same folder', async () => {
    const items = [picture('IMG_1.HEIC', { tags: { drive_id: 'd1' } }), picture('IMG_2.HEIC', { tags: { drive_id: 'd2' } })]
    await addPictures({ event, items })
    const again = await addPictures({ event, items: [...items, picture('IMG_3.HEIC', { tags: { drive_id: 'd3' } })] })
    expect(photosNow()).toHaveLength(3)
    expect(again).toMatchObject({ already: 2 })
    expect(again.added.map((p) => p.original_name)).toEqual(['IMG_3.HEIC'])
  })

  it('new photos are never signed off, and the first is the cover', async () => {
    const out = await addPictures({ event, items: [picture('one.jpg'), picture('two.jpg')] })
    expect(photosNow().every((p) => p.cleared === false && p.listed === true)).toBe(true)
    expect(photosNow().filter((p) => p.hero).map((p) => p.original_name)).toEqual(['one.jpg'])
    expect(out.added.map((p) => p.hero)).toEqual([true, false])
  })
})

describe('the laptop’s package and photos added in the tab', () => {
  const bundle = (codes) => ({
    event: { slug: event.slug, name: event.name, event_date: event.event_date, school_year: '2026-27', status: 'ready', notes: {} },
    photos: codes.map((code, i) => ({ code, seq: i + 1, title: code, caption: '', look: 'B', files: { original: `${event.slug}/${code}-original.jpg` }, original_name: `lib-${code}.jpg` })),
    posts: [],
  })
  const send = (b) => runUpload({ bundle: b, uploads: b.photos.map((p) => ({ key: p.files.original, file: new Blob([`library ${p.code}`]) })) })

  it('refuses a package whose numbers belong to other photos, so a sign-off cannot move to another picture', async () => {
    put('adm_event_photos', { id: 'x', event_id: 'ev1', code: 'p0001', cleared: true, listed: true, original_name: 'IMG_9.HEIC', tags: { drive_id: 'd9' }, files: looks('p0001', ['original']) })
    storeAll(looks('p0001', ['original']), 'IMG_9.HEIC')
    await expect(planUpload(bundle(['p0001', 'p0002']))).rejects.toThrow(/p0001/)
    await expect(send(bundle(['p0001', 'p0002']))).rejects.toThrow(/p0001/)
    expect(photosNow()).toHaveLength(1)
    expect(world.files.get(`${event.slug}/p0001-original.jpg`)).toBe('IMG_9.HEIC')
  })

  it('photos added in the tab are numbered where the laptop’s library never reaches', async () => {
    await addPictures({ event, items: [picture('one.jpg')] })
    await send(bundle(['p0001', 'p0002']))
    expect(photosNow()).toHaveLength(3)
    expect(photosNow().filter((p) => p.original_name === 'one.jpg')).toHaveLength(1)
  })

  it('a second upload of the same package keeps the sign-off and the chosen look', async () => {
    await send(bundle(['p0001']))
    Object.assign(photosNow()[0], { cleared: true, cleared_by: 'Test Staff', look: 'original', title: 'Changed here' })
    await send(bundle(['p0001']))
    expect(photosNow()[0]).toMatchObject({ cleared: true, cleared_by: 'Test Staff', look: 'original', title: 'Changed here' })
  })

  // The laptop makes an unchanged photo again to the same size, so a new crop shows as another size.
  const recropped = (codes, again) => { const b = bundle(codes); return { bundle: b, uploads: b.photos.map((p) => ({ key: p.files.original, file: new Blob([`library ${p.code}${again.includes(p.code) ? ' cut closer' : ''}`]) })) } }
  const check = (...codes) => photosNow().filter((p) => codes.includes(p.code)).forEach((p) => Object.assign(p, { cleared: true, cleared_by: 'Test Staff', cleared_on: '2026-12-12' }))

  it('takes the check off a photo that was cropped again, and only that one', async () => {
    await send(bundle(['p0001', 'p0002', 'p0003']))
    check('p0001', 'p0002')
    Object.assign(photosNow()[0], { website: { want: true, slug: 'winter-fair-2026-a' } })
    const next = recropped(['p0001', 'p0002', 'p0003'], ['p0001', 'p0003'])
    expect((await planUpload(next.bundle, next.uploads)).recheck.map((r) => r.code)).toEqual(['p0001']) // p0003 was never checked
    expect(photosNow()[0].cleared).toBe(true) // looking changes nothing
    expect((await runUpload(next)).rechecked).toEqual(['p0001'])
    expect(photosNow()[0]).toMatchObject({ cleared: false, cleared_by: null, cleared_on: null, website: { want: false } })
    expect(photosNow()[1]).toMatchObject({ cleared: true, cleared_by: 'Test Staff' })
  })

  it('an upload that stops half way leaves no check on the new picture, and the next try does not bring it back', async () => {
    await send(bundle(['p0001', 'p0002']))
    check('p0001', 'p0002')
    const next = recropped(['p0001', 'p0002'], ['p0001'])
    world.refuseUpload = (key) => /p0002/.test(key)
    await expect(runUpload(next)).rejects.toThrow(/were not sent/)
    expect(world.files.get(`${event.slug}/p0001-original.jpg`)).toMatch(/cut closer/)
    expect(photosNow()[0].cleared).toBe(false)
    world.refuseUpload = null
    await runUpload(next)
    expect(photosNow().map((p) => p.cleared)).toEqual([false, true])
  })

  it('leaves the check on a photo that lives on the website: its picture there does not change', async () => {
    await send(bundle(['p0001']))
    check('p0001')
    Object.assign(photosNow()[0], { files: { web: 'winter-fair-2026-a', sizes: [480] }, website: { want: true, slug: 'winter-fair-2026-a' } })
    expect((await runUpload(recropped(['p0001'], ['p0001']))).rechecked).toEqual([])
    expect(photosNow()[0]).toMatchObject({ cleared: true, files: { web: 'winter-fair-2026-a' } })
  })

  it('delisting what has left the album leaves out the photos added in the tab', async () => {
    await send(bundle(['p0001', 'p0002']))
    await addPictures({ event, items: [picture('one.jpg')] })
    put('adm_event_photos', { id: 'old', event_id: 'ev1', code: 'p0009', listed: true, tags: { drive_id: 'd9' }, files: {} }) // added before the numbers were kept apart
    const next = bundle(['p0001'])
    expect((await planUpload(next, [])).delist.map((r) => r.code)).toEqual(['p0002'])
    const out = await runUpload({ bundle: next, uploads: next.photos.map((p) => ({ key: p.files.original, file: new Blob([`library ${p.code}`]) })), delistMissing: true })
    expect(out.delisted).toEqual(['p0002'])
    expect(photosNow().filter((p) => p.listed === false).map((p) => p.code)).toEqual(['p0002'])
  })
})

describe('storage', () => {
  it('Finish event keeps the look chosen now, not the one chosen when the page was opened', async () => {
    const files = looks('p0001')
    storeAll(files)
    put('adm_event_photos', { id: 'x', event_id: 'ev1', code: 'p0001', look: 'B', files })
    const asOpened = structuredClone(photosNow())
    photosNow()[0].look = 'C' // changed on another computer
    const out = await finishEvent(asOpened)
    expect(out.photos[0].look).toBe('C')
    expect([...world.files.keys()].sort()).toEqual([files.C, files.C_thumb].sort())
  })

  it('Finish event can be run again when the files could not be deleted', async () => {
    const files = looks('p0001')
    storeAll(files)
    put('adm_event_photos', { id: 'x', event_id: 'ev1', code: 'p0001', look: 'B', files })
    world.refuseRemove = () => true
    await expect(finishEvent(structuredClone(photosNow()))).rejects.toThrow()
    world.refuseRemove = null
    await finishEvent(structuredClone(photosNow()))
    expect(world.files.size).toBe(2)
  })

  it('Remove event leaves no file behind, whatever was added since the page was opened', async () => {
    const files = looks('p0001', ['original'])
    storeAll(files)
    put('adm_event_photos', { id: 'x', event_id: 'ev1', code: 'p0001', look: 'original', files })
    const asOpened = structuredClone(photosNow())
    photosNow()[0].files = looks('p0001') // the photo routine made A, B and C
    storeAll(looks('p0001'))
    world.files.set(`${event.slug}/p0099-original.jpg`, 'sent by an upload that stopped')
    world.files.set('2026-12-12-other-event/p0001-original.jpg', 'another event')
    await removeEvent(event, asOpened)
    expect([...world.files.keys()]).toEqual(['2026-12-12-other-event/p0001-original.jpg'])
    expect(world.tables.adm_photo_events).toHaveLength(0)
  })

  it('Remove photo takes the looks made since the page was opened', async () => {
    put('adm_event_photos', { id: 'x', event_id: 'ev1', code: 'p0001', look: 'original', files: looks('p0001', ['original']) })
    const asOpened = structuredClone(photosNow()[0])
    photosNow()[0].files = looks('p0001')
    storeAll(looks('p0001'))
    await removePhoto(asOpened)
    expect(world.files.size).toBe(0)
  })

  it('a photo moves to the website only when it is still signed off', async () => {
    const files = looks('p0001', ['B'])
    storeAll(files)
    const website = { want: true, slug: 'winter-fair-2026-a' }
    put('adm_event_photos', { id: 'x', event_id: 'ev1', code: 'p0001', look: 'B', files, width: 1600, listed: true, cleared: true, website })
    const asOpened = structuredClone(photosNow())
    ;[480, 960, 1600].forEach((w) => world.live.add(`https://pra.edu.vn/assets/img/photos/winter-fair-2026-a-${w}.webp`))
    photosNow()[0].cleared = false // unticked on another computer
    expect((await moveToWebsite(asOpened)).moved).toBe(0)
    photosNow()[0].cleared = true
    expect((await moveToWebsite(asOpened)).moved).toBe(1)
    expect(world.files.size).toBe(0)
  })

  it('does not take the website for empty when it cannot be reached', async () => {
    const photo = { id: 'x', width: 1600, website: { want: false, slug: 'winter-fair-2026-a' }, files: {} }
    expect(await stillPublic([photo])).toEqual([])
    world.online = false
    await expect(stillPublic([photo])).rejects.toThrow(/could not be reached/)
  })
})

describe('Facebook', () => {
  const post = (extra = {}) => ({ id: 'po1', event_id: 'ev1', kind: 'recap', seq: 1, status: 'draft', caption: 'Hello', photo_codes: ['p0001'], shape: '4:5', facebook: null, ...extra })
  const scheduled = (extra = {}) => post({ status: 'posted', posted_at: soon(), facebook: { post_id: 'fb1', scheduled_for: soon() }, ...extra })
  const free = { facebook: null, status: 'draft', posted_at: null, posted_by: null }
  const cancels = () => world.calls.filter((c) => c.action === 'cancel').map((c) => c.post_id)

  it('deleting a post finds a schedule made on another computer after the page was opened', async () => {
    put('adm_event_posts', scheduled())
    world.invoke = () => ({ data: { ...free, saved: true }, error: null })
    expect(await takeOffFacebook(post(), () => true)).toMatchObject({ off: true })
    expect(cancels()).toEqual(['po1'])
    expect(await takeOffFacebook(post(), () => false)).toBe(null)
  })

  it('finds the scheduled posts that carry a photo, by code in its own event and by id in a loose post', async () => {
    put('adm_event_posts', scheduled(), scheduled({ id: 'po2', event_id: 'ev2' }), scheduled({ id: 'po3', event_id: null, photo_codes: ['photo-1'] }), post({ id: 'po4' }))
    const found = await scheduledWith([{ id: 'photo-1', event_id: 'ev1', code: 'p0001' }])
    expect(found.map((p) => p.id)).toEqual(['po1', 'po3'])
  })

  it('takes those posts off Facebook, and writes the record when the function could not', async () => {
    put('adm_event_posts', scheduled())
    world.invoke = () => ({ data: { ...free, saved: false, save_error: 'x' }, error: null })
    const off = []
    await pullScheduled([{ id: 'photo-1', event_id: 'ev1', code: 'p0001' }], () => true, (p, fields) => off.push([p.id, fields.status]))
    expect(off).toEqual([['po1', 'draft']])
    expect(world.tables.adm_event_posts[0]).toMatchObject(free)
  })

  it('a dropped connection while posting is not reported as "not deployed"', async () => {
    const photo = { id: 'photo-1', event_id: 'ev1', code: 'p0001', look: 'B', files: looks('p0001', ['B']), width: 1440, height: 1800 }
    const gone = { data: null, error: { name: 'FunctionsFetchError', message: 'Failed to send a request to the Edge Function', context: new TypeError('Failed to fetch') } }
    world.invoke = (body) => (body.action === 'publish' ? gone : { data: { id: 'm1' }, error: null })
    await expect(postToFacebook(post(), [photo])).rejects.toThrow(/may be on the Page/)
  })

  it('photos are read again before they leave by hand', async () => {
    put('adm_event_photos', { id: 'a', event_id: 'ev1', code: 'p0001', cleared: false }, { id: 'b', event_id: 'ev1', code: 'p0002', cleared: true })
    const now = await freshPhotos([{ id: 'b', event_id: 'ev1' }, { id: 'a', event_id: 'ev1', cleared: true }, { id: 'gone', event_id: 'ev1' }])
    expect(now.map((p) => [p.id, p.cleared])).toEqual([['b', true], ['a', false]])
  })
})

describe('the photo routine', () => {
  it('finishing an event takes back a request for looks, and keeps what the routine wrote since', async () => {
    Object.assign(world.tables.adm_photo_events[0], { notes: { looks: { asked_on: '2026-12-11T03:00:00Z' }, claude: { summary: 'New' } } })
    const { notes } = await markFinished({ ...event, notes: { claude: { summary: 'Old' } } }, { by: 'Test Staff', removed: 6 })
    expect(notes.looks?.asked_on).toBeUndefined()
    expect(notes.claude.summary).toBe('New')
    expect(notes.finished).toMatchObject({ by: 'Test Staff', removed: 6 })
  })

  it('asking Claude does not restart an event Claude is already working on', async () => {
    Object.assign(world.tables.adm_photo_events[0], { status: 'working', notes: { claude: { started_on: 'x' } } })
    await expect(askClaude(event, { by: 'Test Staff' })).rejects.toThrow(/already started/)
    expect((await db.photoEvents.get('ev1')).status).toBe('working')
  })
})
