import { describe, it, expect, beforeEach, vi } from 'vitest'
import { buildIndex, quickFind, standing, phoneDigits, bareNumber, recentStudents, rememberStudent } from '../src/lib/quickFind.js'
import { homeDays, allergyOf } from '../src/lib/homeTrials.js'

// Quick find and Home's trial days. Made-up people only.
const students = [
  { id: 'nhi', full_name: 'Trần Test Nhi', nickname: 'Nhi', level: 'Year 3', status: 'active', student_code: 'S0012', family_id: 'f1', start_date: '2026-09-01' },
  { id: 'bong', full_name: 'Lê Thử An', nickname: 'Bống', level: 'Nursery', status: 'pending', student_code: 'S0120', family_id: 'f1' },
  { id: 'nhip', full_name: 'Nhi Past', nickname: '', level: 'Year 5', status: 'inactive', student_code: 'PAL0007', end_date: '2026-12-17' },
  { id: 'linh', full_name: 'Đỗ Mẫu', nickname: 'Dodo', first_name: 'Annika', level: 'Year 7', status: 'active', student_code: 'S0200', parents_email: 'sample.dad@example.com', parent_phone: '+84 912 000 111 | 0903 222 333' },
]
const families = [{ id: 'f1', name: 'Nhi & Bống’s family', contacts: [{ name: 'Test Mother Hoa', email: 'hoa@example.com', phone: '0905 111 222' }] }]
const pages = [{ to: '/invoices', names: ['Invoices', 'Hóa đơn'] }, { to: '/students', names: ['Students', 'Học viên'] }]
const index = buildIndex({ students, families })
const find = (q, i = index) => quickFind(i, pages, q)
const ids = (q, group = 'students', i = index) => (find(q, i).find((g) => g.id === group)?.items || []).map((x) => x.e.id)
const why = (q) => find(q)[0].items[0].why

describe('quick find', () => {
  it('finds a name without accents or capitals, enrolled before past', () => {
    expect(ids('nhi')).toEqual(['nhi', 'nhip', 'bong']) // the last by the family's name
    expect(ids('BONG')[0]).toBe('bong')
    expect(ids('do mau')).toEqual(['linh'])
    expect(ids('nhi tran')).toEqual(['nhi'])
  })
  it('finds the legal first name and says so', () => {
    expect(ids('annika')).toEqual(['linh'])
    expect(why('annika')).toEqual({ kind: 'firstName', text: 'Annika' })
  })
  it('finds an ID typed in full, as a number or in the old form', () => {
    expect(ids('S0012')).toEqual(['nhi'])
    expect(ids('120')).toEqual(['bong'])
    expect(ids('pal0007')).toEqual(['nhip'])
  })
  it('finds by a parent and says which', () => {
    expect(ids('hoa')).toEqual(['nhi', 'bong'])
    expect(why('hoa')).toEqual({ kind: 'parent', text: 'Test Mother Hoa' })
    expect(why('sample.dad@')).toEqual({ kind: 'email', text: 'sample.dad@example.com' })
    expect(ids('0912000')).toEqual(['linh'])
    expect(ids('+84 912 000')).toEqual(['linh'])
    expect(ids('0905 111')).toEqual(['nhi', 'bong'])
  })
  it('finds both children by the family, the name match first', () => {
    expect(ids('bong')).toEqual(['bong', 'nhi'])
    expect(find('bong')[0].items[1].why.kind).toBe('family')
  })
  it('puts a page first when it fits better, in either language', () => {
    expect(find('invoice')[0]).toMatchObject({ id: 'pages', items: [{ e: { to: '/invoices' } }] })
    expect(ids('hoa don', 'pages')).toEqual(['/invoices'])
    expect(find('zzz')).toEqual([])
    expect(find('  ')).toEqual([])
  })
  it('lists only the leads and forms with no student, and finds the others through the student', () => {
    const office = buildIndex({
      students, families,
      leads: [{ id: 'l1', family: 'Sample Stone', children: 'Pebble (4)', email: 'stone@example.com', stage: 'new' }, { id: 'l2', family: 'Karen Sample', email: 'hoa@example.com', stage: 'enrolled' }],
      forms: [{ id: 'e1', student_name: 'Pebble Stone', parent_name: 'Sample Stone' }, { id: 'e2', student_id: 'linh', student_name: 'Đỗ Mẫu', parent_name: 'Father Sample' }],
    })
    expect(ids('stone', 'leads', office)).toEqual(['l1'])
    expect(ids('pebble', 'forms', office)).toEqual(['e1'])
    expect(ids('karen', 'leads', office)).toEqual([])
    expect(ids('karen', 'students', office)).toEqual(['nhi', 'bong'])
    expect(ids('father', 'students', office)).toEqual(['linh'])
    expect(ids('karen')).toEqual([]) // nothing of the leads without them
  })
  it('stays quick with a few hundred students', () => {
    const many = Array.from({ length: 600 }, (_, i) => ({ ...students[i % 4], id: `x${i}`, full_name: `Sample ${i} Person`, family_id: null }))
    const big = buildIndex({ students: many })
    const from = performance.now()
    for (const q of ['s', 'sa', 'sam', 'samp', '0912', 'person 5']) quickFind(big, pages, q)
    expect((performance.now() - from) / 6).toBeLessThan(50)
  })
  it('reads +84 as 0', () => {
    expect(phoneDigits('+84 912 345 678')).toBe('0912345678')
    expect(phoneDigits('84912345678')).toBe('0912345678')
    expect(phoneDigits('0912')).toBe('0912')
    expect(['Mẹ (0793 000 111)', '+84 912 000 111'].map(bareNumber)).toEqual(['0793 000 111', '+84 912 000 111'])
  })
})

