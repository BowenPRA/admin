import { beforeEach, describe, it, expect, vi } from 'vitest'

// Student logins (PRA Learn): the live answers, through a stand-in for Supabase.
const fake = vi.hoisted(() => ({ invoke: null }))
vi.mock('../src/lib/supabaseClient.js', () => ({ hasSupabase: true, supabase: { functions: { invoke: (name, opts) => fake.invoke(name, opts) } } }))
const learn = await import('../src/lib/learn.js')

const httpError = (status, body) => ({ name: 'FunctionsHttpError', message: 'Edge Function returned a non-2xx status code', context: { status, json: async () => body } })
beforeEach(() => { fake.invoke = null })

describe('making logins', () => {
  it('asks for one student by id and gives back that student\'s card', async () => {
    fake.invoke = vi.fn(async () => ({ data: { made: [{ student_id: 's1', name: 'An', username: 'an', pin: '024' }], failed: [] }, error: null }))
    const res = await learn.makeLogins('math:Year 5', ['s1'])
    expect(fake.invoke).toHaveBeenCalledWith('learn-accounts', { body: { action: 'make', class_key: 'math:Year 5', student_ids: ['s1'] } })
    expect(res.made[0]).toMatchObject({ student_id: 's1', pin: '024' })
  })
  it('shows the function\'s own words when it refuses', async () => {
    fake.invoke = async () => ({ data: null, error: httpError(403, { error: 'Only office can do this.' }) })
    await expect(learn.resetPin('s1')).rejects.toThrow('Only office can do this.')
  })
  it('a function that is not there says so', async () => {
    fake.invoke = async () => ({ data: null, error: httpError(404, {}) })
    await expect(learn.resetPin('s1')).rejects.toThrow('has not been deployed')
  })
  it('a dropped connection is not called "not set up"', async () => {
    fake.invoke = async () => ({ data: null, error: { name: 'FunctionsFetchError', message: 'Failed to send a request to the Edge Function', context: new TypeError('Failed to fetch') } })
    await expect(learn.makeLogins('math:Year 5')).rejects.toThrow(/could not be reached.*connection/i)
  })
})

describe('who may manage a login (display only)', () => {
  const student = { id: 's1', level: 'Year 5' }
  it('office, head teachers and the student\'s teachers', () => {
    expect(learn.canManageStudent({ access: 'admin' }, student)).toBe(true)
    expect(learn.canManageStudent({ access: 'teacher', subjects: ['math:Year 5'] }, student)).toBe(true)
    expect(learn.canManageStudent({ access: 'teacher', subjects: ['math:Year 6'] }, student)).toBe(false)
    expect(learn.canManageStudent({ access: 'teacher', subjects: ['math:Year 6'] }, { id: 's2' })).toBe(false)
    expect(learn.canManageStudent(null, student)).toBe(false)
  })
  it('the class a login is made through', () => {
    expect(learn.classForStudent({ access: 'teacher', subjects: ['math:Year 6', 'math:Year 5'] }, student)).toBe('math:Year 5')
    expect(learn.classForStudent({ access: 'teacher', subjects: ['math:Year 6'] }, student, ['english:Year 5'])).toBe('')
    expect(learn.classForStudent({ access: 'admin' }, student, ['english:Year 5'])).toBe('english:Year 5')
    expect(learn.classForStudent({ access: 'admin' }, { id: 's1' })).toBe('')
  })
  it('new logins are for Year 1 and up, and not for Past students', () => {
    expect(learn.canHaveLogin({ level: 'Year 1', status: 'pending' })).toBe(true)
    expect(learn.canHaveLogin({ level: 'Upper Secondary', status: 'active' })).toBe(true)
    expect(learn.canHaveLogin({ level: 'Year 5', status: 'inactive' })).toBe(false)
    expect(learn.canHaveLogin({ level: 'Kindergarten', status: 'active' })).toBe(false)
    expect(learn.canHaveLogin({ level: 'Nursery', status: 'active' })).toBe(false)
  })
})

describe('login cards', () => {
  it('every card has a place, at most 24 to a page', () => {
    for (const n of [1, 8, 9, 12, 13, 24, 25, 48, 49]) {
      const l = learn.cardLayout(n)
      expect(l.perSheet * l.sheets, `${n} cards`).toBeGreaterThanOrEqual(n)
      expect(l.perSheet).toBeLessThanOrEqual(24)
    }
    expect(learn.cardLayout(25).sheets).toBe(2)
  })
})

describe('the function\'s rules, offline', () => {
  const setup = async (students) => {
    const { db } = await import('../src/lib/db.js')
    for (const s of students) await db.students.save({ level: 'Year 5', status: 'active', ...s })
    return { ids: (await db.students.list()).map((s) => s.id), off: await import('../src/lib/learnOffline.js') }
  }
  it('two nicknames that come out the same: the second is refused and named, the code is the student number', async () => {
    // lib/db.js is in Supabase mode here (the stand-in above), so the offline file is given its own store.
    vi.resetModules()
    vi.doMock('../src/lib/supabaseClient.js', () => ({ hasSupabase: false, supabase: null }))
    const { off, ids } = await setup([{ full_name: 'An Nguyen', nickname: 'Ân', student_code: 'S0024' }, { full_name: 'Test Student', nickname: 'an', student_code: 'S0140' }])
    const res = await off.offlineAccounts({ action: 'make', class_key: 'math:Year 5', student_ids: ids })
    expect(res.made.map((m) => [m.name, m.username, m.pin])).toEqual([['Ân', 'an', '024']])
    expect(res.failed.map((f) => f.name)).toEqual(['an'])
    // Made once: asking again makes nothing, and says nothing failed for the one who has it.
    const again = await off.offlineAccounts({ action: 'make', class_key: 'math:Year 5', student_ids: [res.made[0].student_id] })
    expect(again).toEqual({ made: [], failed: [] })
    vi.doUnmock('../src/lib/supabaseClient.js')
  })
})
