// Autosave on the report editor: nothing a teacher types may be lost or put back.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createAutosave, savesSettled, takeUnsaved, onTabClose, skillField, withReportFields, reportFields, saveReportFields } from '../src/lib/report/autosave.js'
import { db } from '../src/lib/db.js'

const tick = (ms) => vi.advanceTimersByTimeAsync(ms)
/** A pretend database row whose saves can be slow or refused. */
function row(start = {}) {
  const r = { data: { ...start }, calls: [], fail: 0, wait: 0 }
  r.save = async (fields) => {
    r.calls.push(fields)
    if (r.wait) await new Promise((ok) => setTimeout(ok, r.wait))
    if (r.fail > 0) { r.fail--; throw new Error('Failed to fetch') }
    Object.assign(r.data, fields)
  }
  return r
}
/** Types into an editor as the page does: the box first, then the queue. */
const editor = (auto, r, screen = {}) => ({ screen, type: (fields) => { Object.assign(screen, fields); auto.queue('section:1', fields, r.save, () => screen) } })

beforeEach(() => { vi.useFakeTimers(); vi.spyOn(console, 'error').mockImplementation(() => {}) })
afterEach(async () => { await vi.runAllTimersAsync(); vi.useRealTimers(); vi.restoreAllMocks() })

describe('saving', () => {
  it('sends only the changed fields, once, after a pause', async () => {
    const auto = createAutosave(); const states = []
    auto.open((s) => states.push(s))
    const r = row({ comment: 'old', level: 3 }); const e = editor(auto, r)
    e.type({ comment: 'n' }); await tick(500); e.type({ comment: 'ne' }); await tick(500); e.type({ comment: 'new' })
    await tick(1000)
    expect(r.calls).toEqual([{ comment: 'new' }])
    expect(r.data).toEqual({ comment: 'new', level: 3 })
    expect(auto.unsaved()).toBe(false)
    await tick(3000)
    expect(states.at(-1)).toBe('synced')
  })
  it('keeps saves of one box in order, however slow the first is', async () => {
    const auto = createAutosave(); auto.open(() => {})
    const r = row(); const e = editor(auto, r)
    r.wait = 5000; e.type({ comment: 'first' }); await tick(1000)
    r.wait = 0; e.type({ comment: 'second' }); await tick(10000)
    expect(r.data.comment).toBe('second')
  })
  it('counts a save on its way as unsaved, so closing the tab asks first', async () => {
    const auto = createAutosave(); auto.open(() => {})
    const r = row(); r.wait = 3000
    editor(auto, r).type({ comment: 'last words' })
    await tick(1000) // sent, not answered yet
    const e = { preventDefault: vi.fn() }
    onTabClose(e)
    expect(e.preventDefault).toHaveBeenCalled()
    await tick(4000)
    const after = { preventDefault: vi.fn() }
    onTabClose(after)
    expect(after.preventDefault).not.toHaveBeenCalled()
  })
  it('flush waits for a save already on its way (the PDF reads the saved report)', async () => {
    const auto = createAutosave(); auto.open(() => {})
    const r = row(); r.wait = 3000
    editor(auto, r).type({ comment: 'x' })
    await tick(1000)
    let done = false
    auto.flush().then(() => { done = true })
    await tick(1000); expect(done).toBe(false)
    await tick(2000); expect(done).toBe(true)
  })
})

