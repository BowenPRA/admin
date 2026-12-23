// Saving marks on a register (the daily one, and an ECA's). The screen shows a tap at once and
// the database hears about it here, one change at a time for each student and day. Two quick
// taps sent side by side could arrive the wrong way round on a slow connection, so the first one
// stayed; and when both failed, the screen kept a mark that was never saved.

/** Names one mark: an ECA's activity (none on the daily register), the day and the student. */
export const markKey = (r) => `${r.activity_id || ''}|${r.date}|${r.student_id}`

/**
 * `mark(rows)` saves marks and gives the rows back; `clear(id)` removes one.
 *
 * A change answers { ok, error, settled }. `settled` is what the screen should show now:
 * [{ activity_id, date, student_id, row }], the row as the database has it (null for no mark),
 * whether the change went through or failed. A student tapped again in the meantime is left
 * out: the newer change is waiting its turn and answers for them.
 */
export function markQueue({ mark, clear }) {
  const last = new Map() // key -> the newest change asked for, until it is done
  const saved = new Map() // key -> the row as the database last gave it
  const doneAt = new Map() // key -> when its last change was done, as a count
  let count = 0

  const inTurn = (rows, change) => {
    const keys = rows.map(markKey)
    const turn = Promise.all(keys.map((k) => last.get(k))).then(change).then(() => ({ ok: true }), (error) => ({ ok: false, error })).then((res) => {
      keys.forEach((k) => { doneAt.set(k, ++count); if (last.get(k) === turn) last.delete(k) })
      const settled = rows.filter((r, i) => !last.has(keys[i]))
        .map((r) => ({ activity_id: r.activity_id, date: r.date, student_id: r.student_id, row: saved.get(markKey(r)) || null }))
      return { ...res, settled }
    })
    keys.forEach((k) => last.set(k, turn))
    return turn
  }

  return {
    mark: (rows) => inTurn(rows, async () => { (await mark(rows)).forEach((r) => saved.set(markKey(r), r)) }),
    /** Takes a mark off. The row to remove is looked up when its turn comes: a mark still on its way has one by then. */
    clear: (r) => inTurn([r], async () => {
      const id = saved.get(markKey(r))?.id
      if (id) await clear(id)
      saved.delete(markKey(r))
    }),
    /**
     * Call it when a reading starts, and what it gives back with the rows read (`within` says which
     * marks the reading covered). That answers { rows, kept }: the marks as the database has them,
     * a change made here while the reading was on its way included, and kept(row), whether a mark
     * already on screen stays as it is there, having been changed here since or being on its way.
     */
    reading() {
      const from = count
      return (rows, within = () => true) => {
        const newer = (k) => (doneAt.get(k) || 0) > from
        const read = new Map(rows.map((r) => [markKey(r), r]))
        for (const [k, r] of saved) if (within(r) && !read.has(k) && !newer(k)) saved.delete(k)
        for (const [k, r] of read) if (!newer(k)) saved.set(k, r)
        return { rows: [...saved.values()].filter(within), kept: (r) => last.has(markKey(r)) || newer(markKey(r)) }
      }
    },
  }
}
