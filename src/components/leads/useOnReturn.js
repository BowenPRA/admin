import { useEffect, useEffectEvent, useRef } from 'react'

const STALE_MS = 2 * 60 * 1000

/**
 * Calls `reload` when someone comes back to a tab they left open for more than two minutes, as
 * lib/DataContext.jsx does for the students and families: what they save next then starts from
 * what colleagues and the inbox triage have changed since. For the pages that read their own
 * list (Leads, To-Do, Incidents).
 */
export default function useOnReturn(reload) {
  const readAt = useRef(0)
  const run = useEffectEvent(() => reload())
  useEffect(() => {
    readAt.current = Date.now()
    const onShow = () => {
      if (document.visibilityState !== 'visible' || Date.now() - readAt.current < STALE_MS) return
      readAt.current = Date.now()
      run()
    }
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [])
}
