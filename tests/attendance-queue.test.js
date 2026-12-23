import { describe, it, expect } from 'vitest'
import { markQueue, markKey } from '../src/components/attendance/markQueue.js'

// A register's saves on a connection we control: each request waits until the test answers it.
const DAY = '2026-11-03'
function wire() {
  const table = new Map() // what the database holds
  const waiting = []
  let ids = 0
  const ask = (name, run) => new Promise((yes, no) => waiting.push({ name, answer: () => yes(run()), fail: () => no(new Error('Failed to fetch')) }))
  const queue = markQueue({
    mark: (rows) => ask('mark', () => rows.map((r) => {
      const k = markKey(r)
      table.set(k, { id: `row${++ids}`, ...table.get(k), ...r })
      return table.get(k)
    })),
    clear: (id) => ask(`clear ${id}`, () => { for (const [k, r] of table) if (r.id === id) table.delete(k) }),
  })
  return { queue, table, waiting, db: (sid, date = DAY) => table.get(markKey({ student_id: sid, date }))?.status || null }
}
const row = (student_id, status, date = DAY) => ({ student_id, status, date })
const soon = () => new Promise((r) => { setTimeout(r, 0) })
const next = async (w, how = 'answer') => { await soon(); w.waiting.shift()[how](); await soon() }

describe('two taps close together on one student', () => {
  it('go one after the other, so the last tap is what is kept', async () => {
    const w = wire()
    const first = w.queue.mark([row('an', 'present')])
    const second = w.queue.mark([row('an', 'absent')])
    await soon()
    expect(w.waiting.length).toBe(1) // the second waits for the first
    await next(w)
    expect((await first).settled).toEqual([]) // a newer tap is waiting: the reply does not touch the screen
    await next(w)
    expect((await second).settled.map((x) => x.row.status)).toEqual(['absent'])
    expect(w.db('an')).toBe('absent')
  })

  it('when both fail, the screen goes back to what the database holds, not to the first tap', async () => {
    const w = wire()
    const first = w.queue.mark([row('an', 'present')])
    const second = w.queue.mark([row('an', 'absent')])
    await next(w, 'fail')
    await next(w, 'fail')
    expect((await first).ok).toBe(false)
    expect(await second).toMatchObject({ ok: false, settled: [{ student_id: 'an', date: DAY, row: null }] })
  })

  it('marks on other students do not wait', async () => {
    const w = wire()
    w.queue.mark([row('an', 'present')])
    w.queue.mark([row('bo', 'present')])
    await soon()
    expect(w.waiting.length).toBe(2)
  })
})

describe('taking a mark off', () => {
  it('a quick second tap waits for the mark, then removes it', async () => {
    const w = wire()
    w.queue.mark([row('an', 'present')])
    const off = w.queue.clear(row('an'))
    await next(w)
    await next(w)
    expect(await off).toMatchObject({ ok: true, settled: [{ student_id: 'an', row: null }] })
    expect(w.db('an')).toBe(null)
  })

  it('a new mark tapped while the old one is being removed is kept', async () => {
    const w = wire()
    w.queue.mark([row('an', 'absent')])
    await next(w)
    w.queue.clear(row('an'))
    const again = w.queue.mark([row('an', 'present')])
    await next(w)
    await next(w)
    expect((await again).settled[0].row.status).toBe('present')
    expect(w.db('an')).toBe('present')
  })

  it('never removes the same student\'s mark on another day', async () => {
    const w = wire()
    w.table.set(markKey(row('an', '', '2026-11-04')), { id: 'tuesday', ...row('an', 'present', '2026-11-04') })
    w.queue.reading()([...w.table.values()])
    w.queue.mark([row('an', 'present')]) // Monday's save is still on its way
    w.queue.clear(row('an', '', '2026-11-04'))
    await soon()
    expect(w.waiting.map((x) => x.name)).toEqual(['mark', 'clear tuesday'])
  })

  it('a refused removal puts the mark back', async () => {
    const w = wire()
    w.queue.reading()([{ id: 'a', note: 'late bus', ...row('an', 'absent') }])
    const off = w.queue.clear(row('an'))
    await next(w, 'fail')
    expect((await off).settled[0].row).toMatchObject({ status: 'absent', note: 'late bus' })
  })
})

describe('reading the register again', () => {
  it('keeps what was tapped here since the reading began, and takes the rest from the database', async () => {
    const w = wire()
    const read = w.queue.reading() // the phone is looked at again: the day is on its way
    const tap = w.queue.mark([row('an', 'absent')])
    await next(w)
    await tap
    const now = read([row('bo', 'late')]) // read before An's mark was saved
    expect([now.kept(row('an')), now.kept(row('bo'))]).toEqual([true, false])
    // A day opened while a mark on it was still being saved shows that mark too.
    expect(now.rows.map((r) => `${r.student_id} ${r.status}`).sort()).toEqual(['an absent', 'bo late'])
    // The next reading has nothing newer here.
    expect(w.queue.reading()([row('an', 'absent')]).kept(row('an'))).toBe(false)
  })

  it('covers only the marks it was for', () => {
    const w = wire()
    const monday = { id: 'm', ...row('an', 'present') }
    w.queue.reading()([monday])
    const tuesday = w.queue.reading()([], (r) => r.date === '2026-11-04')
    expect(tuesday.rows).toEqual([])
    expect(w.queue.reading()([monday]).rows).toEqual([monday])
  })

  it('a mark a colleague took off is forgotten, so a failed save does not bring it back', async () => {
    const w = wire()
    w.queue.reading()([{ id: 'a', ...row('an', 'absent') }])
    w.queue.reading()([])
    const tap = w.queue.mark([row('an', 'late')])
    await next(w, 'fail')
    expect((await tap).settled[0].row).toBe(null)
  })
})
