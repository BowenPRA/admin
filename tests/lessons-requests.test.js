import { describe, it, expect } from 'vitest'
import {
  allClasses, QUEUE_TABS, bookPagesOf, bookPagesSource, byNeeded, canDeleteRequest, canEditRequest, compactPages, dayText, dayTone, formMark, hasSource, inLessonsPilot,
  isLessonClass, kindOf, lessonsError, linkHref, mergeFields, myClasses, nextPreview, nextRequest, nextStep, pagesLabel, parsePages, partnerBook, pickerBooks,
  requestTitle, statusLabel,
} from '../src/lib/lessons.js'

// Two made-up books for one class, with the same section numbers and their own pages.
const unit = (n, title, first, shift) => ({ n, title, pages: [first, first + 7], sections: [1, 2].map((k) => ({ id: `${n}.${k}`, title: `${title} ${k}`, pages: [first + (k - 1) * 4 + shift, first + (k - 1) * 4 + 3 + shift] })) })
const WB = { id: 'wb', title: 'Year 7 Science Workbook', subject: 'science', year_group: 'Year 7', kind: 'workbook', units: [unit(1, 'Cells', 8, 0), unit(2, 'Forces', 16, 0), { n: 3, title: 'Project', pages: [24, 27], sections: [] }] }
const LB = { ...WB, id: 'lb', title: 'Year 7 Science Learner\'s Book', kind: 'learners_book', units: [unit(1, 'Cells', 10, 0), unit(2, 'Forces', 30, 0)] }
const BOOKS = [WB, LB]
const request = (picks, more = {}) => ({ id: 'r1', class_key: 'science:Year 7', teacher_email: 'teacher@example.org', wants: ['slides'], source: bookPagesSource(picks), details: { length_min: 45, instructions: 'old words' }, ...more })
const pick = (book_id, u, section, pages = []) => ({ book_id, unit: u, section, pages })

describe('Next lesson', () => {
  it('asks for the section after the last request', () => {
    const next = nextRequest(request([pick('wb', '1', '1.1', [8, 9])]), BOOKS)
    expect(bookPagesOf(next.source)).toEqual([pick('wb', '1', '1.2', [12, 13, 14, 15])])
    expect(next.previous_id).toBe('r1')
    expect(next.details).toEqual({ length_min: 45 })
  })
  it('goes on to the next unit, and to a unit with no sections', () => {
    expect(nextRequest(request([pick('wb', '1', '1.2')]), BOOKS).source).toMatchObject({ unit: '2', section: '2.1' })
    expect(nextRequest(request([pick('wb', '2', '2.2')]), BOOKS).source).toMatchObject({ unit: '3', section: '', pages: '24-27' })
  })
  it('follows the last of several sections, not the first', () => {
    const last = request([pick('wb', '1', '1.1'), pick('wb', '1', '1.2')], { wants: ['game'], details: { game_type: 'jeopardy' } })
    expect(nextRequest(last, BOOKS).source).toMatchObject({ unit: '2', section: '2.1' })
    expect(nextRequest(last, BOOKS)).toMatchObject({ wants: ['game'], details: { game_type: 'jeopardy' } })
    expect(nextPreview(last, BOOKS)).toBe('Unit 2.1 Forces 1 · pp. 16–19')
    // Whatever order they were ticked in, and a whole unit counts to its end.
    expect(nextRequest(request([pick('wb', '2', '2.1'), pick('wb', '1', '1.2')]), BOOKS).source.section).toBe('2.2')
    expect(nextRequest(request([pick('wb', '1', ''), pick('wb', '1', '1.1')]), BOOKS).source.section).toBe('2.1')
  })
  it('takes the other book along when the last request had both', () => {
    const next = nextRequest(request([pick('wb', '1', '1.1'), pick('lb', '1', '1.1')]), BOOKS)
    expect(bookPagesOf(next.source).map((p) => [p.book_id, p.section])).toEqual([['wb', '1.2'], ['lb', '1.2']])
    const two = nextRequest(request([pick('wb', '1', '1.1'), pick('lb', '1', '1.1'), pick('wb', '1', '1.2'), pick('lb', '1', '1.2')]), BOOKS)
    expect(bookPagesOf(two.source).map((p) => [p.book_id, p.section])).toEqual([['wb', '2.1'], ['lb', '2.1']])
  })
  it('at the end of the book keeps only the book, and promises nothing', () => {
    const last = request([pick('wb', '3', '')])
    expect(nextRequest(last, BOOKS).source).toEqual({ book_id: 'wb' })
    expect(nextPreview(last, BOOKS)).toBe('')
  })
  it('copes with a book that is no longer in the list, and with no book', () => {
    expect(nextRequest(request([pick('gone', '1', '1.1')]), BOOKS).source).toEqual({ book_id: 'gone' })
    expect(nextRequest({ ...request([]), source: { topic: 'Sound' } }, BOOKS).source).toEqual({})
    expect(nextStep(null, '1', '1.1')).toBe(null)
  })
})

