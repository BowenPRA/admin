/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react'
import { db } from './db'
import { preparePhotos } from './report/photo'
import { fillFormPhotos, formPhotoCandidates } from './studentPhoto'
import { useAuth } from './AuthContext'

// Loads the reference data every screen needs (families, students, fee
// schedule, calendar) once, and exposes a `refresh` so screens that change
// them can update everyone else. Student photos get their signed links here
// too, before the first render, and are re-signed before the links run out.
const Ctx = createContext(null)
// Data that came back the same keeps its old object, so pages (and PDFs) are not rebuilt for nothing.
const keep = (prev, next) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next)
const STALE_MS = 2 * 60 * 1000
// ECAs: none until supabase/updates-2026-10-21-ecas.sql has run.
const NO_ECA = { terms: [], activities: [], members: [], ready: false }
const loadEca = () => Promise.all([db.eca.terms.list(), db.eca.activities.list(), db.eca.members.list()])
  .then(([terms, activities, members]) => ({ terms, activities, members, ready: true }))
  // The tables not being there is an answer (ECAs are not set up); anything else is a read that failed.
  .catch((e) => (/does not exist|schema cache|PGRST205|Could not find/i.test(e?.message || '') ? NO_ECA : null))

export function DataProvider({ children }) {
  const [state, setState] = useState({ loading: true, error: null, families: [], students: [], teachers: [], travel: [], eca: NO_ECA, unread: [], fees: null, calendar: null, reportSettings: null, schedule: null })

  const loadedAt = useRef(0)
  const got = useRef(new Set()) // which of the lists that may fail on their own have been read since the app opened

  // `quiet` is the refresh nobody asked for (the tab was looked at again): if it fails, what is on screen stays.
  const refresh = useCallback(async (quiet = false) => {
    try {
      const [families, students, fees, calendar, teachers, reportSettings, schedule, travel, eca] = await Promise.all([
        db.families.list(), db.students.list(), db.getFees(), db.getCalendar(),
        // Teachers, trips and ECAs that cannot be read are null here, and what is on screen stays. The schedule
        // is not let off: the built-in one in its place could be edited and saved over the real one.
        db.teachers.list().catch(() => null), db.getReportSettings(), db.getSchedule(),
        db.travel.list().catch(() => null),
        loadEca(),
      ])
      await preparePhotos(students.map((s) => s.photo)).catch(() => {})
      loadedAt.current = Date.now()
      const next = { families, students, teachers, travel, eca, fees, calendar, reportSettings, schedule }
      // `unread`: never read yet, so an empty list is not an answer. The pages that show them say so.
      const unread = ['teachers', 'travel', 'eca'].filter((k) => { if (next[k] !== null) got.current.add(k); return !got.current.has(k) })
      setState((s) => ({ loading: false, error: null, unread: keep(s.unread, unread), ...Object.fromEntries(Object.entries(next).map(([k, v]) => [k, v === null ? s[k] : keep(s[k], v)])) }))
    } catch (e) {
      if (quiet !== true) setState((s) => ({ ...s, loading: false, error: e.message || String(e) }))
    }
  }, [])

  // After a trip is added, changed or removed: only the trips are read again.
  const refreshTravel = useCallback(async () => {
    const travel = await db.travel.list().catch(() => null)
    if (travel) setState((s) => ({ ...s, travel: keep(s.travel, travel) }))
  }, [])

  // After an ECA term, activity or list changes: only the ECAs are read again.
  const refreshEca = useCallback(async () => {
    const eca = await loadEca()
    if (eca) { got.current.add('eca'); setState((s) => ({ ...s, eca: keep(s.eca, eca), unread: keep(s.unread, s.unread.filter((k) => k !== 'eca')) })) }
  }, [])

  useEffect(() => { refresh() }, [refresh])

  // A tab left open is brought up to date when someone comes back to it, so what they
  // save next starts from what colleagues have changed in the meantime.
  useEffect(() => {
    const onShow = () => { if (document.visibilityState === 'visible' && Date.now() - loadedAt.current > STALE_MS) refresh(true) }
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [refresh])

  // A tab left open all day keeps working photos: new links re-render everyone.
  const { students } = state
  useEffect(() => {
    const id = setInterval(async () => {
      if (await preparePhotos(students.map((s) => s.photo)).catch(() => false)) setState((s) => ({ ...s }))
    }, 60 * 60 * 1000)
    return () => clearInterval(id)
  }, [students])

  // Students with no photo get the one sent with their website form (lib/studentPhoto.js), in an
  // office account's browser a few seconds after the students load: when The Current opens, after
  // Add pending student, and when a tab left open is brought up to date.
  const { isOffice } = useAuth()
  const { loading } = state
  useEffect(() => {
    if (!isOffice || loading || !formPhotoCandidates(students).length) return
    const id = setTimeout(() => {
      fillFormPhotos(students).then((n) => { if (n) refresh(true) }).catch((e) => console.warn(`Form photos: ${e.message}`))
    }, 3000)
    return () => clearTimeout(id)
  }, [isOffice, loading, students, refresh])

  return <Ctx.Provider value={{ ...state, refresh, refreshTravel, refreshEca }}>{children}</Ctx.Provider>
}

export function useData() {
  return useContext(Ctx)
}
