// Makes a login for a teacher: "Create login" on the Teachers page of The Current. A login can
// be made without open sign-up only with the service role, which must never reach a browser, so
// it is done here. With this function in place, sign-up can be closed in Supabase (README.md).
//
// What it will do, and nothing else:
//   - only for someone signed in with an office account (super_admin, head, admin) or as a head
//     teacher on the Teachers page: checked here, not on the page;
//   - only for an address on an active row of the Teachers page that is not marked Head teacher;
//   - the login's role is always "teacher". What the teacher may open is still decided by their
//     row, by the database;
//   - a login that exists already is left exactly as it is: no new password, no new role.
//
// POST { email, password }  ->  { email, name }
// Anything refused  ->  { error, code }: src/lib/staffLogin.js has the words the page shows for a code.
//
// The password is the temporary one typed on the page. It is not returned and not logged; the log
// holds outcomes only, never an address. Secrets: none of its own. SUPABASE_URL,
// SUPABASE_SERVICE_ROLE_KEY and SUPABASE_ANON_KEY are given to every function by Supabase.

import { createClient } from 'npm:@supabase/supabase-js@2'

const OFFICE = ['super_admin', 'head', 'admin'] // adm_is_staff() in supabase/updates-2026-09-15.sql
const MIN_PASSWORD = 6
const MAX_PASSWORD = 72 // Supabase refuses a longer one
const ORIGINS = ['https://current.pra.edu.vn', 'http://localhost:5178']
const corsFor = (origin: string) => ({
  'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  Vary: 'Origin',
})

class Problem extends Error {
  code: string
  status: number
  constructor(code: string, message: string, status = 400) { super(message); this.code = code; this.status = status }
}

type Row = { email: string | null, name: string | null, role: string | null, active: boolean | null }

Deno.serve(async (req) => {
  const cors = corsFor(req.headers.get('origin') || '')
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    if (req.method !== 'POST') throw new Problem('failed', 'Use POST.', 405)
    const url = Deno.env.get('SUPABASE_URL')!
    const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
    if (!jwt) throw new Problem('not_allowed', 'Sign in first.', 401)

    // 1. Who is asking. Their role is read from Supabase now, not from what the request says.
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data: who, error: whoError } = await admin.auth.getUser(jwt)
    if (whoError || !who?.user) throw new Problem('not_allowed', 'Sign in first.', 401)
    // The caller's own client: the database answers as it would to them.
    const anonKey = req.headers.get('apikey') || Deno.env.get('SUPABASE_ANON_KEY') || ''
    const caller = createClient(url, anonKey, { global: { headers: { Authorization: `Bearer ${jwt}` } }, auth: { persistSession: false } })
    if (!OFFICE.includes(who.user.app_metadata?.role)) {
      const { data: head, error } = await caller.rpc('adm_is_head')
      if (error) throw new Problem('failed', 'Your account could not be checked. Try again.', 500)
      if (head !== true) throw new Problem('not_allowed', 'Only an office account or a head teacher can create a login.', 403)
    }

    // 2. For whom.
    const body = await req.json().catch(() => null)
    const email = String(body?.email ?? '').trim().toLowerCase()
    const password = typeof body?.password === 'string' ? body.password : ''
    if (!/^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$/.test(email)) throw new Problem('email', 'Give the teacher\'s sign-in email.')
    if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) throw new Problem('password', `The temporary password needs ${MIN_PASSWORD} to ${MAX_PASSWORD} characters.`)
    // The whole (short) list, compared here: in a filter, the _ of an address would match any letter.
    const { data: rows, error: rowsError } = await caller.from('adm_teachers').select('email, name, role, active')
    if (rowsError) throw new Problem('failed', 'The Teachers list could not be read. Try again.', 500)
    const row = ((rows || []) as Row[]).find((t) => (t.email || '').trim().toLowerCase() === email && t.active !== false)
    // Students' addresses are never staff, whatever a row says (adm_email() in the database).
    if (!row || email.endsWith('@learn.pra.edu.vn')) throw new Problem('not_listed', 'No active teacher on the Teachers page has this email. Save the teacher first.', 409)
    // A row marked Head teacher gives its login every right on reports and teachers.
    if ((row.role || 'teacher') !== 'teacher') throw new Problem('head_row', 'This teacher is marked Head teacher. Their login is made with scripts/create-staff-accounts.mjs.', 403)

    // 3. The login. No email is sent: the temporary password is given in person.
    const { data: made, error: madeError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: { role: 'teacher' },
      user_metadata: { name: row.name || '' },
    })
    if (madeError || !made?.user) {
      const why = madeError?.message || ''
      if (madeError?.code === 'email_exists' || /already (been )?(registered|exists)/i.test(why)) throw new Problem('exists', 'A login with this email exists already. Nothing was changed.', 409)
      if (madeError?.code === 'weak_password' || /password/i.test(why)) throw new Problem('password', 'Supabase finds this password too weak. Choose a longer one.')
      throw new Problem('failed', 'Supabase did not make the login. Try again.', 502)
    }
    console.log('staff-login: made 1')
    return reply({ email, name: row.name || '' })
  } catch (e) {
    const p = e instanceof Problem ? e : new Problem('failed', 'Something went wrong. Try again.', 500)
    // An unexpected error's own words are kept out of the answer and the log: they could hold what was sent.
    console.log(`staff-login: ${p.code} (${p.status})${e instanceof Problem ? '' : ` ${e instanceof Error ? e.name : 'error'}`}`)
    return reply({ error: p.message, code: p.code }, p.status)
  }
})