describe('where a student stands', () => {
  const at = (s) => standing({ id: 'x', ...s }, 'en', '2026-12-23')
  it('says it in a word and a date', () => {
    expect(at({ status: 'active', start_date: '2026-09-01' }).key).toBe('enrolled')
    expect(at({ status: 'active', start_date: '2026-12-29' })).toMatchObject({ key: 'qfStarts', vars: { date: '29 Dec' } })
    expect(at({ status: 'pending', trial_from: '2027-01-05' })).toMatchObject({ key: 'qfTrial', vars: { dates: '5 Jan' } })
    expect(at({ status: 'pending', trial_from: '2026-12-22', trial_to: '2026-12-24' }).key).toBe('qfTrialNow')
    expect(at({ status: 'inactive', end_date: '2026-12-17' })).toMatchObject({ key: 'qfLeft', vars: { date: '17 Dec' } })
    expect(at({ status: 'inactive' }).key).toBe('past')
  })
})

describe('the last students opened', () => {
  beforeEach(() => {
    const kept = {}
    vi.stubGlobal('localStorage', { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = String(v) } })
  })
  it('newest first, each once, six at most', () => {
    for (const id of ['a', 'b', 'c', 'a', 'd', 'e', 'f', 'g']) rememberStudent(id)
    expect(recentStudents()).toEqual(['g', 'f', 'e', 'd', 'a', 'c'])
  })
})

describe('Home’s trial days and new students', () => {
  const today = '2026-12-23'
  const kid = (id, more) => ({ id, full_name: id, level: 'Year 1', status: 'pending', ...more })
  const list = [
    kid('Zed', { family_id: 'f', trial_from: '2027-01-05', trial_to: '2027-01-07' }),
    kid('Moe', { trial_from: '2027-01-05' }),
    kid('Abe', { family_id: 'f', trial_from: '2027-01-05' }),
    kid('Now', { trial_from: '2026-12-22', trial_to: '2026-12-24' }),
    kid('Over', { trial_from: '2026-12-16' }),
    kid('Starter', { status: 'active', start_date: '2027-01-11', level: 'Year 3' }),
    kid('Typed', { start_date: today, created_at: '2026-12-23T02:00:00Z' }), // today only because the form fills it in
    kid('Gone', { status: 'inactive', start_date: '2027-01-11' }),
  ]
  const shape = (days) => days.map((d) => [d.id, d.rows.map((x) => x.s.id)])
  it('groups by first day, brothers and sisters together, trials that are over first', () => {
    expect(shape(homeDays(list, { today, withEnded: true }))).toEqual([['ended', ['Over']], [today, ['Now']], ['2027-01-05', ['Abe', 'Zed', 'Moe']], ['2027-01-11', ['Starter']]])
  })
  it('keeps a teacher to their classes', () => {
    expect(shape(homeDays(list, { today, groups: ['Year 3'] }))).toEqual([['2027-01-11', ['Starter']]])
  })
  it('does not take "Không" for an allergy', () => {
    expect(['Không', 'No', 'N/A', 'none.', '', null].map((allergies) => allergyOf({ allergies }))).toEqual(['', '', '', '', '', ''])
    expect(allergyOf({ allergies: 'No nuts' })).toBe('No nuts')
  })
})