describe('the request form', () => {
  const value = { class_key: 'science:Year 7', teacher_email: 'teacher@example.org', details: { length_min: 45 }, files: [] }
  const rest = { kind: 'lesson', picks: [], topic: '', links: [] }
  const opened = formMark(value, rest)
  it('has nothing to lose when it was only opened, or what was typed is gone again', () => {
    expect(formMark({ ...value, details: { length_min: 45, instructions: '  ', teach_on: '' } }, { ...rest, topic: ' ' })).toBe(opened)
  })
  it('has something to lose after typing, picking pages or adding a file', () => {
    const now = [
      [{ ...value, details: { ...value.details, instructions: 'Start with a game.' } }, rest],
      [value, { ...rest, topic: 'Sound' }],
      [value, { ...rest, picks: [pick('wb', '1', '1.1', [8])] }],
      [value, { ...rest, links: ['drive.google.com/x'] }],
      [{ ...value, files: [{ name: 'page.jpg', size: 9 }] }, rest],
      [{ ...value, details: { ...value.details, teach_on: '2027-01-12' } }, rest],
      [value, { ...rest, kind: 'game' }],
    ]
    for (const [s, more] of now) expect(formMark(s, more)).not.toBe(opened)
  })
})

describe('the queue', () => {
  it('has a tab for drafts, last, so the page does not open on it', () => {
    expect(QUEUE_TABS.filter((t) => t.statuses.includes('draft')).map((t) => t.en)).toEqual(['Drafts'])
    expect(QUEUE_TABS.at(-1).id).toBe('draft')
  })
})

describe('what a request is from', () => {
  it('reads the new list and the older single fields', () => {
    expect(bookPagesOf({ book_id: 'wb', unit: 1, section: '1.1', pages: '8-10, 12' })).toEqual([pick('wb', '1', '1.1', [8, 9, 10, 12])])
    expect(bookPagesOf(null)).toEqual([])
    const s = bookPagesSource([pick('wb', '1', '1.1', [9, 8, 8]), pick('lb', '1', '1.1', [10])])
    expect(s).toMatchObject({ book_id: 'wb', unit: '1', section: '1.1', pages: '8-9' })
    expect(s.book_pages).toHaveLength(2)
  })
  it('page numbers', () => {
    expect(parsePages('pp. 44–47, 50; 52 to 53')).toEqual([44, 45, 46, 47, 50, 52, 53])
    expect(compactPages([59, 55, 56, 57])).toBe('55-57, 59')
    expect(pagesLabel('55-57, 59')).toBe('pp. 55–57, 59')
    expect(pagesLabel('12', 'vi')).toBe('tr. 12')
  })
  it('titles', () => {
    expect(requestTitle(request([pick('wb', '1', '1.1'), pick('lb', '1', '1.1')]), BOOKS)).toBe('Unit 1.1 Cells 1')
    expect(requestTitle(request([pick('wb', '1', '1.1'), pick('wb', '1', '1.2')]), BOOKS)).toBe('Unit 1.1, 1.2')
    expect(requestTitle({ source: { topic: 'Sound' } }, [])).toBe('Sound')
    expect(requestTitle({}, [])).toBe('Request with no source yet')
  })
  it('knows when there is nothing to build from', () => {
    expect(hasSource({ source: { links: [' '], topic: ' ' } })).toBe(false)
    expect(hasSource({ source: { topic: 'Sound' } })).toBe(true)
    expect(hasSource({ files: [{ name: 'a.pdf' }] })).toBe(true)
  })
  it('a lesson or a game', () => {
    expect(kindOf(['game'])).toBe('game')
    expect(kindOf(['slides', 'game'])).toBe('lesson')
    expect(kindOf(null)).toBe('lesson')
  })
  it('a link typed without https still opens the site it names', () => {
    expect(linkHref('drive.google.com/file/d/1')).toBe('https://drive.google.com/file/d/1')
    expect(linkHref(' https://example.org ')).toBe('https://example.org')
    expect(linkHref('javascript:alert(1)')).toBe('https://javascript:alert(1)')
  })
})

describe('the book picker', () => {
  it('works with no catalogue at all', () => {
    expect(pickerBooks('science:Year 7', [])).toEqual([])
    expect(partnerBook(null, '1', '1.1', [])).toBe(null)
  })
  it('puts the class\'s own books first and leaves out years far away', () => {
    const far = { ...WB, id: 'far', year_group: 'Year 2' }
    const near = { ...WB, id: 'near', year_group: 'Year 8' }
    const maths = { ...WB, id: 'maths', subject: 'math' }
    expect(pickerBooks('science:Year 7', [far, near, maths, LB, WB]).map((b) => [b.id, b.tier])).toEqual([['wb', 0], ['lb', 0], ['maths', 1], ['near', 2]])
  })
  it('finds the other book with the same section', () => {
    expect(partnerBook(WB, '1', '1.2', BOOKS)?.id).toBe('lb')
    expect(partnerBook(WB, '3', '', BOOKS)).toBe(null)
  })
})

