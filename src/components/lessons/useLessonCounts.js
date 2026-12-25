import { useEffect, useState } from 'react'
import { db } from '../../lib/db'
import { useAuth } from '../../lib/AuthContext'
import { inLessonsPilot } from '../../lib/lessons'

/**
 * What waits on the Lessons page, for Home: this person's own requests that are `ready` to check or have
 * `questions`, and the requests `toBuild` (sent, or changes asked). Null while there is nothing to say:
 * outside the Lessons pilot, before the list is in, or when it cannot be read.
 */
export function useLessonCounts() {
  const { me } = useAuth()
  const [rows, setRows] = useState(null)
  const email = String(me?.email || '').toLowerCase()
  const pilot = inLessonsPilot(email)
  useEffect(() => {
    if (!pilot) return undefined
    let on = true
    db.lessons.list().then((r) => on && setRows(r || [])).catch(() => on && setRows(null))
    return () => { on = false }
  }, [pilot])
  if (!pilot || !rows) return null
  const mine = rows.filter((x) => email && [x.teacher_email, x.created_by].some((e) => String(e || '').toLowerCase() === email))
  const count = (list, ...statuses) => list.filter((x) => statuses.includes(x.status)).length
  return { ready: count(mine, 'ready'), questions: count(mine, 'question'), toBuild: count(rows, 'sent', 'changes') }
}
