import { useEffect } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'

// A list keeps its search and filters in its address: Back from a report or an invoice opened in it, and
// the arrow on that page, bring the same list back instead of the whole one from the start.

/** The address `params` with `values` in it; an empty one is left out. Null when nothing would change. */
export function withValues(params, values) {
  const next = new URLSearchParams(params)
  for (const [k, v] of Object.entries(values)) if (v) next.set(k, v); else next.delete(k)
  return next.toString() === params.toString() ? null : next
}

/**
 * Writes `values` ({ name: text or '' }) into the page's address, a moment after typing stops. Returns the
 * link state for whatever is opened from the list: <Link to="/reports/1" state={list}>.
 */
export function useListAddress(values) {
  const [params, setParams] = useSearchParams()
  const { pathname, search } = useLocation()
  const text = JSON.stringify(values)
  // `search` too: the menu's own link to this list empties the address, not the filters.
  useEffect(() => {
    const id = setTimeout(() => {
      // Already on the way to something opened from the list: that address is not this list's to change.
      if (window.location.hash.slice(1).split('?')[0] !== pathname) return
      const next = withValues(params, JSON.parse(text))
      if (next) setParams(next, { replace: true })
    }, 150)
    return () => clearTimeout(id)
  }, [text, search, pathname]) // eslint-disable-line react-hooks/exhaustive-deps
  // From the filters themselves: the address may be a moment behind (Enter straight after typing).
  const now = (withValues(params, values) || params).toString()
  return { list: now ? `?${now}` : '' }
}

/** Where a page opened from the list at `path` goes back to: that list as it was left, or all of it. */
export const backTo = (path, location) => path + (/^\?/.test(location?.state?.list || '') ? location.state.list : '')