describe('a save that fails', () => {
  it('goes on trying until the connection is back, with what is in the box by then', async () => {
    const auto = createAutosave(); const states = []
    auto.open((s, m) => states.push([s, m]))
    const r = row({ comment: '' }); r.fail = 8 // more than the three quick tries it used to stop after
    const e = editor(auto, r)
    e.type({ comment: 'typed offline' })
    await tick(20000)
    expect(states.at(-1)).toEqual(['error', 'Failed to fetch'])
    expect(r.data.comment).toBe('')
    await tick(120000)
    expect(r.data.comment).toBe('typed offline')
    expect(states.at(-1)[0]).toBe('synced')
  })
  it('is still tried after the page is left', async () => {
    const auto = createAutosave({ id: 'r1' }); auto.open(() => {})
    const r = row({ comment: '' }); r.fail = 6
    editor(auto, r).type({ comment: 'left in a hurry' })
    await tick(100)
    auto.close()
    await tick(120000)
    expect(r.data.comment).toBe('left in a hurry')
  })
  it('never puts older text back over a later save', async () => {
    const auto = createAutosave(); auto.open(() => {})
    const r = row(); r.fail = 1; r.wait = 2000
    const e = editor(auto, r)
    e.type({ comment: 'one' }); await tick(1000)
    e.type({ comment: 'one two' }); await tick(60000)
    expect(r.data.comment).toBe('one two')
    expect(r.calls.at(-1).comment).toBe('one two')
  })
})

describe('leaving a report and coming back', () => {
  it('the next page waits for the save, so it does not load the text from before', async () => {
    const auto = createAutosave({ id: 'r1' }); auto.open(() => {})
    const r = row({ comment: 'old' }); r.wait = 1500
    editor(auto, r).type({ comment: 'new sentence' })
    auto.close()
    let seen = null
    savesSettled().then(() => { seen = r.data.comment })
    await tick(1000); expect(seen).toBe(null)
    await tick(1000); expect(seen).toBe('new sentence')
  })
  it('but not for ever on a connection that hangs', async () => {
    const auto = createAutosave({ id: 'r1' }); auto.open(() => {})
    const r = row(); r.wait = 60000
    editor(auto, r).type({ comment: 'x' })
    auto.close()
    let opened = false
    savesSettled().then(() => { opened = true })
    await tick(5100)
    expect(opened).toBe(true)
  })
  it('what could not be saved goes to the new editor of that report, and the old one stops', async () => {
    const auto = createAutosave({ id: 'r1' }); auto.open(() => {})
    const r = row({ comment: 'old' }); r.fail = 1e9
    editor(auto, r).type({ comment: 'typed offline' })
    auto.close(); await tick(1000)
    expect(takeUnsaved('r2')).toEqual({})
    expect(takeUnsaved('r1')).toEqual({ 'section:1': { comment: 'typed offline' } })
    const calls = r.calls.length
    await tick(60000)
    expect(r.calls.length).toBe(calls)
    expect(auto.unsaved()).toBe(false)
  })
  it('an editor still on screen keeps its own work', async () => {
    const auto = createAutosave({ id: 'r1' }); auto.open(() => {})
    const r = row(); r.fail = 1
    editor(auto, r).type({ comment: 'mine' }); await tick(1000)
    expect(takeUnsaved('r1')).toEqual({})
    await tick(10000)
    expect(r.data.comment).toBe('mine')
  })
})

describe('learner skills, two people on one report', () => {
  it('a click writes that skill only, over the levels as they are now', async () => {
    vi.useRealTimers()
    const saved = await db.reports.save({ student_name: 'Test Student', year_group: 'Year 3', skills: { ready: 2 } })
    const morning = { ...saved } // the head's tab, open since the morning
    await saveReportFields(db, saved.id, { [skillField('ready')]: 5, [skillField('creativity')]: 4 }) // the homeroom teacher at noon
    await saveReportFields(db, morning.id, { [skillField('emotions')]: 3, homeroom_note: 'Well done.' })
    const now = await db.reports.get(saved.id)
    expect(now.skills).toEqual({ ready: 5, creativity: 4, emotions: 3 })
    expect(now.homeroom_note).toBe('Well done.')
    vi.useFakeTimers()
  })
  it('shows and retries each skill under its own name', () => {
    const r = withReportFields({ skills: { ready: 2 }, status: 'draft' }, { [skillField('emotions')]: 3, status: 'ready' })
    expect(r).toEqual({ skills: { ready: 2, emotions: 3 }, status: 'ready' })
    expect(reportFields(r)['skills.ready']).toBe(2)
    expect(withReportFields(r, { [skillField('ready')]: null }).skills.ready).toBe(null)
  })
})
