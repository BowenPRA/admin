import { useState } from 'react'
import { useT } from './i18n'

/**
 * For a window with boxes to fill in: what a press beside it, Escape and the cross should do. When `value` is
 * no longer what the window opened with, they ask before closing; Cancel, which says what it does, closes at once.
 */
export function useAskClose(value, onClose) {
  const { t } = useT()
  const now = JSON.stringify(value)
  const [opened] = useState(now)
  return () => { if (now === opened || window.confirm(t('closeUnsaved'))) onClose() }
}
