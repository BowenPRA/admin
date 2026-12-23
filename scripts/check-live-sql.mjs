// Which database files have run on the live database? Answers from the newest backup on this
// laptop, so nobody has to remember or write it down:
//
//   node scripts/check-live-sql.mjs            every file in supabase/, one line each
//   node scripts/check-live-sql.mjs --open     only the files that have not run (or only partly)
//
// It reads the structure of the backup (tables, columns, functions, rules), never a row of data,
// and looks for what each file creates. A file that only changes data or an existing rule has
// nothing to look for and is listed as "cannot tell". The backup is made every day at 12:00
// (scripts/backup-database.ps1): a file run after that shows up the next day.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import process from 'node:process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const noComments = (sql) => sql.replace(/--[^\n]*/g, '').toLowerCase()
const each = (re, text) => [...text.matchAll(re)]

/** What one file creates: [{ kind, name, test(live) }]. */
export function creates(sql) {
  const s = noComments(sql)
  const out = []
  const add = (kind, name, test) => { if (!out.some((x) => x.kind === kind && x.name === name)) out.push({ kind, name, test }) }
  const columns = (live, table) => live.match(new RegExp(`create table public\\.${table} \\(([\\s\\S]*?)\\n\\)`))?.[1] || ''
  for (const [, t] of each(/create table (?:if not exists )?(?:public\.)?(\w+)/g, s)) add('table', t, (live) => live.includes(`create table public.${t} (`))
  for (const [, t, body] of each(/alter table (?:if exists )?(?:only )?(?:public\.)?(\w+)\s+(add column[^;]*)/g, s)) {
    for (const [, c] of each(/add column (?:if not exists )?"?(\w+)/g, body)) add('column', `${t}.${c}`, (live) => new RegExp(`^\\s*"?${c}"? `, 'm').test(columns(live, t)))
  }
  for (const [, f] of each(/create (?:or replace )?function (?:public\.)?(\w+)\s*\(/g, s)) add('function', f, (live) => live.includes(`create function public.${f}(`))
  for (const [, p, t] of each(/create policy "?([\w ]+?)"?\s+on\s+(?:public\.)?([\w.]+)/g, s)) add('rule', `${p} on ${t}`, (live) => new RegExp(`create policy "?${p}"? on (?:public\\.)?${t.replace('.', '\\.')}\\b`).test(live))
  for (const [, x] of each(/create (?:unique )?index (?:if not exists )?(\w+)/g, s)) add('index', x, (live) => new RegExp(`create (?:unique )?index ${x} `).test(live))
  for (const [, g] of each(/create (?:or replace )?trigger (\w+)/g, s)) add('trigger', g, (live) => live.includes(`create trigger ${g} `))
  // Something the same file or a later one drops again is no sign either way.
  return out.filter((x) => !new RegExp(`drop (?:function|table|index|trigger) (?:if exists )?(?:public\\.)?${x.name.split(' ')[0].split('.')[0]}\\b(?![\\s\\S]*create)`).test(s))
}

/** 'run', 'not run', 'partly' (with what is missing) or 'cannot tell'. `live` is the structure in lower case. */
export function stateOf(sql, live) {
  const wants = creates(sql)
  const missing = wants.filter((x) => !x.test(live))
  return { state: !wants.length ? 'cannot tell' : !missing.length ? 'run' : missing.length === wants.length ? 'not run' : 'partly', missing: missing.map((x) => `${x.kind} ${x.name}`) }
}

function newestBackup() {
  const dir = join(homedir(), 'PRA Backups', 'Database')
  const list = existsSync(dir) ? readdirSync(dir).filter((f) => /^the-current-[\d-]+\.dump$/.test(f)).sort() : []
  return list.length ? join(dir, list.at(-1)) : null
}
function pgRestore() {
  const base = join(process.env.ProgramFiles || 'C:/Program Files', 'PostgreSQL')
  const found = existsSync(base) ? readdirSync(base).sort((a, b) => Number(b) - Number(a)).map((v) => join(base, v, 'bin', 'pg_restore.exe')).find(existsSync) : null
  return found || 'pg_restore'
}

/** Every file's state against the newest backup: { backup, files: [{ file, state, missing }] }, or null with no backup here. */
export function liveSql() {
  const dump = newestBackup()
  if (!dump) return null
  const live = execFileSync(pgRestore(), ['--schema-only', '-f', '-', dump], { encoding: 'utf8', maxBuffer: 1 << 28 }).toLowerCase()
  const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'supabase')
  return { backup: basename(dump), files: readdirSync(dir).filter((x) => x.endsWith('.sql')).sort().map((file) => ({ file, ...stateOf(readFileSync(join(dir, file), 'utf8'), live) })) }
}
export const isOpen = (f) => ['not run', 'partly'].includes(f.state)
export const sqlLine = (f) => `${f.state.toUpperCase().padEnd(12)} ${f.file}${f.state === 'partly' ? `  (missing: ${f.missing.join(', ')})` : ''}`

function main() {
  const found = liveSql()
  if (!found) { console.log('No backup on this computer (PRA Backups\\Database), so there is nothing to compare with.'); process.exit(2) }
  console.log(`Compared with ${found.backup}`)
  const files = process.argv.includes('--open') ? found.files.filter(isOpen) : found.files
  console.log(files.length ? files.map(sqlLine).join('\n') : 'Every file has run.')
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
