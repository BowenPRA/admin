import { describe, it, expect } from 'vitest'
import {
  childrenFromLead, childrenToMake, familiesOfLead, studentsOfLead, changedMeanwhile, searchText,
  isDue, summarize, todayIso, fmtDay, leadForMessage, leadFromMessage, byWaiting, planImport, stageOnceMade, stageForStudent, STAGES,
} from '../src/lib/leads.js'
import { db, genId } from '../src/lib/db.js'

const kids = (children, more = {}) => childrenFromLead({ children, ...more })

describe('the children named on a lead', () => {
  it('reads the way the box asks for them, in English and Vietnamese', () => {
    expect(kids('Maia (b. 3 Feb 2022), Leo (b. 9 Jun 2019)').map((c) => [c.name, c.dob])).toEqual([['Maia', '2022-02-03'], ['Leo', '2019-06-09']])
    expect(kids('Maia (sinh 3/2/2022), Leo (sinh 9/6/2019)').map((c) => [c.name, c.dob])).toEqual([['Maia', '2022-02-03'], ['Leo', '2019-06-09']])
  })
  it('leaves "b." out of the name when there are no brackets', () => {
    expect(kids('Maia b. 3 Feb 2022').map((c) => [c.name, c.dob])).toEqual([['Maia', '2022-02-03']])
    expect(kids('An sinh ngày 3/2/2022').map((c) => [c.name, c.dob])).toEqual([['An', '2022-02-03']])
  })
  it('keeps a B or a Sinh that is part of the name', () => {
    expect(kids('John B. Smith')[0].name).toBe('John B. Smith')
    expect(kids('Nguyễn Sinh An (sinh 3/2/2022)')[0]).toMatchObject({ name: 'Nguyễn Sinh An', dob: '2022-02-03' })
  })
  it('gives one row for each child counted, and refuses a day that does not exist', () => {
    expect(kids('Age 5', { kids: 2 })).toEqual([{ name: '', dob: '', note: 'Age 5' }, { name: '', dob: '', note: '' }])
    expect(kids('Maia (b. 31 Feb 2022)')[0].dob).toBe('')
  })
})

describe('Add another child', () => {
  const lead = { id: 'L1', email: '', children: 'Maia (b. 3 Feb 2022), Leo (b. 9 Jun 2019)', kids: 2 }
  it('does not offer a child who has a record already', () => {
    expect(childrenToMake(lead, []).map((c) => c.name)).toEqual(['Maia', 'Leo'])
    expect(childrenToMake(lead, [{ full_name: 'Maia Test' }]).map((c) => c.name)).toEqual(['Leo'])
    expect(childrenToMake(lead, [{ full_name: 'Maia Test' }, { full_name: 'Test Leo' }])).toEqual([{ name: '', dob: '', note: '' }])
  })
  it('knows a child by accents, nickname or first name', () => {
    const vi = { children: 'Bảo Châu, Bin', kids: 2 }
    expect(childrenToMake(vi, [{ full_name: 'Phạm Lê Bao Chau' }]).map((c) => c.name)).toEqual(['Bin'])
    expect(childrenToMake(vi, [{ full_name: 'Nguyễn Minh An', nickname: 'Bin' }]).map((c) => c.name)).toEqual(['Bảo Châu'])
  })
  it('counts a child with no name on the lead as one of the ones made', () => {
    expect(childrenToMake({ children: 'Age 5' }, [{ full_name: 'Test Student' }])).toEqual([{ name: '', dob: '', note: '' }])
    expect(childrenToMake({ children: '', kids: 3 }, [{ full_name: 'Test Student' }])).toHaveLength(2)
  })
})

describe('the family a lead belongs to', () => {
  const families = [
    { id: 'F1', name: 'by contact', email: '', contacts: [{ email: 'Parent@Example.com' }] },
    { id: 'F2', name: 'by linked student', email: '' },
    { id: 'F3', name: 'by a sibling address', email: '' },
    { id: 'F4', name: 'someone else', email: 'other@example.com', contacts: null },
  ]
  const students = [
    { id: 'S1', full_name: 'Test One', lead_id: 'L1', family_id: 'F2' },
    { id: 'S2', full_name: 'Test Two', family_id: 'F3', parents_email: 'parent@example.com' },
  ]
  it('is found through its students when a walk-in left no email', () => {
    expect(familiesOfLead({ id: 'L1', email: '' }, students, families).map((f) => f.id)).toEqual(['F2'])
  })
  it('puts the linked students\' family first, then the ones with the same address', () => {
    expect(familiesOfLead({ id: 'L1', email: 'parent@example.com' }, students, families).map((f) => f.id)).toEqual(['F2', 'F1', 'F3'])
    expect(familiesOfLead({ id: 'L9', email: '' }, students, families)).toEqual([])
  })
  it('keeps linked and same-address students apart', () => {
    const r = studentsOfLead({ id: 'L1', email: 'parent@example.com' }, students, families)
    expect([r.linked.map((s) => s.id), r.matched.map((s) => s.id)]).toEqual([['S1'], ['S2']])
  })
})

