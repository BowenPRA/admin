import { describe, it, expect } from 'vitest'
import { admissionMonths, admissionsSummary } from '../src/lib/admissionsSummary.js'
import { birthdayLine, byReceived, enrollmentError, flagsOf, placeOf, showValue, yesNo } from '../src/lib/enrollment.js'

const leads = [
  { family: 'A', first_contact: '2026-12-01', stage: 'enrolled', source: 'email', kids: 2 },
  { family: 'B', first_contact: '2026-12-31', stage: 'new', source: 'website', kids: null, follow_up: '2026-12-20' },
  { family: 'C', first_contact: '2025-12-31', stage: 'lost', source: 'email', kids: 1 },
  { family: 'D', first_contact: '2026-01-01', stage: 'contacted', source: 'other', tour_date: '2026-12-05', archived: true, follow_up: '2026-01-10' },
  // No first contact: the day it was added here (06:30 on 1 December in Vietnam).
  { family: 'E', first_contact: null, created_at: '2026-11-30T23:30:00Z', stage: 'trial', source: 'walk_in' },
]
const enrollments = [
  { student_name: 'Test Student', submitted_at: '2026-11-30T23:30:00Z', made_student: true },
  { student_name: 'An Nguyen', submitted_at: '2026-11-30T10:00:00Z', made_student: false },
]
const today = '2026-12-22'

describe('the admissions summary', () => {
  it('counts a month by the day in Vietnam, first and last day included', () => {
    const s = admissionsSummary({ leads, enrollments, period: '2026-12', today })
    expect(s.enquiries.map((l) => l.family)).toEqual(['A', 'E', 'B'])
    expect(s).toMatchObject({ children: 2, nowEnrolled: 1, formsAdded: 1, active: 2 })
    expect(s.tours.map((l) => l.family)).toEqual(['D'])
    expect(s.forms.map((e) => e.student_name)).toEqual(['Test Student'])
    expect(s.due.map((l) => l.family)).toEqual(['B'])
  })
  it('takes twelve months ending with this one, and lists follow-ups only while a period runs', () => {
    const s = admissionsSummary({ leads, enrollments, period: '12m', today })
    expect(s.range).toEqual({ from: '2026-01-01', to: '2026-12-31' })
    expect(s.enquiries).toHaveLength(4)
    expect(s.monthly.map((m) => m.key)).toHaveLength(12)
    expect(admissionsSummary({ leads, enrollments, period: '2026-11', today }).due).toBe(null)
  })
  it('offers months with something in them, never one to come', () => {
    const months = admissionMonths({ leads: [...leads, { tour_date: '2027-02-01', first_contact: '2026-12-02' }], enrollments, today })
    expect(months[0]).toBe('2025-12')
    expect(months.at(-1)).toBe('2026-12')
  })
})

describe('enrollment forms', () => {
  it('say where the child stands', () => {
    expect([{}, { student_id: 's', made_student: true }, { student_id: 's' }, { student_id: null, made_student: true }].map(placeOf)).toEqual(['none', 'added', 'linked', 'none'])
  })
  it('put unchecked forms first, newest first', () => {
    const f = (id, submitted_at, checked_at) => ({ id, submitted_at, checked_at })
    expect([f('c', '3', 'x'), f('a', '1'), f('b', '2')].sort(byReceived).map((x) => x.id)).toEqual(['b', 'a', 'c'])
  })
  it('flag every Yes, and read a form with parts missing', () => {
    expect(flagsOf({ data: { health: { glasses: 'Yes', surgery: 'no' }, background: { repeated: 'yes' } } })).toEqual(['Glasses or contact lenses', 'Repeated a year or grade'])
    expect(flagsOf({})).toEqual([])
    expect([yesNo('YES', 'vi'), yesNo(null), showValue('2020-10-05', 'date'), birthdayLine('')]).toEqual(['Có', '', '5 Oct 2020', ''])
  })
  it('name the file to run only when the table is missing', () => {
    expect(enrollmentError(new Error('relation "adm_enrollments" does not exist'))).toMatch(/run supabase/)
    expect(enrollmentError(new Error('Failed to fetch'))).toBe('Failed to fetch')
  })
})
