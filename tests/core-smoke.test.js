import { describe, it, expect } from 'vitest'

// Every module in src/lib loads on its own: catches a bad import or a crash at load.
const mods = import.meta.glob(['../src/lib/**/*.{js,jsx}', '../src/data/*.js'])
describe('lib modules load', () => {
  for (const [path, load] of Object.entries(mods)) it(path.replace('../src/', ''), async () => { expect(await load()).toBeTruthy() }, 30000)
})

describe('offline database', () => {
  it('is the browser store, never Supabase', async () => {
    const { dbMode, db } = await import('../src/lib/db.js')
    expect(dbMode).toBe('local')
    const s = await db.students.save({ full_name: 'Test Student', level: 'Year 3' })
    expect((await db.students.list()).map((x) => x.id)).toEqual([s.id])
  })
})
