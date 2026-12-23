import { useEffect, useState } from 'react'
import { PageLoading } from '../components/ui'

// Each page is its own file, fetched when it is first opened, so signing in on a phone does not
// download the invoice builder and the handbook as well. The files have new names after every
// deploy and the old ones are gone from the site, so a tab left open over a deploy can ask for a
// file that no longer exists: the page is then reloaded once, which brings the new version.

const RELOADED_KEY = 'pra-admin-reloaded-at'
const wait = (ms) => new Promise((done) => { setTimeout(done, ms) })

/** True when the site now serves another build than the one running in this tab. */
export async function isOutdated() {
  const mine = document.querySelector('script[type="module"][src*="/assets/"]')?.getAttribute('src')
  if (!mine) return false // the dev server
  try {
    const r = await fetch(import.meta.env.BASE_URL, { cache: 'no-store' })
    return r.ok && !(await r.text()).includes(mine.split('/').pop())
  } catch { return false } // no connection: not a new version
}

/** Notes a reload, unless this tab already reloaded for a new version in the last minute (never a loop). */
function mayReload() {
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOADED_KEY) || 0) < 60000) return false
    sessionStorage.setItem(RELOADED_KEY, String(Date.now()))
    return true
  } catch { return false }
}

// A second try covers a connection that dropped for a moment.
const fetchPage = (load) => load().catch(() => wait(1000).then(load)).catch(async (e) => {
  if (await isOutdated() && mayReload()) { window.location.reload(); return new Promise(() => {}) }
  throw e // components/PageError.jsx says what happened
})

/**
 * A page fetched when it is opened. `preload()` fetches it ahead of time (the menu does, on hover or
 * touch), and a page that is already here is drawn at once. Not React's lazy(): that keeps every
 * page it had to wait for hidden for 0.3 seconds, however fast it came.
 */
export function lazyPage(load) {
  let loaded = null
  let asked = null
  const get = () => {
    asked ||= fetchPage(load).then((m) => { loaded = m.default; return loaded }, (e) => { asked = null; throw e })
    return asked
  }
  function Page(props) {
    const [Loaded, setLoaded] = useState(() => loaded)
    const [error, setError] = useState(null)
    useEffect(() => {
      if (Loaded) return
      let on = true
      get().then((C) => { if (on) setLoaded(() => C) }, (e) => { if (on) setError(e) })
      return () => { on = false }
    }, [Loaded])
    if (error) throw error
    return Loaded ? <Loaded {...props} /> : <PageLoading />
  }
  Page.preload = () => { get().catch(() => {}) }
  return Page
}
