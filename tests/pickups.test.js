// Who may collect a student (lib/pickups.js, the Authorized pickups page, the class lists). Made-up names.
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { bannedNow, pickupList, samePerson } from '../src/lib/pickups.js'
import { db } from '../src/lib/db.js'
import { StudentCard } from '../src/pages/Pickups.jsx'

const today = '2026-12-25'
const kid = { id: 's1', full_name: 'Test Child', nickname: 'Testy', family_id: 'f1' }
const family = { id: 'f1', contacts: [{ name: 'Mai Tran', relation: 'Mother', phone: '0900000001' }, { name: 'Paolo Rossi', relation: 'Stepfather', phone: '0900000002' }] }
const row = (more) => ({ id: more.name, student_id: 's1', rule: 'allowed', source: 'form', ...more })
const form = { id: 'e1', student_id: 's1', submitted_at: '2026-10-25T03:00:00Z', data: { parents: [], pickup: [{ name: 'Olga Nanny', relation: 'nanny', phone: '0900000009' }] } }
const listOf = (rows, more = {}) => pickupList(kid, { family, kids: [kid], rows, today, ...more })
const names = (list) => list.map((p) => p.name)

describe('authorized pickups', () => {
  it('knows the same person in another order, without accents or shortened, but not by one word', () => {
    expect(samePerson('Đào Thị Hoa', 'Hoa Dao Thi')).toBe(true)
    expect(samePerson('Christopher Dan Miller', 'Christopher Miller')).toBe(true)
    expect(samePerson('Hoa', 'Đào Thị Hoa')).toBe(false)
    expect(samePerson('', 'Đào Thị Hoa')).toBe(false)
  })
  it('parents may collect with nobody else named, and the page asks for the rest', () => {
    const x = listOf([])
    expect([names(x.parents), x.people, x.status]).toEqual([['Mai Tran', 'Paolo Rossi'], [], 'ask'])
  })
  it('a parent who must not collect leaves the parents, also by first name alone', () => {
    for (const name of ['Paolo Rossi', 'Rossi Paolo', 'Paolo']) {
      const x = listOf([row({ name, rule: 'not_allowed', relation: 'Father' })])
      expect([names(x.parents), names(x.banned)]).toEqual([['Mai Tran'], [name]])
    }
  })
  it('a shared phone number never makes two people one', () => {
    // The stepfather's number is on file under the father's name: the stepfather still shows, the father does not.
    const x = listOf([row({ name: 'Peter Novak', relation: 'Stepfather', phone: '0900000002' }), row({ name: 'Paolo Rossi', rule: 'not_allowed' })])
    expect([names(x.people), names(x.parents), names(x.banned)]).toEqual([['Peter Novak'], ['Mai Tran'], ['Paolo Rossi']])
  })
  it('people on the website form show by themselves until the office changes them', () => {
    expect(names(listOf([], { form }).people)).toEqual(['Olga Nanny'])
    expect(listOf([], { form }).status).toBe('named')
    expect(names(listOf([row({ name: 'Olga Petrova', form_name: 'Olga Nanny' })], { form }).people)).toEqual(['Olga Petrova'])
    expect(names(listOf([row({ name: 'Olga Nanny', rule: 'removed' })], { form }).people)).toEqual([])
    expect(names(listOf([row({ name: 'Olga Nanny', rule: 'not_allowed' })], { form }).people)).toEqual([])
  })
  it('a form person with only a phone number can be taken off', () => {
    const f = { ...form, data: { parents: [], pickup: [{ name: '', phone: '0900 000 077' }] } }
    expect(names(listOf([], { form: f }).people)).toEqual(['0900 000 077'])
    expect(names(listOf([row({ name: '0900 000 077', rule: 'removed' })], { form: f }).people)).toEqual([])
  })
  it('an arrangement ends after its last day', () => {
    const rows = [row({ name: 'Lan Vu', until: '2026-12-25' }), row({ name: 'Minh Vu', until: '2026-12-24' })]
    const x = listOf(rows)
    expect([names(x.people), names(x.past)]).toEqual([['Lan Vu'], ['Minh Vu']])
  })
  it('a parent named again is not listed twice, and a confirmed list says so', () => {
    const x = listOf([row({ name: 'Tran Mai' })], { check: { confirmed_on: '2026-12-20' } })
    expect([names(x.parents), names(x.people), x.status, x.confirmedOn]).toEqual([['Mai Tran', 'Paolo Rossi'], [], 'confirmed', '2026-12-20'])
  })
  it('a parent with no number on file gets the one given with the pick-up list', () => {
    const f = { id: 'f1', contacts: [{ name: 'Mai Tran', email: 'mai@example.com' }] }
    const x = listOf([row({ name: 'Mai Thi Tran', relation: 'Mother', phone: '0900000007' })], { family: f })
    expect([x.parents, x.people]).toEqual([[{ name: 'Mai Tran', email: 'mai@example.com', relation: 'Mother', phone: '0900000007' }], []])
  })
  it('the student window names the ones who must not collect today, not the ones that ended', () => {
    const rows = [row({ name: 'Paolo Rossi', rule: 'not_allowed' }), row({ name: 'Old Rule', rule: 'not_allowed', until: '2026-12-01' }), row({ name: 'Lan Vu' })]
    expect(names(bannedNow(rows, today))).toEqual(['Paolo Rossi'])
    expect(bannedNow(null, today)).toEqual([])
  })
  it('the card puts who must not collect above everyone else', () => {
    const x = listOf([row({ name: 'Paolo Rossi', rule: 'not_allowed' }), row({ name: 'Lan Vu', relation: 'aunt', phone: '0900000003' })])
    const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(StudentCard, { x, t: (k) => k, lang: 'en' })))
    expect(html.indexOf('puBanned')).toBeGreaterThan(-1)
    expect(html.indexOf('puBanned')).toBeLessThan(html.indexOf('puParents'))
    expect(html.match(/Paolo Rossi/g)).toHaveLength(1)
  })
  describe('saving', () => {
    beforeEach(() => localStorage.clear())
    it('a person added for two children is one row each', async () => {
      await db.pickups.add(['s1', 's2'].map((student_id) => ({ student_id, name: 'Lan Vu', rule: 'allowed' })))
      expect((await db.pickups.list()).map((r) => r.student_id)).toEqual(['s1', 's2'])
    })
    it('confirming twice keeps one row, with the later day', async () => {
      await db.pickups.confirm('s1', '2026-12-01')
      await db.pickups.confirm('s1', '2026-12-25')
      expect((await db.pickups.checks()).map((c) => c.confirmed_on)).toEqual(['2026-12-25'])
    })
  })
})
