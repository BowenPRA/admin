// What is live, what is only on this laptop, and which database files are waiting:
//
//   npm run status
//
// Read this instead of a written list, which goes out of date. It asks the live site for
// version.json (written by every build, see vite.config.js), git for what is not committed or
// pushed, and the newest database backup for the SQL files (scripts/check-live-sql.mjs).
import { execFileSync } from 'node:child_process'
import { isOpen, liveSql, sqlLine } from './check-live-sql.mjs'

const SITE = 'https://current.pra.edu.vn'
const git = (...args) => { try { return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trimEnd() } catch { return null } }
const list = (text) => (text ? text.split('\n') : [])
const show = (title, lines, none) => console.log(`\n${title}\n${lines.length ? lines.slice(0, 40).map((l) => `  ${l}`).join('\n') : `  ${none}`}${lines.length > 40 ? `\n  … and ${lines.length - 40} more` : ''}`)

async function live() {
  try {
    const r = await fetch(`${SITE}/version.json?t=${Date.now()}`, { signal: AbortSignal.timeout(15000) })
    return r.ok ? await r.json() : { old: true }
  } catch (e) { return { error: e.message } }
}

const v = await live()
if (v.error) console.log(`LIVE: could not reach ${SITE} (${v.error}).`)
else if (v.old) console.log('LIVE: a build from before version.json was added (22 December 2026), so the commit is not recorded. The next deploy records it.')
else {
  console.log(`LIVE: commit ${v.commit.slice(0, 7)} (${v.branch}), built ${new Date(v.built).toLocaleString('en-GB', { timeZone: 'Asia/Ho_Chi_Minh' })}`)
  if (v.uncommitted.length) show('Live, but was not committed when it was built:', v.uncommitted, '')
  const since = git('log', '--format=%h %ad %s', '--date=short', `${v.commit}..HEAD`)
  show('Committed here, not live:', since === null ? [`commit ${v.commit.slice(0, 7)} is not in this folder: run git fetch`] : list(since), 'nothing')
}
show('Committed, not pushed to GitHub:', list(git('log', '--format=%h %ad %s', '--date=short', '@{upstream}..HEAD') ?? git('log', '--format=%h %ad %s', '--date=short', 'origin/main..HEAD')), 'nothing')
show('Changed in this folder, not committed:', list(git('status', '--short', '--untracked-files=all')), 'nothing')

const sql = liveSql()
show(`Database files not run yet${sql ? ` (compared with ${sql.backup})` : ''}:`, sql ? sql.files.filter(isOpen).map(sqlLine) : ['no backup on this computer to compare with'], 'none')
