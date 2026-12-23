import { useEffect, useState } from 'react'
import { todayIso } from '../../lib/attendanceSummary'

/**
 * Today ('YYYY-MM-DD'), kept right in a tab left open overnight: checked when the page is
 * looked at again, and every minute. Phones keep the register open for days, so without this
 * the next morning's marks went onto the day before.
 */
export function useToday() {
  const [today, setToday] = useState(todayIso)
  useEffect(() => {
    const look = () => setToday(todayIso())
    const id = setInterval(look, 60 * 1000)
    document.addEventListener('visibilitychange', look)
    window.addEventListener('focus', look)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', look); window.removeEventListener('focus', look) }
  }, [])
  return today
}