describe('who may do what', () => {
  // The same rule as isLearnClass in PRA Learn (learn/src/data/subjects.js): change both together.
  it('the classes Lessons and PRA Learn are for', () => {
    for (const k of ['english:Year 1', 'math:Year 5', 'science:Year 9', 'technology:Upper Secondary']) expect(isLessonClass(k), k).toBe(true)
    for (const k of ['english:Nursery', 'english:Kindergarten', 'wellbeing:Year 5', 'cooking:Year 7', 'english', '', null]) expect(isLessonClass(k), String(k)).toBe(false)
    expect(myClasses({ subjects: ['math:Year 7', 'english:Kindergarten', 'math:Year 5', 'math:Year 5'] })).toEqual(['math:Year 5', 'math:Year 7'])
    expect(allClasses([{ subjects: ['math:Year 5'] }, { active: false, subjects: ['math:Year 6'] }])).toEqual(['math:Year 5'])
  })
  it('the pilot list ignores capitals and never lets a blank in', () => {
    expect(inLessonsPilot(' Bowen@PRA.edu.vn ')).toBe(true)
    expect(inLessonsPilot('')).toBe(false)
    expect(inLessonsPilot(null)).toBe(false)
    expect(inLessonsPilot('someone@example.org')).toBe(false)
  })
  it('changing and deleting a request', () => {
    expect(['draft', 'sent', 'cancelled'].every((status) => canEditRequest({ status }, false))).toBe(true)
    expect(['building', 'question', 'ready', 'changes', 'done'].some((status) => canEditRequest({ status }, false))).toBe(false)
    const me = { email: 'teacher@example.org', access: 'teacher' }
    const mine = { id: '1', created_by: 'Teacher@example.org' }
    expect(canDeleteRequest({ ...mine, status: 'sent' }, me)).toBe(true)
    expect(canDeleteRequest({ ...mine, status: 'building' }, me)).toBe(false)
    expect(canDeleteRequest({ ...mine, status: 'sent', created_by: 'other@example.org' }, me)).toBe(false)
    expect(canDeleteRequest({ ...mine, status: 'done', created_by: 'other@example.org' }, { access: 'head' })).toBe(true)
    expect(canDeleteRequest({ ...mine, status: 'done', created_by: 'other@example.org' }, { access: 'admin' })).toBe(false)
  })
  it('a question reads differently for the office', () => {
    expect(statusLabel('question', 'en')).toBe('Question for you')
    expect(statusLabel('question', 'en', true)).toBe('Waiting on the teacher')
  })
})

describe('saving over someone else\'s change', () => {
  it('keeps what was filled in since the page opened', () => {
    // The page opened with nothing in; the class's teacher filled it in; the office adds a note.
    expect(mergeFields({}, { notes: 'Likes games' }, { english_level: 'A2', vietnamese_support: true })).toEqual({ english_level: 'A2', vietnamese_support: true, notes: 'Likes games' })
    // A changed link wins, an emptied one goes, an untouched one stays as it is now.
    expect(mergeFields({ slides: 'a', plan: 'b', game: 'c' }, { slides: 'a2', game: 'c' }, { slides: 'a', plan: 'b', game: 'c3', review: 'd' })).toEqual({ slides: 'a2', game: 'c3', review: 'd' })
    expect(mergeFields({ book_ids: ['wb'] }, { book_ids: ['wb'], notes: 'x' }, { book_ids: ['wb', 'lb'] })).toEqual({ book_ids: ['wb', 'lb'], notes: 'x' })
    expect(mergeFields(undefined, { slides: 'a' }, undefined)).toEqual({ slides: 'a' })
  })
})

describe('dates and order', () => {
  it('the teaching date as people say it', () => {
    expect(dayText('2026-12-22', 'en', '2026-12-22')).toBe('Today')
    expect(dayText('2027-01-01', 'vi', '2026-12-31')).toBe('Ngày mai')
    expect(dayText('2026-12-24', 'en', '2026-12-22')).toMatch(/^Thu 24 Dec/)
    expect(dayTone({ status: 'sent', needed_by: '2026-12-21' }, '2026-12-22')).toContain('red')
    expect(dayTone({ status: 'done', needed_by: '2026-12-21' }, '2026-12-22')).not.toContain('red')
  })
  it('soonest first, no date last, then the number', () => {
    const rows = [{ number: 1 }, { number: 3, needed_by: '2027-01-05' }, { number: 2, needed_by: '2027-01-05' }, { number: 4, needed_by: '2026-12-30' }]
    expect([...rows].sort(byNeeded).map((x) => x.number)).toEqual([4, 2, 3, 1])
  })
})

describe('before the database part has run', () => {
  it('says which file to run, and leaves other errors alone', () => {
    expect(lessonsError(new Error('Could not find the table \'public.adm_lesson_requests\' in the schema cache'))).toContain('updates-2026-11-05-lessons.sql')
    expect(lessonsError(new Error('Bucket not found'))).toContain('updates-2026-11-05-lessons.sql')
    expect(lessonsError(new Error('Your account cannot move this request from "building" to "cancelled".'))).toBe('Your account cannot move this request from "building" to "cancelled".')
  })
})
