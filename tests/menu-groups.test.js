// The menu on the left: its groups, who sees which page, and folding (src/lib/navPages.js).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { NAV, canFold, isFolded, navFor, rowsOf, under } from '../src/lib/navPages.js'
import { tFor } from '../src/lib/i18n.jsx'

const office = { all: true, office: true, head: true, eca: true, staff: true, lessons: true }
const teacher = { all: true, teacher: true, staff: true }
const pages = (can) => navFor(can).flatMap((s) => s.pages.map((p) => p.to))
const group = (can, id) => navFor(can).find((s) => s.id === id)

describe('the menu', () => {
  it('has every page once, for the office and for a teacher', () => {
    for (const can of [office, teacher]) expect(new Set(pages(can)).size).toBe(pages(can).length)
    expect(pages(office)).toHaveLength(26)
    expect(pages(teacher)).toEqual(['/', '/students', '/attendance', '/schedule', '/cover', '/trials', '/birthdays', '/reports', '/assessments', '/newsletter', '/signatures'])
  })
  it('opens only pages the app has, each with a name in both languages', () => {
    const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
    for (const s of NAV) {
      for (const p of s.pages) if (p.to !== '/') expect(app).toContain(`path="${p.to}"`)
      for (const key of [s.label, ...s.pages.map((p) => p.label)].filter(Boolean)) for (const lang of ['en', 'vi']) expect(tFor(lang)(key)).not.toBe(key)
    }
  })
  it('knows the page you are on, and pages under it', () => {
    expect([under('/', '/'), under('/students', '/'), under('/invoices/new', '/invoices'), under('/menus', '/menu')]).toEqual([true, false, true, false])
  })
})

describe('folding a group', () => {
  it('starts with only the office\'s Setup folded', () => {
    expect(navFor(office).filter((s) => isFolded(s)).map((s) => s.id)).toEqual(['setup'])
    expect(navFor(teacher).filter((s) => isFolded(s))).toEqual([])
  })
  it('keeps the page you are on in sight, and what was chosen on the device', () => {
    const setup = group(office, 'setup')
    expect(rowsOf(setup, {}, '/teachers').map((p) => p.to)).toEqual(['/teachers'])
    expect(rowsOf(setup, {}, '/')).toEqual([])
    expect(rowsOf(setup, { setup: false }, '/')).toHaveLength(4)
    expect(rowsOf(group(office, 'office'), { office: true }, '/invoices/new').map((p) => p.to)).toEqual(['/invoices'])
  })
  it('leaves the pages at the top and a group of one alone', () => {
    expect([canFold(group(office, 'main')), canFold(group(teacher, 'setup')), isFolded(group(teacher, 'setup'), { setup: true })]).toEqual([false, false, false])
  })
})
