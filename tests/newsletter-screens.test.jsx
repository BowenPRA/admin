// What the editor says where a wrong word could end in a second email to the same families, or in
// someone's words being lost. Drawn to a string: no browser is needed.
import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { NextStep } from '../src/components/newsletter/EditorBits.jsx'
import { ClaudePanel, SuggestionBox } from '../src/components/newsletter/ClaudeBits.jsx'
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
  it('while a schedule waits, it says so and nothing about publishing by hand', () => {
    expect(step({ status: 'ready', send_at: '2027-01-08T09:30:00Z' }, { ...issue, status: 'english_done' })).toMatch(/goes to families by itself/)
    expect(step({ status: 'waiting', send_at: '2027-01-08T09:30:00Z' }, { ...issue, status: 'draft' })).toMatch(/once Seth or Bowen approves it/)
  })
  it('published by hand, with no schedule, it still asks for the email', () => {
    expect(step(null)).toMatch(/Save the email in Gmail/)
    expect(step({ status: 'cancelled' })).toMatch(/Save the email in Gmail/)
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

describe('a Claude run that died', () => {
  const at = (min) => renderToStaticMarkup(<ClaudePanel issue={{ ...issue, settings: { claude: { status: 'working', started_on: new Date(Date.now() - min * 60000).toISOString() } } }} parts={parts} L={L} />)
  it('can be asked again after 90 minutes', () => {
    expect(at(10)).not.toMatch(/Ask again/)
    expect(at(100)).toMatch(/Ask again/)
  })
})
