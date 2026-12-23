import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { KINDS, SUBJECTS, fileUrl, forClasses, matches, myClasses } from '../src/lib/assessments.js'

const catalog = JSON.parse(readFileSync(new URL('../public/assessments/catalog.json', import.meta.url), 'utf8'))
const find = (q) => catalog.items.filter((i) => matches(i, q))
const review = { title: 'Quarter 1 assessment · Units 1–3', years: [7], subject: 'math', kind: 'progress_review', session: 'Quarter 1, 2026-27', source: 'PRA', files: [{ part: 'test', label: 'Test paper' }] }
const packet = { ...review, title: 'Quarter 2 review packet · Units 4–6', kind: 'review_packet', session: 'Quarter 2, 2026-27' }

describe('searching the assessments', () => {
  it('finds PRA\'s quarter assessments the way people ask for them', () => {
    expect(matches(review, 'q1')).toBe(true)
    expect(matches(review, 'Q1 reviews')).toBe(true)
    expect(matches(review, 'y7 maths quarter 1')).toBe(true)
    expect(matches(review, 'units 1-3')).toBe(true)
    expect(matches(review, 'q2')).toBe(false)
  })
  it('a packet is found under its own quarter only', () => {
    expect(matches(packet, 'q2 packet')).toBe(true)
    expect(matches(packet, 'q1')).toBe(false)
  })
  it('on the real list', () => {
    expect(find('q1').map((i) => i.kind).sort()).toEqual(['progress_review', 'progress_review', 'review_packet', 'review_packet'])
    expect(find('y5 maths unit tests').length).toBe(find('y5 maths unit test').length)
    expect(find('y5 maths unit 3').every((i) => i.subject === 'math' && i.years.includes(5))).toBe(true)
    expect(find('lớp 5 toán').length).toBeGreaterThan(0)
    expect(find('lop 5 toan')).toEqual(find('Year 5 maths'))
    expect(find('checkpoint 2024').every((i) => i.kind === 'checkpoint')).toBe(true)
    expect(find('zzz')).toEqual([])
  })
  it('a bare number is a unit or paper, never the year', () => {
    expect(matches({ ...review, title: 'End-of-unit test 2', session: undefined }, '7')).toBe(false)
  })
})

describe('the list itself', () => {
  it('every row can be shown: known subject and type, a file with a Drive address, its own slug', () => {
    expect(catalog.items.length).toBeGreaterThan(500)
    expect(catalog.items.filter((i) => !SUBJECTS.includes(i.subject) || !KINDS[i.kind] || !i.years?.length || !i.files?.length)).toEqual([])
    expect(catalog.items.flatMap((i) => i.files).filter((f) => !f.id).map((f) => f.drive)).toEqual([])
    expect(new Set(catalog.items.map((i) => i.slug)).size).toBe(catalog.items.length)
  })
  it('a file with no address opens a Drive search for its name', () => {
    expect(fileUrl({ id: 'abc' })).toBe('https://drive.google.com/file/d/abc/view')
    expect(fileUrl({ drive: 'Maths/Year 5/End of unit/Y5 Maths - Test.pdf' })).toBe(`https://drive.google.com/drive/search?q=${encodeURIComponent('"Y5 Maths - Test"')}`)
  })
})

describe('my classes', () => {
  it('only Maths, Science and English, Years 1 to 9', () => {
    const mine = myClasses(['math:Year 5', 'cooking:Year 5', 'english:Kindergarten', 'science:Upper Secondary'])
    expect(mine).toEqual([{ subject: 'math', year: 5 }])
    expect(forClasses({ subject: 'math', years: [4, 5] }, mine)).toBe(true)
    expect(forClasses({ subject: 'science', years: [5] }, mine)).toBe(false)
    expect(myClasses(undefined)).toEqual([])
  })
})
