// The facebook-post function (supabase/functions/facebook-post), run here with a make-believe
// Facebook and database. It is the last gate before a photo of a child is public.
import { Buffer } from 'node:buffer'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { beforeEach, describe, expect, it } from 'vitest'

const file = readFileSync(new URL('../supabase/functions/facebook-post/index.ts', import.meta.url), 'utf8')
const code = stripTypeScriptTypes(file.replace(/^import \{ createClient \}.*$/m, 'const { createClient } = globalThis.__fb'), { mode: 'transform' })

let serve
let posts
let photos
let graph // answers for Facebook: (path, init) => { status, body } or throws
let asked
const user = { app_metadata: { role: 'admin' } }

class Query {
  constructor(rows) { this.rows = rows; this.tests = [] }
  select() { return this }
  eq(k, v) { this.tests.push((r) => r[k] === v); return this }
  in(k, v) { this.tests.push((r) => v.includes(r[k])); return this }
  is() { this.tests.push((r) => !r.facebook?.post_id); return this }
  or() { this.tests.push((r) => !r.facebook?.sending_at || Date.parse(r.facebook.sending_at) < Date.now() - 300000); return this }
  update(f) { this.fields = f; return this }
  maybeSingle() { this.one = true; return this }
  then(ok, no) {
    const hit = this.rows.filter((r) => this.tests.every((t) => t(r)))
    if (this.fields) hit.forEach((r) => Object.assign(r, structuredClone(this.fields)))
    const data = structuredClone(hit)
    return Promise.resolve({ data: this.one ? data[0] || null : data, error: null }).then(ok, no)
  }
}

globalThis.__fb = { createClient: () => ({ auth: { getUser: async () => ({ data: { user } }) }, from: (t) => new Query(t === 'adm_event_posts' ? posts : photos) }) }
globalThis.Deno = { env: { get: (k) => ({ FB_PAGE_ID: 'page', FB_TOKEN: 'secret-key', SUPABASE_URL: 'https://db.test' })[k] }, serve: (fn) => { serve = fn } }
await import(/* @vite-ignore */ `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`)

beforeEach(() => {
  user.app_metadata.role = 'admin'
  posts = [{ id: 'po1', event_id: 'ev1', caption: 'Hello', photo_codes: ['p0001', 'p0002'], status: 'draft', facebook: null }]
  photos = [{ id: 'a', event_id: 'ev1', code: 'p0001', listed: true, cleared: true }, { id: 'b', event_id: 'ev1', code: 'p0002', listed: true, cleared: true }]
  asked = []
  graph = (path) => ({ body: /feed$/.test(path) ? { id: 'page_1' } : { name: 'Test Page', link: 'x', access_token: 'page-key', id: 'm' } })
  globalThis.fetch = async (url, init) => {
    const path = new URL(url).pathname
    asked.push(`${init?.method} ${path}`)
    const { status = 200, body } = graph(path, init)
    return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status })
  }
})
const call = async (body) => {
  const res = await serve(new Request('https://db.test/fn', { method: 'POST', headers: { Authorization: 'Bearer x', 'content-type': 'application/json' }, body: JSON.stringify(body) }))
  return { status: res.status, ...(await res.json()) }
}
const publish = (extra = {}) => call({ action: 'publish', post_id: 'po1', media: [{ code: 'p0001', id: 'm1' }, { code: 'p0002', id: 'm2' }], ...extra })
const sent = () => asked.filter((a) => /\/feed$/.test(a)).length

describe('what may reach the Page', () => {
  it('posts a checked post once', async () => {
    expect(await publish()).toMatchObject({ status: 'posted', saved: true })
    expect((await publish()).error).toMatch(/already on Facebook/)
    expect(sent()).toBe(1)
  })
  it('two clicks at the same moment post once', async () => {
    const both = await Promise.all([publish(), publish()])
    expect(sent()).toBe(1)
    expect(both.filter((r) => r.error)).toHaveLength(1)
  })
  it.each([[{ cleared: false }, /not been checked/], [{ listed: false }, /no longer in the album/]])('refuses a photo that is %o', async (change, why) => {
    Object.assign(photos[1], change)
    expect((await publish()).error).toMatch(why)
    expect(sent()).toBe(0)
  })
  it('holds a post with no event to the same rule, by the photos’ ids', async () => {
    posts[0].event_id = null; posts[0].photo_codes = ['a', 'b']; photos[1].cleared = false
    expect((await publish({ media: [{ code: 'a', id: 'm1' }, { code: 'b', id: 'm2' }] })).error).toMatch(/not been checked/)
    expect(sent()).toBe(0)
  })
  it('refuses a deleted post, one marked as posted by hand, and anyone who is not office', async () => {
    posts[0].status = 'dropped'
    expect((await publish()).error).toMatch(/deleted/)
    posts[0].status = 'posted'
    expect((await publish()).error).toMatch(/marked as posted/)
    posts[0].status = 'draft'; user.app_metadata.role = 'teacher'
    expect((await publish()).error).toMatch(/office account/)
    expect(sent()).toBe(0)
  })
})

describe('when Facebook does not answer clearly', () => {
  it.each([['the line drops', () => { throw new TypeError('error sending request for url (https://graph.facebook.com/page?access_token=secret-key)') }], ['a server error', () => ({ status: 503, body: '<html>' })], ['Facebook’s own "unknown error"', () => ({ status: 500, body: { error: { code: 1, message: 'An unknown error occurred' } } })]])('%s: the post stays claimed and is not sent twice', async (_, answer) => {
    const usual = graph
    graph = (path) => (/feed$/.test(path) ? answer() : usual(path))
    const first = await publish()
    expect(first.error).toMatch(/may be on Facebook all the same/)
    expect(first.error).not.toMatch(/secret-key/)
    graph = usual
    expect((await publish()).error).toMatch(/being sent/)
    expect(sent()).toBe(1)
  })
  it('a clear no frees the post at once', async () => {
    const usual = graph
    graph = (path) => (/feed$/.test(path) ? { status: 400, body: { error: { code: 100, message: 'Invalid parameter' } } } : usual(path))
    expect((await publish()).error).toMatch(/Invalid parameter/)
    graph = usual
    expect(await publish()).toMatchObject({ status: 'posted' })
  })
  it('never shows the Page key in an error', async () => {
    graph = () => { throw new TypeError('error sending request for url (https://graph.facebook.com/page?access_token=secret-key)') }
    expect(JSON.stringify(await call({ action: 'status' }))).not.toMatch(/secret-key/)
  })
})

describe('scheduled posts', () => {
  const at = () => Math.floor(Date.now() / 1000) + 3600
  it('go out at the moment asked for, and can be cancelled until then', async () => {
    const when = at()
    let form
    const usual = graph
    graph = (path, init) => { if (/feed$/.test(path)) form = init.body; return usual(path) }
    const out = await publish({ at: when })
    expect(form.get('scheduled_publish_time')).toBe(String(when))
    expect(form.get('published')).toBe('false')
    expect(Date.parse(out.facebook.scheduled_for)).toBe(when * 1000)
    expect(await call({ action: 'cancel', post_id: 'po1' })).toMatchObject({ status: 'draft', facebook: null })
    expect(asked.at(-1)).toMatch(/^DELETE .*page_1$/)
  })
  it('must be at least ten minutes away', async () => {
    expect((await publish({ at: Math.floor(Date.now() / 1000) + 60 })).error).toMatch(/between 10 minutes and 30 days/)
    expect(posts[0].facebook).toBe(null)
  })
})
