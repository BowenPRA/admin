// What the editor says where a wrong word could end in a second email to the same families, or in
// someone's words being lost. Drawn to a string: no browser is needed.
import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { NextStep } from '../src/components/newsletter/EditorBits.jsx'
import { AskClaudeModal, ClaudePanel, SuggestionBox } from '../src/components/newsletter/ClaudeBits.jsx'
import GoesOutNotes from '../src/components/newsletter/GoesOutNotes.jsx'
import { fingerprint } from '../src/lib/newsletter/payload.js'

const L = (en) => en
const parts = [{ id: 'p1', type: 'opening', position: 1, data: { en: { heading: 'Hello' }, vi: { heading: 'Chào' }, vi_from: 'Hello' } }]
const issue = { id: 'i', edition: 'post', issue_date: '2027-01-08', status: 'published', settings: {}, email: {} }
issue.settings.published_print = fingerprint(issue, parts)
const step = (job, i = issue) => renderToStaticMarkup(<NextStep issue={i} parts={parts} corners={{ done: 0, total: 0, missing: [] }} L={L} job={job} />)

describe('what to do next', () => {
  it('after the scheduled email has gone, it never asks for a Gmail draft', () => {
    const html = step({ status: 'sent', sent_at: '2027-01-08T09:31:00Z' })
    expect(html).toMatch(/Emailed to families Fri,? 8 Jan, 16:31/)
    expect(html).not.toMatch(/Save the email|Drafts/)
  })
  it('changed after that email, it says that no new email is made', () => {
    const changed = { ...issue, settings: { published_print: 'older' } }
    expect(step({ status: 'sent', sent_at: '2027-01-08T09:31:00Z' }, changed)).toMatch(/no email is made/)
    expect(step(null, changed)).toMatch(/the email match/)
  })
  it('while a schedule waits, it says so and nothing about publishing by hand', () => {
    expect(step({ status: 'ready', send_at: '2027-01-08T09:30:00Z' }, { ...issue, status: 'english_done' })).toMatch(/goes to families by itself/)
    expect(step({ status: 'waiting', send_at: '2027-01-08T09:30:00Z' }, { ...issue, status: 'draft' })).toMatch(/once Seth or Bowen approves it/)
  })
  it('published by hand, with no schedule, it still asks for the email', () => {
    expect(step(null)).toMatch(/Save the email in Gmail/)
    expect(step({ status: 'cancelled' })).toMatch(/Save the email in Gmail/)
  })
})

describe('before an issue goes out', () => {
  const notes = (unread, kb) => renderToStaticMarkup(<GoesOutNotes unread={unread} kb={kb} L={L} />)
  it('names how many parts have Vietnamese nobody has read', () => {
    expect(notes(3, 54)).toMatch(/3 parts have Vietnamese by Claude that nobody has read/)
    expect(notes(1, 54)).toMatch(/1 part has Vietnamese/)
  })
  it('warns over 90 KB, and says nothing when there is nothing to say', () => {
    expect(notes(0, 96.4)).toMatch(/96 KB/)
    expect(notes(0, 90)).toBe('')
  })
})

describe('a suggestion on English that changed since', () => {
  const s = { on: '2026-12-10T05:00:00Z', path: ['en', 'body'], was: '<p>We has a show.</p>', value: '<p>We have a show.</p>', vi_path: ['vi', 'body'], vi_value: '<p>x</p>', why: {} }
  const box = (body) => renderToStaticMarkup(<SuggestionBox part={{ id: 'p', type: 'story', data: { en: { body }, vi: {}, claude: { suggest: { s } } } }} canEdit edit={() => {}} me={{}} L={L} />)
  it('shows the newer words that would go', () => {
    const html = box('<p>We has a show. Bring a hat.</p>')
    expect(html).toMatch(/<del>hat\.<\/del>/)
    expect(html).toMatch(/The words crossed out go if you use it/)
  })
  it('and only the change itself when nothing else moved', () => {
    const html = box('<p>We has a show.</p>')
    expect(html).toMatch(/<del>has<\/del>/)
    expect(html).not.toMatch(/has changed since Claude read it/)
  })
})

describe('the Suggest photos tick', () => {
  const tick = (photos, photosDefault = true) => {
    const html = renderToStaticMarkup(<AskClaudeModal onClose={() => {}} onAsk={() => {}} needVi={0} L={L} photos={photos} photosDefault={photosDefault} />)
    const label = html.split('<label').find((x) => x.includes('Suggest photos'))
    return { on: /checked=""/.test(label), off: /disabled=""/.test(label), text: label }
  }
  it('is ticked for photos of this week, and says how many', () => {
    expect(tick({ n: 40, own: 24 })).toMatchObject({ on: true, off: false })
    expect(tick({ n: 40, own: 24 }).text).toMatch(/the 24 checked photos of this week/)
    expect(tick({ n: 40, own: 24 }, false).on).toBe(false)
  })
  it('is not ticked when there are only last week\u2019s, and says so', () => {
    const t = tick({ n: 24, own: 0 })
    expect(t).toMatchObject({ on: false, off: false })
    expect(t.text).toMatch(/not in the Photos tab yet, or not checked/)
    expect(t.text).toMatch(/last week.{1,8}s 24/)
  })
  it('is closed with no photos, while counting, or when the database is not ready', () => {
    for (const p of [{ n: 0, own: 0 }, null, { n: 0, error: 'Not set up' }]) expect(tick(p)).toMatchObject({ on: false, off: true })
  })
})

describe('a Claude run that died', () => {
  const at = (min) => renderToStaticMarkup(<ClaudePanel issue={{ ...issue, settings: { claude: { status: 'working', started_on: new Date(Date.now() - min * 60000).toISOString() } } }} parts={parts} L={L} />)
  it('can be asked again after 90 minutes', () => {
    expect(at(10)).not.toMatch(/Ask again/)
    expect(at(100)).toMatch(/Ask again/)
  })
})
