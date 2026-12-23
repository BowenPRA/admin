// Create login on the Teachers page: the staff-login function (supabase/functions/staff-login),
// run here with a make-believe Supabase, and the page's side of it (src/lib/staffLogin.js).
import { Buffer } from 'node:buffer'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const fake = vi.hoisted(() => ({ invoke: null, signUp: null, signUps: 0 }))
vi.mock('../src/lib/supabaseClient.js', () => ({ hasSupabase: true, supabase: { functions: { invoke: (name, opts) => fake.invoke(name, opts) } } }))
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth: { signUp: (x) => { fake.signUps++; return fake.signUp(x) } } }) }))
const { createLogin, loginSays } = await import('../src/lib/staffLogin.js')

describe('the function', () => {
  const file = readFileSync(new URL('../supabase/functions/staff-login/index.ts', import.meta.url), 'utf8')
  const code = stripTypeScriptTypes(file.replace(/^import \{ createClient \}.*$/m, 'const { createClient } = globalThis.__sl'), { mode: 'transform' })
  const SECRET = 'service-role-secret'
  let serve, user, isHead, rows, logins, logs, fail
  const query = { select: async () => (fail === 'rows' ? { data: null, error: { message: SECRET } } : { data: rows, error: null }) }
  globalThis.__sl = { createClient: (url, key) => (key === SECRET
    ? { auth: { getUser: async (jwt) => (jwt === 'good' ? { data: { user } } : { data: {}, error: { message: 'bad jwt' } }),
      admin: { createUser: async (x) => {
        if (fail === 'crash') throw new TypeError(`cannot reach https://db.test with ${SECRET} and ${x.password}`)
        if (logins.some((l) => l.email === x.email)) return { data: {}, error: { code: 'email_exists', message: 'A user with this email address has already been registered' } }
        logins.push(x)
        return { data: { user: { id: 'u' } }, error: null }
      } } } }
    : { rpc: async (fn) => ({ data: fn === 'adm_is_head' && isHead, error: null }), from: () => query }) }
  globalThis.Deno = { env: { get: (k) => ({ SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: SECRET, SUPABASE_ANON_KEY: 'anon' })[k] }, serve: (fn) => { serve = fn } }
  let ready
  const call = async (body, jwt = 'good') => {
    await (ready ||= import(/* @vite-ignore */ `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`))
    const res = await serve(new Request('https://db.test/fn', { method: 'POST', headers: { ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}), origin: 'https://current.pra.edu.vn' }, body: JSON.stringify(body) }))
    const text = await res.text()
    expect(text + logs.join()).not.toContain(SECRET)
    expect(text + logs.join()).not.toContain('temp-pass')
    expect(logs.join()).not.toContain('@')
    return { status: res.status, ...JSON.parse(text) }
  }
  const ask = (email, extra = {}, jwt) => call({ email, password: 'temp-pass-1', ...extra }, jwt)
  beforeEach(() => {
    user = { app_metadata: { role: 'admin' } }; isHead = false; logins = []; logs = []; fail = ''
    vi.spyOn(console, 'log').mockImplementation((...a) => { logs.push(a.join(' ')) })
    rows = [{ email: 'New_One@pra-test.invalid', name: 'New One', role: 'teacher', active: true }, { email: 'left@pra-test.invalid', name: 'Left', role: 'teacher', active: false },
      { email: 'boss@pra-test.invalid', name: 'Boss', role: 'head', active: true }, { email: 'no-login:chien', name: 'No Login', role: 'teacher', active: true }]
  })

  it('makes a teacher\'s login, role "teacher" whatever is asked for', async () => {
    const r = await ask(' new_one@pra-test.invalid ', { role: 'super_admin', app_metadata: { role: 'super_admin' }, name: 'Someone else' })
    expect(r).toEqual({ status: 200, email: 'new_one@pra-test.invalid', name: 'New One' })
    expect(logins).toEqual([{ email: 'new_one@pra-test.invalid', password: 'temp-pass-1', email_confirm: true, app_metadata: { role: 'teacher' }, user_metadata: { name: 'New One' } }])
  })
  it('answers only an office account or a head teacher', async () => {
    expect((await ask('new_one@pra-test.invalid', {}, '')).status).toBe(401)
    expect((await ask('new_one@pra-test.invalid', {}, 'forged')).status).toBe(401)
    for (const role of ['teacher', 'student', 'triage', 'photos', 'newsletter', undefined]) {
      user = { app_metadata: { role }, user_metadata: { role: 'admin' } }
      expect([role, (await ask('new_one@pra-test.invalid')).status]).toEqual([role, 403])
    }
    expect(logins).toEqual([])
    isHead = true // a head teacher by their Teachers row: they can open the page
    expect((await ask('new_one@pra-test.invalid')).status).toBe(200)
    for (const role of ['super_admin', 'head', 'admin']) {
      logins = []; isHead = false; user = { app_metadata: { role } }
      expect([role, (await ask('new_one@pra-test.invalid')).status]).toEqual([role, 200])
    }
  })
  it('only for an active teacher on the page, never one marked Head teacher', async () => {
    rows.push({ email: 'child@learn.pra.edu.vn', name: 'x', role: 'teacher', active: true })
    for (const e of ['left@pra-test.invalid', 'stranger@pra-test.invalid', 'newXone@pra-test.invalid', 'child@learn.pra.edu.vn']) expect([e, (await ask(e)).code]).toEqual([e, 'not_listed'])
    expect((await ask('no-login:chien')).code).toBe('email')
    expect(await ask('boss@pra-test.invalid')).toMatchObject({ status: 403, code: 'head_row' })
    expect((await ask('new_one@pra-test.invalid', { password: 'short' })).code).toBe('password')
    expect((await ask('new_one@pra-test.invalid', { password: ['temp-pass'] })).code).toBe('password')
    expect(logins).toEqual([])
  })
  it('leaves a login that exists alone, and keeps an unexpected error to itself', async () => {
    logins = [{ email: 'new_one@pra-test.invalid', password: 'theirs' }]
    expect(await ask('new_one@pra-test.invalid')).toMatchObject({ status: 409, code: 'exists' })
    expect(logins).toEqual([{ email: 'new_one@pra-test.invalid', password: 'theirs' }])
    for (fail of ['crash', 'rows']) { logins = []; expect(await ask('new_one@pra-test.invalid')).toMatchObject({ status: 500, code: 'failed' }) }
  })
})

