import { describe, it, expect } from 'vitest'
import { checklistFor, startDateWarnings, withOpenSteps, parentEmails } from '../src/lib/onboarding.js'

// The new-student checklist (lib/onboarding.js). Made-up people only.
const TODAY = '2026-11-20'
const pending = (extra = {}) => ({ id: 's1', full_name: 'Test Student', level: 'Year 3', status: 'pending', student_code: 'S0100', start_date: '2026-11-23', is_new: true, ...extra })
const line = (r, id) => r.lines.find((l) => l.id === id)
const loaded = { invoices: [], enrollments: [], leads: [] }

describe('start date warnings', () => {
  it('offers the day and month the other way round when that fits better', () => {
    // 11 August typed as 8 November, for a student already enrolled in September.
    const s = pending({ status: 'active', start_date: '2026-11-08' })
    expect(startDateWarnings(s, null, 'en', '2026-09-20').map(([k]) => k)).toContain('obStartSwap')
  })
  it('says nothing about a day that has no other way round', () => {
    const s = pending({ status: 'active', start_date: '2026-11-23' })
    expect(startDateWarnings(s, null, 'en', '2026-09-20').map(([k]) => k)).not.toContain('obStartSwap')
  })
  it('counts a form sent before 7 in the morning on its own day in Vietnam', () => {
    const form = { submitted_at: '2026-11-22T23:30:00+00:00', data: {} } // 23 November, 06:30 in Hội An
    expect(startDateWarnings(pending({ start_date: '2026-11-22' }), form, 'en', TODAY).map(([k]) => k)).toContain('obStartBeforeForm')
    const r = checklistFor(pending(), { ...loaded, enrollments: [{ id: 'f1', student_id: 's1', ...form }] }, 'en', TODAY)
    expect(line(r, 'form').detail[1].date).toBe('23 Nov')
  })
})

describe('lines from lists that have not been read', () => {
  it('leaves out the form, invoice, fee and lead lines until their lists are in', () => {
    const r = checklistFor(pending({ is_new: false }), {}, 'en', TODAY)
    for (const id of ['form', 'invoice', 'fee', 'lead']) expect(line(r, id), id).toBeUndefined()
  })
  it('shows them open once the lists are in and empty', () => {
    const r = checklistFor(pending({ is_new: false }), loaded, 'en', TODAY)
    for (const id of ['form', 'invoice', 'fee', 'lead']) expect(line(r, id)?.state, id).toBe('open')
  })
})

describe('the trial email line', () => {
  const sent = (from, to) => pending({ trial_from: from, trial_to: to, onboarding: { steps: { trial_mail: { at: '2026-11-10T03:00:00Z', for: from, to: 'parent@example.com' } } } })
  it('can be written again while the trial has not ended, not after', () => {
    expect(line(checklistFor(sent('2026-11-25', '2026-11-26'), loaded, 'en', TODAY), 'trial_mail')).toMatchObject({ state: 'done', actions: ['trialMail'] })
    expect(line(checklistFor(sent('2026-11-12', '2026-11-13'), loaded, 'en', TODAY), 'trial_mail')).toMatchObject({ state: 'done', actions: [] })
  })
})

describe('counts', () => {
  it('info lines are not steps, warnings count as done, past students have no checklist', () => {
    const r = checklistFor(pending(), loaded, 'en', TODAY)
    expect(r.total).toBe(r.lines.filter((l) => l.state !== 'info').length)
    expect(r.open).toBe(r.lines.filter((l) => l.state === 'open').length)
    const list = [pending(), { ...pending({ id: 's2' }), status: 'inactive' }, { ...pending({ id: 's3' }), status: 'active' }, { ...pending({ id: 's4' }), status: 'active', onboarding: { started_at: 'x' } }]
    expect(withOpenSteps(list, loaded, TODAY).map((x) => x.s.id)).toEqual(['s1', 's4'])
  })
})

describe('parent addresses', () => {
  const fam = { id: 'f1', email: 'mum@example.com', contacts: [{ name: 'Test Mother', email: 'Mum@example.com' }, { name: 'Test Father', email: 'dad@example.com' }] }
  it('come from the family, never from the student once there is a family with addresses', () => {
    const s = pending({ family_id: 'f1', parents_email: 'old@example.com' })
    expect(parentEmails(s, fam, [s])).toEqual(['mum@example.com', 'dad@example.com'])
    expect(parentEmails(s, null, [s])).toEqual(['old@example.com'])
  })
})
