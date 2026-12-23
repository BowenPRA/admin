// The line about the backups on the super admin's Home page, and what the two scripts write for it.
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'
import { backupLine, backupProblems } from '../src/lib/backups.js'

const now = Date.parse('2026-12-23T03:00:00Z') // Wednesday 10:00 in Hoi An
const ago = (days) => new Date(now - days * 86400000).toISOString()
const good = (days) => ({ at: ago(days), ok: true, good_at: ago(days) })

describe('the line', () => {
  it('nothing while both are fine, or before the scripts have written anything', () => {
    for (const n of [null, {}, { database: good(1.9), files: good(7.9) }, { database: good(0) }]) expect(backupLine(n, 'en', now)).toBe('')
  })
  it('an old copy: two days for the database, eight for the files', () => {
    expect(backupProblems({ database: good(2.1), files: good(7.9) }, now).map((p) => p.key)).toEqual(['database'])
    expect(backupProblems({ database: good(0.5), files: good(8.1) }, now).map((p) => p.key)).toEqual(['files'])
    expect(backupLine({ database: good(3) }, 'en', now)).toBe('Database backup: the last good copy is from Sun 20 Dec.')
  })
  it('a failed run, however new the last good copy is', () => {
    const database = { at: ago(0), ok: false, good_at: ago(1) }
    expect(backupLine({ database, files: good(1) }, 'en', now)).toBe('Database backup: the run on Wed 23 Dec failed; the last good copy is from Tue 22 Dec.')
    expect(backupLine({ database: { at: ago(0), ok: false }, files: good(9) }, 'en', now)).toBe('Database backup: the run on Wed 23 Dec failed; no good copy has been noted yet. File backup: the last good copy is from Mon 14 Dec.')
    expect(backupLine({ database }, 'vi', now)).toMatch(/^Sao lưu cơ sở dữ liệu: lần chạy ngày .*23\/12 bị lỗi; bản sao tốt gần nhất là ngày .*22\/12\.$/)
  })
  it('a note that makes no sense is a problem, not good news', () => {
    expect(backupProblems({ database: { ok: true } }, now)).toHaveLength(1)
  })
})

// The SQL inside the scripts, run on a throwaway table (PGlite from the PRA Learn folder, as in database-rules).
const PGLITE = join(homedir(), 'learn', 'node_modules', '@electric-sql', 'pglite', 'dist', 'index.js')
const sqlOf = (script, ok) => {
  const src = readFileSync(join(import.meta.dirname, '..', 'scripts', script), 'utf8')
  const says = src.match(/\$said = if \(\$ok\) \{ "(.*)" \} else \{ "(.*)" \}/)
  const lines = src.match(/\$sql = "(insert into public\.adm_settings.*)" \+\r?\n\s+"(.*)"/)
  return `${lines[1]}${lines[2]}`.replace('$said', () => says[ok ? 1 : 2])
}
describe.skipIf(!existsSync(PGLITE))('what the scripts write', () => {
  it('each keeps its own part, and a failure keeps the date of the last good copy', async () => {
    const { PGlite } = await import(/* @vite-ignore */ pathToFileURL(PGLITE).href)
    const db = new PGlite()
    await db.exec(`create table adm_settings (key text primary key, value jsonb, updated_at timestamptz default now()); insert into adm_settings values ('fees', '{"a": 1}')`)
    const run = async (script, ok) => { await db.exec(sqlOf(script, ok)); return (await db.query(`select value v from adm_settings where key = 'backups'`)).rows[0].v }
    const first = await run('backup-database.ps1', false)
    expect(backupLine(first)).toMatch(/failed; no good copy/)
    const ok = await run('backup-database.ps1', true)
    expect(backupLine(ok)).toBe('')
    const files = await run('backup-files.ps1', true)
    expect(files).toEqual({ database: ok.database, files: { at: expect.any(String), ok: true, good_at: expect.any(String) } })
    const failed = await run('backup-files.ps1', false)
    expect(failed).toEqual({ database: ok.database, files: { at: expect.any(String), ok: false, good_at: files.files.good_at } })
    expect(backupLine(failed)).toMatch(/^File backup: the run on .* failed; the last good copy/)
    expect((await db.query(`select value v from adm_settings where key = 'fees'`)).rows[0].v).toEqual({ a: 1 })
  }, 60000)
})