describe('the page', () => {
  const who = { email: ' New@PRA-test.invalid ', password: 'temp-pass-1', name: 'New' }
  const http = (status, body) => ({ data: null, error: { name: 'FunctionsHttpError', message: 'non-2xx', context: { status, json: async () => body } } })
  const en = (a) => a
  const vn = (a, b) => b
  beforeEach(() => { fake.signUps = 0; fake.signUp = async () => ({ data: { user: { identities: [{}] }, session: {} }, error: null }) })

  it('asks the function, and does not sign up as well', async () => {
    fake.invoke = vi.fn(async () => ({ data: {}, error: null }))
    expect(await createLogin(who)).toEqual({ result: 'made' })
    expect(fake.invoke).toHaveBeenCalledWith('staff-login', { body: { email: 'new@pra-test.invalid', password: 'temp-pass-1' } })
    expect(fake.signUps).toBe(0)
  })
  it('a refusal is final: it never tries the open sign-up instead', async () => {
    for (const [status, code] of [[403, 'head_row'], [409, 'not_listed'], [409, 'exists'], [401, 'not_allowed'], [500, 'failed']]) {
      fake.invoke = async () => http(status, { error: 'No.', code })
      expect((await createLogin(who)).result).toBe(code)
    }
    fake.invoke = async () => http(401, { code: 401, message: 'Invalid JWT' })
    expect((await createLogin(who)).error).toContain('Verify JWT')
    expect(fake.signUps).toBe(0)
  })
  it('works as before while the function is not deployed', async () => {
    fake.invoke = async () => http(404, { code: 'NOT_FOUND', message: 'Requested function was not found' })
    expect(await createLogin(who)).toEqual({ result: 'made' })
    fake.invoke = async () => ({ data: null, error: { name: 'FunctionsFetchError', message: 'Failed to send', context: new TypeError('Failed to fetch') } })
    expect(await createLogin(who)).toEqual({ result: 'made' })
    expect(fake.signUps).toBe(2)
    fake.signUp = async () => ({ data: { user: { identities: [] }, session: null }, error: null })
    expect((await createLogin(who)).result).toBe('exists')
    // Sign-up closed and the function not answering: it says which of the two to look at.
    fake.signUp = async () => ({ data: {}, error: { code: 'signup_disabled', message: 'Signups not allowed for this instance' } })
    expect((await createLogin(who)).result).toBe('unreachable')
  })
  it('says it in both languages, with the words filled in', () => {
    expect(loginSays({ result: 'made' }, { name: '$& Mai', email: 'mai@pra-test.invalid' }, en)).toBe('Login created. $& Mai can sign in with mai@pra-test.invalid and the temporary password, then change it from the menu.')
    expect(loginSays({ result: 'exists' }, {}, vn)).toContain('đã có tài khoản')
    expect(loginSays({ result: 'odd', error: 'Boom' }, {}, en)).toBe('Could not create the login: Boom')
  })
})
