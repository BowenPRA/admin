// Creates (or renews) the login the Claude newsletter routine uses to check and translate
// newsletters, and saves it where the routine's script can read it on this laptop.
//
//   node scripts/create-newsletter-account.mjs                (asks for the secret key)
//   node scripts/create-newsletter-account.mjs "<folder>"     (save the login somewhere else)
//
// The account is newsletter@pra.edu.vn with app_metadata.role = 'newsletter'. The database
// lets that role read the newsletters and, through adm_newsletter_claude() and
// adm_newsletter_claude_edit(), take an issue staff asked Claude to check, write its
// Vietnamese and its own suggestions, and say it has finished. It can never change the
// English, the photos or the order, publish, schedule or delete anything
// (supabase/updates-2026-12-03-newsletter-claude.sql; run that first).
// A new random password is set on every run and written, with the project's address and
// public key, to `.the-current-newsletter.json` in C:/Users/sbowe/pra-newsletter, where
// tools/newsletter.mjs reads it. The password is never printed.
//
// The cloud routine reads the same login from four environment variables of the
// "PRA newsletter" environment (PRA_CURRENT_URL, PRA_CURRENT_KEY, PRA_NEWSLETTER_EMAIL,
// PRA_NEWSLETTER_PASSWORD). After a renewal, paste the new password there too, or the
// routine stops signing in.
//
// The secret key is in Supabase > Project Settings > API Keys > Secret key. It
// is only used for this run and never saved.

import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createInterface } from 'node:readline/promises'
import { randomBytes } from 'node:crypto'
import { homedir } from 'node:os'
import { join } from 'node:path'

const EMAIL = 'newsletter@pra.edu.vn'
const folder = process.argv[2] || join(homedir(), 'pra-newsletter')
const target = join(folder, '.the-current-newsletter.json')

function envValue(name) {
  if (process.env[name]) return process.env[name]
  try {
    const line = readFileSync(new URL('../.env', import.meta.url), 'utf8').split(/\r?\n/).find((l) => l.startsWith(`${name}=`))
    return line ? line.slice(name.length + 1).trim() : ''
  } catch { return '' }
}

const url = envValue('VITE_SUPABASE_URL')
const publicKey = envValue('VITE_SUPABASE_PUBLISHABLE_KEY')
if (!url || !publicKey) { console.error('VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY is missing from .env'); process.exit(1) }
if (!existsSync(folder)) { console.error(`Folder not found: ${folder}`); process.exit(1) }

let key = process.env.SUPABASE_SECRET_KEY || ''
if (!key) {
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  key = (await rl.question(`Secret key for ${url}: `)).trim()
  rl.close()
}
if (!key) { console.error('No key given.'); process.exit(1) }

const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }
async function call(method, path, body) {
  const res = await fetch(`${url}/auth/v1${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.msg || data.message || data.error_description || `${res.status} ${res.statusText}`)
  return data
}

let user = null
for (let page = 1; !user; page++) {
  const { users = [] } = await call('GET', `/admin/users?page=${page}&per_page=200`)
  user = users.find((u) => (u.email || '').toLowerCase() === EMAIL) || null
  if (users.length < 200) break
}

const password = randomBytes(24).toString('base64url')
const fields = { password, email_confirm: true, app_metadata: { ...(user?.app_metadata || {}), role: 'newsletter' }, user_metadata: { ...(user?.user_metadata || {}), name: 'Newsletter routine' } }
if (user) await call('PUT', `/admin/users/${user.id}`, fields)
else await call('POST', '/admin/users', { email: EMAIL, ...fields })

// Check the login works and the newsletters answer before saving it.
const token = await fetch(`${url}/auth/v1/token?grant_type=password`, {
  method: 'POST', headers: { apikey: publicKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password }),
}).then((r) => r.json())
if (!token.access_token) { console.error('The account was saved but signing in with it failed:', token.error_description || token.msg || token.error); process.exit(1) }
const probe = await fetch(`${url}/rest/v1/adm_newsletters?select=id&limit=1`, { headers: { apikey: publicKey, Authorization: `Bearer ${token.access_token}` } })
const rows = probe.ok ? await probe.json().catch(() => null) : null
if (!probe.ok) console.warn(`Signed in, but the newsletters did not answer (${probe.status}).`)
else if (!rows?.length) console.warn('Signed in, but no newsletter can be seen. Has supabase/updates-2026-12-03-newsletter-claude.sql been run?')

writeFileSync(target, `${JSON.stringify({ url, key: publicKey, email: EMAIL, password }, null, 2)}\n`)
console.log(`${user ? 'Renewed' : 'Created'} ${EMAIL} (role newsletter). Login saved to ${target}`)

// The cloud environment needs the same four values. The first three are not secret (every
// browser that opens The Current receives the address and the public key). The password is
// put on the clipboard, never printed.
console.log('\nFor the "PRA newsletter" cloud environment\'s variables:')
console.log(`  PRA_CURRENT_URL=${url}`)
console.log(`  PRA_CURRENT_KEY=${publicKey}`)
console.log(`  PRA_NEWSLETTER_EMAIL=${EMAIL}`)
const { spawnSync } = await import('node:child_process')
const clip = process.platform === 'win32' ? spawnSync('clip', { input: password }) : { status: 1 }
if (clip.status === 0) console.log('  PRA_NEWSLETTER_PASSWORD: it is on your clipboard now. Paste it straight into the environment, then copy something else.')
else console.log(`  PRA_NEWSLETTER_PASSWORD: copy it from ${target} (the "password" line). Never paste it into a chat.`)
if (user) console.log('\nThis was a renewal: the routine stops signing in until the new password is in the environment.')
