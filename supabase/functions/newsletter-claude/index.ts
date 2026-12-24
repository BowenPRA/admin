// Starts the Claude newsletter routine at once, instead of at its next timetabled check,
// when someone in The Current asks Claude to check an issue (src/lib/newsletter/claude.js).
//
// It opens an issue in the private GitHub repository BowenPRA/newsletter and closes it
// again straight away. The routine (a Claude Code cloud routine on PRA's Claude account)
// has a GitHub trigger on "issues.opened" in that repository, so this starts a run. The
// GitHub issue says only which newsletter it is about (its id): no names or text go to
// GitHub. The routine reads the request itself from The Current.
//
// The key that can open issues must never reach the browser (the app and its repository
// are public), so this runs here.
//
// Secrets (Supabase > Edge Functions > Secrets):
//   NL_GH_TOKEN  a fine-grained GitHub key for BowenPRA/newsletter with
//                "Issues: Read and write" and nothing else
//   NL_GH_REPO   optional, default BowenPRA/newsletter
// Setup: supabase/functions/newsletter-claude/README.md
//
// POST { issue: '<newsletter id>' }  -> { ok: true, number } once the routine has been told.
// POST { menu: '<menu id>' }         the same for the weekly menu (24 December 2026): the
//                                    routine then reads the kitchen's file (src/lib/menu/data.js).
//
// Who may call it: someone signed in to The Current with an office account, only for an
// issue or menu that is waiting for Claude, and only once per request (adm_newsletter_claude
// or adm_menu_claude, 'ring'). The function checks this itself, so it can be deployed with Verify JWT on or off.

import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const REPO = Deno.env.get('NL_GH_REPO') || 'BowenPRA/newsletter'
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function github(path: string, init: RequestInit = {}) {
  const token = Deno.env.get('NL_GH_TOKEN')
  if (!token) throw Object.assign(new Error('Starting Claude at once is not set up yet: the NL_GH_TOKEN secret is missing (supabase/functions/newsletter-claude/README.md). Claude picks the issue up at its next timetabled check.'), { status: 503 })
  const res = await fetch(`https://api.github.com/repos/${REPO}/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'the-current', ...(init.headers || {}) },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const msg = data?.message || res.statusText
    const hint = res.status === 401 ? ' The GitHub key has expired or was revoked: make a new one and save it as NL_GH_TOKEN.'
      : res.status === 403 || res.status === 404 ? ` The GitHub key cannot open issues in ${REPO}: it needs "Issues: Read and write" on that repository.` : ''
    throw Object.assign(new Error(`GitHub: ${msg}.${hint}`), { status: 502 })
  }
  return data
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const { issue, menu } = await req.json().catch(() => ({ issue: '', menu: '' }))
    const id = String(menu || issue || '')
    if (!ID.test(id)) return reply({ error: 'Which newsletter or menu? The request has no id.' }, 400)

    // As the person who pressed the button: an office account, and the issue waits for Claude.
    const apiKey = req.headers.get('apikey') || Deno.env.get('SUPABASE_ANON_KEY') || ''
    const auth = req.headers.get('Authorization') || ''
    const db = createClient(Deno.env.get('SUPABASE_URL')!, apiKey, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } })
    const { data: office, error } = await db.rpc('adm_newsletter_office')
    if (error) return reply({ error: `The newsletter is not set up in the database yet (${error.message}).` }, 503)
    if (office !== true) return reply({ error: 'Only office accounts can ask Claude.' }, 403)
    // Once per ask: the database refuses a second ring for the same request, so one press
    // starts at most one run however often this is called.
    const { error: e2 } = menu
      ? await db.rpc('adm_menu_claude', { p_menu: id, p_action: 'ring', p_value: {} })
      : await db.rpc('adm_newsletter_claude', { p_issue: id, p_action: 'ring', p_value: {} })
    if (e2) return reply({ error: e2.message }, 409)

    const opened = await github('issues', { method: 'POST', body: JSON.stringify(menu
      ? { title: `Read menu ${id}`, body: `Opened by The Current to start the newsletter routine. Weekly menu ${id}.` }
      : { title: `Check newsletter ${id}`, body: `Opened by The Current to start the newsletter routine. Newsletter ${id}.` }) })
    // Closed at once: it is only a doorbell. The trigger fires on "opened" all the same.
    await github(`issues/${opened.number}`, { method: 'PATCH', body: JSON.stringify({ state: 'closed', state_reason: 'completed' }) }).catch(() => null)
    return reply({ ok: true, number: opened.number })
  } catch (e) {
    const status = (e as { status?: number }).status || 500
    return reply({ error: (e as Error).message || String(e) }, status)
  }
})
