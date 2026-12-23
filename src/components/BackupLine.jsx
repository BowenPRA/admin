import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, DatabaseBackup } from 'lucide-react'
import { db } from '../lib/db'
import { useT } from '../lib/i18n'
import { useAuth } from '../lib/AuthContext'
import { backupLine } from '../lib/backups'

/** Home, super admin only: one line when a backup on the laptop failed or is too old (lib/backups.js). Nothing when all is well. */
export default function BackupLine() {
  const { isSuper } = useAuth()
  const { lang } = useT()
  const [notes, setNotes] = useState(null) // null until read; { unread: true } when they could not be
  useEffect(() => {
    if (!isSuper) return undefined
    let alive = true
    db.getBackupNotes().then((v) => alive && setNotes(v || {}), () => alive && setNotes({ unread: true }))
    return () => { alive = false }
  }, [isSuper])
  if (!isSuper || !notes) return null
  const text = notes.unread ? (lang === 'vi' ? 'Không đọc được kết quả sao lưu gần nhất.' : 'Could not read how the last backups went.') : backupLine(notes, lang)
  if (!text) return null
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
      <span className="flex min-w-0 items-start gap-2"><DatabaseBackup size={16} className="mt-0.5 flex-none" /><span>{text}</span></span>
      <Link to="/handbook/behind?s=backups" className="inline-flex items-center gap-1 font-semibold hover:underline">{lang === 'vi' ? 'Việc cần làm' : 'What to do'} <ArrowRight size={14} /></Link>
    </p>
  )
}
