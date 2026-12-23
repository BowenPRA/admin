// "Use this", "Keep mine" and Undo on what Claude suggested: right part, right box, and never
// over words someone wrote since.
import { describe, it, expect } from 'vitest'
import { acceptEdits, keepEdits, viCorrected, suggestionStale, openSuggestions, formatUndoable, formatUndoEdits, viToRead, viUnread, claudeBusy, claudeStale, draftLikely } from '../src/lib/newsletter/claude.js'
import { applyEdit } from '../src/lib/newsletter/data.js'
import { enSnapshot, viState } from '../src/lib/newsletter/payload.js'

const me = { email: 'office@pra.test' }
const T = '2026-12-10T05:00:00Z'
const run = (part, edits) => ({ ...part, data: edits.reduce((d, [p, v, del]) => applyEdit(d, p, v, del), part.data) })
const base = (more = {}) => {
  const p = { id: 'p1', type: 'story', data: { en: { heading: 'Showcase', body: '<p>We has a show.</p>' }, vi: { heading: 'Showcase', body: '<p>Chúng tôi có buổi diễn.</p>' }, photos: [], ...more } }
  p.data.vi_from = enSnapshot(p)
  return p
}
const s = { id: 's1', on: T, path: ['en', 'body'], was: '<p>We has a show.</p>', value: '<p>We have a show.</p>', vi_path: ['vi', 'body'], vi_value: '<p>Chúng tôi có một buổi diễn.</p>', why: {} }
const claudeWrote = (body, on = '2026-12-10T05:02:00Z') => ({ claude: { vi: { on, text: { heading: 'Showcase', body }, items: {}, read: null }, suggest: { s1: s } } })

describe('Use this', () => {
  it('puts the English and Claude’s Vietnamese in, and the part stays up to date', () => {
    const p = run(base(claudeWrote('<p>Chúng tôi có buổi diễn.</p>')), acceptEdits(base(claudeWrote('<p>Chúng tôi có buổi diễn.</p>')), s, me))
    expect(p.data.en.body).toBe(s.value)
    expect(p.data.vi.body).toBe(s.vi_value)
    expect(p.data.en.heading).toBe('Showcase')
    expect(viState(p).kind).toBe('ok')
    expect(openSuggestions(p)).toEqual([])
  })

  it('leaves Vietnamese someone corrected after Claude wrote it, and shows the part as changed', () => {
    const p0 = base(claudeWrote('<p>Chúng tôi có buổi diễn sai.</p>')) // Claude's words differ from what is there now
    expect(viCorrected(p0, s)).toBe(true)
    const p = run(p0, acceptEdits(p0, s, me))
    expect(p.data.en.body).toBe(s.value)
    expect(p.data.vi.body).toBe('<p>Chúng tôi có buổi diễn.</p>')
    expect(viState(p).kind).toBe('changed')
  })

  it('Vietnamese corrected before this run is what Claude read, so its new one is used', () => {
    const p0 = base(claudeWrote('<p>Cũ.</p>', '2026-12-09T05:00:00Z'))
    expect(viCorrected(p0, s)).toBe(false)
    expect(run(p0, acceptEdits(p0, s, me)).data.vi.body).toBe(s.vi_value)
  })

  it('a part already waiting for Vietnamese stays flagged', () => {
    const p0 = base()
    p0.data.vi_from = 'older English'
    expect(viState(run(p0, acceptEdits(p0, s, me))).kind).toBe('changed')
  })

  it('knows when the English changed since Claude read it', () => {
    expect(suggestionStale(base(), s)).toBe(false)
    expect(suggestionStale(run(base(), [[['en', 'body'], '<p>We has a show. Bring a hat.</p>']]), s)).toBe(true)
    // only the formatting changed: the words Claude read are still there
    expect(suggestionStale(run(base(), [[['en', 'body'], '<p><b>We has a show.</b></p>']]), s)).toBe(false)
  })
})

describe('Keep mine', () => {
  it('changes no text and puts the suggestion away', () => {
    const p0 = base(claudeWrote('<p>x</p>'))
    const p = run(p0, keepEdits(s, me))
    expect([p.data.en, p.data.vi]).toEqual([p0.data.en, p0.data.vi])
    expect(openSuggestions(p)).toEqual([])
  })
})

describe('Formatting: Undo', () => {
  const p0 = base({ claude: { format: { on: T, fields: [{ path: ['en', 'body'], was: '<p>- a<br>- b</p>', now: '<ul><li>a</li><li>b</li></ul>' }], read: null, undone: null } } })
  p0.data.en.body = '<ul><li>a</li><li>b</li></ul>'
  it('puts back what was there', () => {
    expect(formatUndoable(p0)).toBe(true)
    const p = run(p0, formatUndoEdits(p0, me))
    expect(p.data.en.body).toBe('<p>- a<br>- b</p>')
    expect(formatUndoable(p)).toBe(false)
  })
  it('is not offered once someone changed that text', () => {
    expect(formatUndoable(run(p0, [[['en', 'body'], '<ul><li>a</li><li>c</li></ul>']]))).toBe(false)
  })
})

describe('where Claude is', () => {
  const at = (min) => ({ settings: { claude: { status: 'working', started_on: new Date(Date.now() - min * 60000).toISOString() } } })
  it('a run that died can be asked again after 90 minutes, as the database allows', () => {
    expect([claudeBusy(at(10)), claudeStale(at(10))]).toEqual([true, false])
    expect([claudeBusy(at(91)), claudeStale(at(91))]).toEqual([false, true])
    expect(claudeBusy({ settings: { claude: { status: 'requested' } } })).toBe(true)
    expect(claudeBusy({ settings: {} })).toBe(false)
  })
  it('Vietnamese by Claude is unread until someone reads it', () => {
    expect(viUnread(base(claudeWrote('x')))).toBe(true)
    expect(viUnread(base())).toBe(false)
  })
  it('counts such parts among those that go out: not a hidden or empty one, nor one somebody has read', () => {
    const wrote = claudeWrote('x').claude
    const read = { ...wrote, vi: { ...wrote.vi, read: { by: 'office@pra.test', on: T } } }
    const parts = [
      { ...base({ claude: wrote }), id: 'a', position: 1 },
      { ...base({ claude: read }), id: 'b', position: 2 },
      { id: 'c', type: 'class', position: 3, data: { en: { body: '<p>Hi.</p>' }, vi: { body: '<p>Chào.</p>' }, claude: wrote } }, // hidden for now (HIDDEN_PARTS)
      { id: 'd', type: 'story', position: 4, data: { en: {}, vi: {}, claude: wrote } },
      { ...base(), id: 'e', position: 5 },
    ]
    expect(viToRead({ settings: {} }, parts).map((p) => p.id)).toEqual(['a'])
  })
  it('a draft is offered on a mostly empty Early Years issue only', () => {
    const empty = [{ type: 'opening', data: { en: {} } }]
    expect(draftLikely({ edition: 'ey' }, empty)).toBe(true)
    expect(draftLikely({ edition: 'post' }, empty)).toBe(false)
  })
})
