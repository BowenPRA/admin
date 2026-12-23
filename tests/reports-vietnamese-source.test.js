// What a report's Vietnamese was made from: when a box counts as out of date, and saving before
// the database file has run (a make-believe Supabase that does not have the new columns yet).
import { beforeEach, describe, expect, it, vi } from 'vitest'

const world = vi.hoisted(() => ({ hasColumns: false, rows: {}, writes: [] }))
vi.mock('../src/lib/supabaseClient.js', () => {
  class Query {
    constructor(t) { this.t = t }
    update(f) { this.fields = f; return this }
    upsert(rows) { this.fields = rows[0]; return this }
    eq() { return this }
    select() { return this }
    maybeSingle() { this.one = true; return this }
    then(ok, no) {
      const col = !world.hasColumns && Object.keys(this.fields).find((k) => k.endsWith('_vi_from'))
      world.writes.push(Object.keys(this.fields))
      if (world.refuse) return Promise.resolve({ data: null, error: { message: world.refuse } }).then(ok, no)
      if (col) return Promise.resolve({ data: null, error: { message: `Could not find the '${col}' column of '${this.t}' in the schema cache` } }).then(ok, no)
      const row = (world.rows[this.t] = { ...world.rows[this.t], ...this.fields })
      return Promise.resolve({ data: this.one ? row : [row], error: null }).then(ok, no)
    }
  }
  return { hasSupabase: true, supabase: { from: (t) => new Query(t) } }
})

import { db } from '../src/lib/db.js'
import { stillFits, viCounts, viPatch, viState } from '../src/lib/report/viSource.js'

describe('where a Vietnamese box stands', () => {
  const row = (en, viText, from) => ({ comment: en, comment_vi: viText, ...(from !== undefined && { comment_vi_from: from }) })
  it('says when the English has changed since, and not for spaces or line breaks', () => {
    expect(viState(row('Reads well.', 'Đọc tốt.', 'Reads well.'), 'comment')).toBe('ok')
    expect(viState(row('Reads very well.', 'Đọc tốt.', 'Reads well.'), 'comment')).toBe('changed')
    expect(viState(row(' Reads\n well. ', 'Đọc tốt.', 'Reads well.'), 'comment')).toBe('ok')
    expect(viState(row('Reads well.', ' ', 'Reads.'), 'comment')).toBe('missing')
    expect(viState(row('', 'Đọc tốt.', 'Reads well.'), 'comment')).toBe('empty')
    expect(viState(undefined, 'description')).toBe('empty')
  })
  it('never marks Vietnamese that has no record of its English', () => {
    for (const from of [undefined, null, '']) expect(viState(row('Anything at all.', 'Đọc tốt.', from), 'comment')).toBe('ok')
  })
  it('counts a card’s boxes', () => {
    expect(viCounts([[row('a', 'b', 'a'), 'comment'], [row('a', 'b', 'x'), 'comment'], [row('a', ''), 'comment'], [row('', ''), 'comment']])).toEqual({ needed: 3, missing: 1, changed: 1 })
  })
})

describe('typing in a Vietnamese box', () => {
  it('notes the English it goes with, also over Vietnamese that had no record', () => {
    expect(viPatch({ comment: 'Reads well.' }, 'comment', 'Đọc')).toEqual({ comment_vi: 'Đọc', comment_vi_from: 'Reads well.' })
    expect(viPatch({ comment: 'Reads well.', comment_vi: 'Đọc' }, 'comment', 'Đọc tốt')).toEqual({ comment_vi: 'Đọc tốt', comment_vi_from: 'Reads well.' })
  })
  it('a small correction does not hide that the English changed; the button does', () => {
    let row = { comment: 'Reads very well.', comment_vi: 'Đọc tốt', comment_vi_from: 'Reads well.' }
    row = { ...row, ...viPatch(row, 'comment', 'Đọc tốt.') }
    expect(viState(row, 'comment')).toBe('changed')
    row = { ...row, ...stillFits(row, 'comment') }
    expect(row).toEqual({ comment: 'Reads very well.', comment_vi: 'Đọc tốt.', comment_vi_from: 'Reads very well.' })
    expect(viState(row, 'comment')).toBe('ok')
  })
  it('an emptied box written again starts from the English of now', () => {
    let row = { comment: 'New.', comment_vi: 'Cũ', comment_vi_from: 'Old.' }
    row = { ...row, ...viPatch(row, 'comment', '') }
    row = { ...row, ...viPatch(row, 'comment', 'M') }
    expect(viState(row, 'comment')).toBe('ok')
  })
})

describe('before supabase/updates-2026-12-23-report-vi.sql has run', () => {
  beforeEach(() => { Object.assign(world, { hasColumns: false, rows: {}, writes: [], refuse: null }) })
  it('the Vietnamese is saved without its record, on all three tables', async () => {
    await db.sections.patch('s1', { comment_vi: 'Đọc tốt.', comment_vi_from: 'Reads well.' })
    await db.reports.patch('r1', { homeroom_note_vi: 'Vui vẻ.', homeroom_note_vi_from: 'Cheerful.' })
    await db.courseNotes.save({ year_group: 'Year 3', subject_key: 'math', description_vi: 'Phân số.', description_vi_from: 'Fractions.' })
    await db.courseNotes.patch('n1', { description_vi: 'Số học.', description_vi_from: 'Number.' })
    expect(world.rows).toMatchObject({ adm_report_sections: { comment_vi: 'Đọc tốt.' }, adm_reports: { homeroom_note_vi: 'Vui vẻ.' }, adm_course_notes: { description_vi: 'Số học.' } })
    expect(Object.values(world.rows).flatMap(Object.keys).filter((k) => k.endsWith('_from'))).toEqual([])
  })
  it('an ordinary save is sent once, and any other refusal is still an error', async () => {
    await db.sections.patch('s1', { comment: 'Reads well.' })
    expect(world.writes.length).toBe(1)
    world.refuse = 'permission denied for table adm_report_sections'
    await expect(db.sections.patch('s1', { comment_vi: 'x', comment_vi_from: 'y' })).rejects.toThrow(/permission denied/)
    expect(world.writes.length).toBe(2)
  })
  it('once it has run, the record is kept', async () => {
    world.hasColumns = true
    await db.sections.patch('s1', { comment_vi: 'Đọc tốt.', comment_vi_from: 'Reads well.' })
    expect(world.rows.adm_report_sections.comment_vi_from).toBe('Reads well.')
    expect(world.writes.length).toBe(1)
  })
})