describe('the stage a lead gets', () => {
  it('making the records sets Trial, or keeps Trial and Enrolled', () => {
    expect(STAGES.map((x) => [x.id, stageOnceMade(x.id)])).toEqual([
      ['new', 'trial'], ['contacted', 'trial'], ['tour_booked', 'trial'], ['tour_done', 'trial'], ['trial', 'trial'], ['enrolled', 'enrolled'], ['lost', 'trial'],
    ])
  })
  it('added from a student, it is Enrolled only when the child is', () => {
    expect([stageForStudent({ status: 'pending', active: false }), stageForStudent({ status: 'active', active: true })]).toEqual(['trial', 'enrolled'])
  })
})

describe('making the records on a second try', () => {
  it('saves the same child again when the row carries its id', async () => {
    const row = { id: genId(), full_name: 'Test Student', level: 'Year 3', status: 'pending' }
    await db.students.saveMany([row])
    await db.students.saveMany([row])
    expect(await db.students.list()).toHaveLength(1)
  })
})

describe('two people on one family', () => {
  const opened = { notes: 'Asked about fees', next_step: 'Send brochure', follow_up: null, kids: 1 }
  it('flags only a box both changed', () => {
    const now = { ...opened, notes: 'Asked about fees. Brochure sent.', next_step: 'Wait for a reply' }
    expect(changedMeanwhile(opened, now, { notes: 'Asked about fees. Called.' })).toEqual(['notes'])
    expect(changedMeanwhile(opened, now, { follow_up: '2026-12-29' })).toEqual([])
  })
  it('does not ask when both typed the same, or when empty is only stored differently', () => {
    expect(changedMeanwhile(opened, { ...opened, notes: 'Same' }, { notes: 'Same' })).toEqual([])
    expect(changedMeanwhile({ follow_up: '' }, { follow_up: null }, { follow_up: '2026-12-29' })).toEqual([])
  })
})

describe('follow-ups', () => {
  const l = (x) => ({ stage: 'contacted', archived: false, follow_up: '2026-12-22', ...x })
  it('are due from the day itself, for active families still being followed', () => {
    expect(isDue(l(), '2026-12-22')).toBe(true)
    expect(isDue(l(), '2026-12-21')).toBe(false)
    expect(isDue(l({ archived: true }), '2026-12-30')).toBe(false)
    expect(isDue(l({ stage: 'enrolled' }), '2026-12-30')).toBe(false)
    expect(isDue(l({ stage: 'lost' }), '2026-12-30')).toBe(false)
    expect(isDue(l({ follow_up: null }), '2026-12-30')).toBe(false)
  })
  it('are counted on active families only', () => {
    const s = summarize([l(), l({ archived: true }), l({ stage: 'trial', kids: 2 }), l({ stage: 'new', follow_up: null })], '2026-12-22')
    expect(s).toMatchObject({ active: 3, archived: 1, due: 2, new: 1, trialOrEnrolled: 1, children: 2 })
  })
  it('use the day in Vietnam, not in UTC', () => {
    const d = new Date()
    expect(todayIso()).toBe(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)
    // 23:30 UTC on 21 January is 06:30 on 22 January here.
    expect(fmtDay('2020-01-21T23:30:00Z')).toBe('22 Jan 2020')
    expect(leadFromMessage({ created_at: '2026-12-21T23:30:00Z' }).first_contact).toBe('2026-12-22')
  })
})

describe('messages from the website', () => {
  const leads = [{ id: 'A', email: 'a@example.com, b@example.com' }, { id: 'B', email: '' }]
  it('belong to the linked family, else to one with the address', () => {
    expect(leadForMessage({ lead_id: 'B', email: 'b@example.com' }, leads).id).toBe('B')
    expect(leadForMessage({ lead_id: 'gone', email: 'B@example.com' }, leads).id).toBe('A')
    expect(leadForMessage({ email: '' }, leads)).toBe(null)
  })
  it('wait oldest first; done ones follow, newest first', () => {
    const m = (id, created_at, done_at) => ({ id, created_at, done_at })
    expect([m('d1', '1', 'x'), m('w2', '2'), m('d3', '3', 'x'), m('w1', '1')].sort(byWaiting).map((x) => x.id)).toEqual(['w1', 'w2', 'd3', 'd1'])
  })
})

describe('search and import', () => {
  it('finds a Vietnamese name typed without accents', () => {
    expect(searchText('Nguyễn  Đỗ Châu')).toBe('nguyen do chau')
    expect(searchText(null)).toBe('')
  })
  it('never adds a family that is already here', () => {
    const { add, skip } = planImport([{ family: 'Old', email: 'b@example.com' }, { family: 'New', email: 'new@example.com' }], [{ family: 'X', email: 'a@example.com, b@example.com' }])
    expect([add.map((l) => l.family), skip.map((l) => l.family)]).toEqual([['New'], ['Old']])
  })
})
