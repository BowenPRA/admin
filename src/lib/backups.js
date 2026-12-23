// How the two backups on the laptop are doing, for the super admin's Home page. After each run
// scripts/backup-database.ps1 (daily) and scripts/backup-files.ps1 (weekly) write how it ended in
// adm_settings, key 'backups':
//   { database: { at, ok, good_at }, files: { at, ok, good_at } }
// at: the last run; ok: whether it made a good copy; good_at: the last run that did.
// A run that could not reach the database, or never started, writes nothing: the age says so then.

const COPIES = [
  { key: 'database', days: 2, en: 'Database backup', vi: 'Sao lưu cơ sở dữ liệu' },
  { key: 'files', days: 8, en: 'File backup', vi: 'Sao lưu tệp' },
]
const DAY = 86400000

/** The copies something is wrong with: the last run failed, or the last good one is too old. One never written down is left out. */
export function backupProblems(notes, now = Date.now()) {
  return COPIES.flatMap((c) => {
    const n = notes?.[c.key]
    if (!n) return []
    const good = Date.parse(n.good_at) || null
    if (n.ok === false) return [{ ...c, failed: Date.parse(n.at) || null, good }]
    return good && now - good <= c.days * DAY ? [] : [{ ...c, failed: null, good }]
  })
}

/** The line itself, or '' when all is well: 'Database backup: the run on Wed 23 Dec failed; the last good copy is from Tue 22 Dec.' */
export function backupLine(notes, lang = 'en', now = Date.now()) {
  const vi = lang === 'vi'
  const day = (t) => new Date(t).toLocaleDateString(vi ? 'vi-VN' : 'en-GB', { weekday: 'short', day: 'numeric', month: vi ? 'numeric' : 'short', timeZone: 'Asia/Ho_Chi_Minh' }).replace(',', '')
  return backupProblems(notes, now).map((p) => {
    const failed = p.failed && (vi ? `lần chạy ngày ${day(p.failed)} bị lỗi` : `the run on ${day(p.failed)} failed`)
    const good = p.good ? (vi ? `bản sao tốt gần nhất là ngày ${day(p.good)}` : `the last good copy is from ${day(p.good)}`)
      : (vi ? 'chưa ghi nhận bản sao tốt nào' : 'no good copy has been noted yet')
    return `${vi ? p.vi : p.en}: ${[failed, good].filter(Boolean).join('; ')}.`
  }).join(' ')
}
