import { useEffect, useRef } from 'react'

/** A page is about to be left without a link being followed (quick find, signing out). */
export const LEAVE_EVENT = 'pra:leave'

/** Lets a page with unsaved work ask first. `ok` is false when somebody said no: stay where you are. `asked`: it did ask. */
export function askToLeave() {
  const e = new Event(LEAVE_EVENT, { cancelable: true })
  const ok = window.dispatchEvent(e)
  return { ok, asked: !!e.asked }
}
export const mayLeave = () => askToLeave().ok

/** The link in The Current a click is about to follow, or null: a new tab leaves nothing behind. */
export function linkAway(e, here = window.location.hash) {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null
  const a = e.target.closest?.('a[href]')
  const href = a?.getAttribute('href') || ''
  // A link that checks for itself (Print on Cover says to save first) is left to do so.
  if (a?.dataset?.asksItself !== undefined) return null
  return a && a.target !== '_blank' && href.startsWith('#/') && href !== here ? href : null
}

/**
 * Asks before something that is not saved is left behind: when the tab is closed or reloaded, when a
 * link inside The Current is followed (the menu, a tab), and when quick find opens something else. The
 * router cannot hold a page change, so the click is caught on its way down, before the link itself sees
 * it. Back in the browser cannot be held. `onLeave` runs when the person says yes. `tab: false` leaves
 * closing the tab to the page itself.
 */
export function useLeaveGuard(dirty, message, { onLeave, tab = true } = {}) {
  const left = useRef(onLeave)
  useEffect(() => { left.current = onLeave })
  useEffect(() => {
    if (!dirty) return undefined
    const warn = (e) => { e.preventDefault(); e.returnValue = '' }
    const ask = (e) => {
      if (e.defaultPrevented) return // another part of the page has already been told to stay
      e.asked = true
      if (window.confirm(message)) { left.current?.(); return }
      e.preventDefault()
      e.stopPropagation()
    }
    const leaving = (e) => { if (linkAway(e)) ask(e) }
    if (tab) window.addEventListener('beforeunload', warn)
    window.addEventListener(LEAVE_EVENT, ask)
    document.addEventListener('click', leaving, true)
    return () => {
      window.removeEventListener('beforeunload', warn)
      window.removeEventListener(LEAVE_EVENT, ask)
      document.removeEventListener('click', leaving, true)
    }
  }, [dirty, message, tab])
}
