import { describe, it, expect, vi } from 'vitest'
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { DEFAULT_CALENDAR, DEFAULT_FEES } from '../src/lib/fees.js'

// The Students pages drawn once, without a browser: they must not fall over on students with
// little filled in. Made-up people only.
const data = {
  loading: false, families: [{ id: 'f', name: 'Test family', contacts: [{ name: 'Test Mother', email: null, phone: null }] }], teachers: [], travel: [], eca: { terms: [], activities: [], members: [] },
  fees: DEFAULT_FEES, calendar: DEFAULT_CALENDAR, schedule: null, refresh: async () => {},
  students: [
    { id: 'a', full_name: 'Trần Test Ann', nickname: 'Ann', level: 'Year 3', status: 'pending', family_id: 'f', student_code: 'S0001', start_date: '2027-01-05', trial_from: '2026-12-28', trial_to: '2026-12-29', onboarding: { steps: {} } },
    { id: 'b', full_name: 'Ben Test', nickname: null, level: null, status: 'active', family_id: null, student_code: null, dob: null, program: null },
    { id: 'c', full_name: 'Cal Test', level: 'Nursery', status: 'inactive', trial_from: '2026-10-01', trial_to: '2026-10-01', end_date: '2026-10-01' },
  ],
}
let office = true
vi.mock('../src/lib/DataContext', () => ({ useData: () => data }))
vi.mock('../src/lib/AuthContext', () => ({ useAuth: () => ({ isOffice: office, me: { email: 'office@example.com', name: 'Test Office' }, myYearGroups: ['Year 3'] }) }))
vi.mock('../src/lib/useDriveDocs', async (real) => ({ ...(await real()), useDriveDocs: () => ({ files: [], links: [], check: null, error: null, loaded: true, match: { byStudent: new Map(), unplaced: [] }, web: new Map() }) }))
const draw = async (page, at) => { const Page = (await import(page)).default; return renderToString(h(MemoryRouter, { initialEntries: [at] }, h(Page))) }

describe.each([['the office', true], ['a teacher', false]])('for %s', (_, isOffice) => {
  it('the list, the families and the trial calendar', async () => {
    office = isOffice
    const has = (html, text) => html.includes(text)
    expect(has(await draw('../src/pages/Students.jsx', '/students'), 'Ben Test')).toBe(true)
    expect(has(await draw('../src/pages/Students.jsx', '/students?trial=1'), 'Trần Test Ann')).toBe(true)
    expect(has(await draw('../src/pages/Students.jsx', '/students?tab=families'), 'aria-pressed="true">families')).toBe(true)
    expect(has(await draw('../src/pages/Students.jsx', '/students?show=short'), 'stDatesMissing')).toBe(true)
    expect(has(await draw('../src/pages/TrialCalendar.jsx', '/trials'), 'tcComingUp')).toBe(true)
  }, 60000)
  it('each student’s window', async () => {
    office = isOffice
    for (const s of data.students) expect((await draw('../src/pages/Students.jsx', `/students?student=${s.id}`)).includes('role="dialog"'), s.id).toBe(true)
  }, 60000)
})
