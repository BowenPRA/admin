// What an issue says in the email, on the public page and in its address: escaping, what is
// public, dates and weeks, and the times a schedule is set in.
import process from 'node:process'
import { describe, it, expect, afterEach } from 'vitest'
import { cleanHtml, plain, plainLines, safeUrl, wordingNotes, diffWords } from '../src/lib/newsletter/text.js'
import { buildPayload, enSnapshot, fingerprint, issueChecks, statusOf, viState } from '../src/lib/newsletter/payload.js'
import { newsletterEmail, photoRows, chatMessage } from '../src/lib/newsletter/email.js'
import { addDays, calendarLink, dateRange, fridayOf, quarterWeek, slugFor, timeSpan, todayHoiAn } from '../src/lib/newsletter/dates.js'
import { answersText, classAnswers, holderOf, progress, quarterWeeks } from '../src/lib/newsletter/eyQuestions.js'
import { answerWeek, newestAnswers } from '../src/lib/newsletter/eyAnswers.js'
import { newIssue, nextFreeFriday } from '../src/lib/newsletter/newIssue.js'
import { applyEdit } from '../src/lib/newsletter/data.js'
import { defaultSendTime, fmtWhen, fromInput, toLocalInput } from '../src/components/newsletter/ScheduleBits.jsx'

const L = (en) => en
const CAL = { schoolYear: '2026-2027', quarters: [
  { id: 'Q1', start: '2026-08-04', end: '2026-10-08' }, { id: 'Q2', start: '2026-10-15', end: '2026-12-17' },
  { id: 'Q3', start: '2027-01-05', end: '2027-03-24' }, { id: 'Q4', start: '2027-03-25', end: '2027-06-04' }] }
const issue = { id: 'i', edition: 'post', issue_date: '2026-12-11', school_year: '2026-2027', quarter: 2, week: 9, slug: '2026-27-q2-week-9', status: 'english_done', settings: {} }
let n = 0
const part = (type, en, more = {}, row = {}) => ({ id: `0000000${++n}-0000-4000-8000-00000000000${n % 10}`, type, position: n, public: true, data: { en, vi: {}, photos: [], ...more }, ...row })
const photo = (p) => ({ src: `https://files.test/${p.id}.jpg` })

describe('what people type is never code', () => {
  it('only the editor’s own tags survive, and links only to the web, mail or phone', () => {
    expect(cleanHtml('<p onclick="x()">Hi <img src=x onerror=alert(1)><script>alert(1)</script></p>')).toBe('<p>Hi</p>')
    expect(cleanHtml('<p><a href="javascript:alert(1)">go</a> <a href="https://pra.edu.vn/?a=1&amp;b=2">PRA</a></p>')).toBe('<p>go <a href="https://pra.edu.vn/?a=1&amp;b=2">PRA</a></p>')
    expect(cleanHtml('<p><a href=\'https://x.test/"><script>\'>x</a></p>')).not.toContain('<script')
    expect(cleanHtml('5 < 6 & 7 > 3')).toBe('<p>5 &lt; 6 &amp; 7 &gt; 3</p>')
    expect(cleanHtml(cleanHtml('<div>a<div>b</div></div><ul><li>c</ul>'))).toBe(cleanHtml('<div>a<div>b</div></div><ul><li>c</ul>'))
    expect(safeUrl('JaVaScRiPt:alert(1)')).toBe('')
    expect(safeUrl('java&#115;cript:alert(1)')).toBe('')
  })
  it('in the email too: headings, the date line, the button, the subject', () => {
    const bad = '<img src=x onerror=alert(1)>'
    const p = part('story', { heading: `Show ${bad}`, when: bad, body: `<p>Hi ${bad}</p>`, button_label: bad }, { button_url: 'https://x.test/"onmouseover="alert(1)' })
    const { html, text } = newsletterEmail(buildPayload({ ...issue, settings: { subject: `A </title>${bad}` } }, [p], { audience: 'families', photo }))
    expect(html).not.toMatch(/<img src=x/)
    expect(html).not.toMatch(/"onmouseover=/)
    expect(html.match(/<\/title>/g)).toHaveLength(1)
    expect(text).toContain('Show ')
  })
  it('a button with a link that is not one is left out', () => {
    const p = part('story', { heading: 'A', body: '<p>b</p>', button_label: 'Sign up' }, { button_url: 'pra.edu.vn/sign-up' })
    expect(buildPayload(issue, [p], { photo }).parts[0].button).toBe(null)
  })
  it('the word-by-word comparison escapes as well', () => {
    expect(diffWords('a <b> c', 'a <i> c')).toBe('a <del>&lt;b&gt;</del><ins>&lt;i&gt;</ins> c')
  })
  it('plain text keeps its words and bullets', () => {
    expect(plain('<p>A&amp;B</p><p>C</p>')).toBe('A&B C')
    expect(plainLines('<p>A</p><ul><li>b</li><li>c</li></ul>')).toBe('A\n• b\n• c')
  })
})

describe('what the public page is given', () => {
  const open = part('opening', { heading: 'A full week', body: '<p>Hello.</p>' })
  const pub = part('story', { heading: 'Showcase', body: '<p>Come along.</p>' })
  const fam = part('story', { heading: 'Welcome to An', body: '<p>For families.</p>' }, {}, { public: false })
  const skip = part('welcome', { heading: 'Welcome', body: '<p>New.</p>' }, { names: [{ name: 'An', class: 'Year 1' }] })
  it('nothing of a families-only section, not even its heading in the subject', () => {
    const p = buildPayload(issue, [open, { ...fam, position: 1 }, { ...pub, position: 2 }, skip], { photo })
    expect(JSON.stringify(p)).not.toMatch(/Welcome to An|For families|Year 1/)
    expect(p.subject).toBe('The Palm River Post: Showcase')
  })
  it('the families’ email has it', () => {
    const p = buildPayload(issue, [open, fam, pub], { audience: 'families', photo })
    expect(newsletterEmail(p).html).toContain('For families.')
  })
  it('a photo not checked against the no-photo list blocks publishing; a checked one does not', () => {
    const c = (cleared) => issueChecks(issue, [part('photos', { heading: 'Yard' }, { photos: [{ id: 'a', key: 'k', cleared }] })]).unchecked.length
    expect([c(false), c(true)]).toEqual([1, 0])
  })
})

describe('where an issue stands', () => {
  const p = part('story', { heading: 'Showcase', body: '<p>Monday.</p>' }, { vi: { heading: 'Showcase', body: '<p>Thứ Hai.</p>' } })
  p.data.vi_from = enSnapshot(p)
  it('changed English flags its Vietnamese; formatting alone does not', () => {
    expect(viState(p).kind).toBe('ok')
    expect(viState({ ...p, data: applyEdit(p.data, ['en', 'body'], '<p>Tuesday.</p>') }).kind).toBe('changed')
    expect(viState({ ...p, data: applyEdit(p.data, ['en', 'body'], '<p><b>Monday.</b></p>') }).kind).toBe('ok')
    expect(viState({ ...p, data: applyEdit(p.data, ['vi', 'body'], '') }).kind).toBe('missing')
  })
  it('published until something families see changes; Claude’s notes and the order of keys do not count', () => {
    const on = { ...issue, status: 'published' }
    on.settings = { published_print: fingerprint(on, [p]) }
    expect(statusOf(on, [p])).toBe('published')
    expect(statusOf(on, [{ ...p, data: { ...p.data, claude: { vi: { read: null } } } }])).toBe('published')
    expect(statusOf(on, [{ ...p, data: Object.fromEntries(Object.entries(p.data).reverse()) }])).toBe('published')
    expect(statusOf(on, [{ ...p, public: false }])).toBe('changed')
  })
  it('a late save of a line someone removed brings nothing back; one photo is changed by its id', () => {
    expect(applyEdit({ items: {} }, ['items', 'i1', 'en'], 'late')).toEqual({ items: {} })
    const d = { photos: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] }
    expect(applyEdit(d, ['photos', '@b', 'cleared'], true).photos[1]).toEqual({ id: 'b', cleared: true })
    expect(applyEdit(d, ['photos', '@order'], ['c', 'a']).photos.map((x) => x.id)).toEqual(['c', 'a', 'b'])
    expect(applyEdit(d, ['photos', '@a'], null, true).photos.map((x) => x.id)).toEqual(['b', 'c'])
  })
})

describe('weeks and dates', () => {
  it('the week an issue is, at the edges of the quarters', () => {
    const q = (d) => { const w = quarterWeek(d, CAL); return `Q${w.quarter}W${w.week}` }
    expect(['2026-08-07', '2026-10-09', '2026-10-16', '2026-12-11', '2026-12-18', '2027-01-08'].map(q)).toEqual(['Q1W1', 'Q1W10', 'Q2W1', 'Q2W9', 'Q2W10', 'Q3W1'])
  })
  it('the Early Years questions count the same weeks', () => {
    for (const quarter of [1, 2, 3, 4]) for (const w of quarterWeeks(CAL, quarter)) if (w.to >= w.from) expect(quarterWeek(w.from, CAL)).toEqual({ quarter, week: w.week })
  })
  it('today is Hội An’s day before 07:00 as well', () => {
    expect(todayHoiAn(new Date('2026-12-10T17:30:00Z'))).toBe('2026-12-11')
    expect(todayHoiAn(new Date('2026-12-10T16:59:00Z'))).toBe('2026-12-10')
  })
  it('Fridays, over the end of a month and a year', () => {
    expect([fridayOf('2026-12-11'), fridayOf('2026-12-12'), fridayOf('2026-12-31')]).toEqual(['2026-12-11', '2026-12-18', '2027-01-01'])
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01')
    expect(nextFreeFriday([{ edition: 'post', issue_date: '2026-12-11' }], 'post', '2026-12-09')).toBe('2026-12-18')
    expect(nextFreeFriday([{ edition: 'post', issue_date: '2026-12-11' }], 'ey', '2026-12-09')).toBe('2026-12-11')
  })
  it('how a day and a time read', () => {
    expect(dateRange('2026-12-18', '2027-01-04', 'en')).toBe('Fri 18 Dec to Mon 4 Jan')
    expect(dateRange('2026-10-09', '2026-10-14', 'vi')).toBe('T6, 9/10 đến T4, 14/10')
    expect(timeSpan('11:30', '12:15', 'en')).toBe('11:30 AM–12:15 PM')
    expect(decodeURIComponent(calendarLink({ iso: '2026-12-31', title: 'x' }))).toContain('dates=20261231/20270101')
  })
  it('an address of its own for a special issue in the same week', () => {
    const at = (issue_date, edition = 'post') => slugFor({ edition, school_year: '2026-2027', quarter: 2, week: 9, issue_date })
    expect([at('2026-12-11'), at('2026-12-09'), at('2026-12-11', 'ey')]).toEqual(['2026-27-q2-week-9', '2026-27-q2-week-9-dec-9', '2026-27-q2-week-9-early-years'])
  })
  it('a new issue starts empty, with the parts that are shown', () => {
    const { issue: i, parts } = newIssue({ edition: 'ey', date: '2027-01-08', from: 'last', last: null, calendar: CAL })
    expect([i.quarter, i.week, i.slug, i.status]).toEqual([3, 1, '2026-27-q3-week-1-early-years', 'draft'])
    expect(parts.map((p) => p.type)).toEqual(['opening', 'story', 'closing'])
  })
})

describe('the time a schedule is set in is Hội An’s, whatever the computer’s clock', () => {
  const tz = process.env.TZ
  afterEach(() => { process.env.TZ = tz })
  for (const zone of ['Asia/Ho_Chi_Minh', 'America/New_York', 'Pacific/Auckland']) {
    it(zone, () => {
      process.env.TZ = zone
      const when = defaultSendTime({ issue_date: '2099-01-09' })
      expect(when).toBe('2099-01-09T16:30')
      expect(fromInput(when).toISOString()).toBe('2099-01-09T09:30:00.000Z')
      expect(toLocalInput(new Date('2099-01-09T09:30:00Z'))).toBe(when)
      expect(fmtWhen(when, L)).toMatch(/Fri,? 9 Jan, 16:30/)
      expect(fmtWhen('2099-01-09T09:30:00+00:00', (en, vi) => vi)).toBe('T6, 9/1, 16:30')
      expect(fmtWhen('2099-01-09T18:30:00Z', (en, vi) => vi)).toBe('T7, 10/1, 01:30')
    })
  }
})

describe('photos and the chat message', () => {
  const tall = (i) => ({ id: i, w: 3, h: 4 }), wide = (i) => ({ id: i, w: 4, h: 3 })
  it('every photo is in the email once, whatever the mix of shapes', () => {
    for (let mask = 0; mask < 256; mask++) for (let len = 1; len <= 8; len++) {
      const list = Array.from({ length: len }, (_, i) => (mask & (1 << i) ? tall(i) : wide(i)))
      expect(photoRows(list).flat(2).map((p) => p.id).sort((a, b) => a - b)).toEqual(list.map((p) => p.id))
    }
  })
  it('the message for the groups has both languages and both addresses, within 700 characters', () => {
    const m = chatMessage(buildPayload(issue, [part('opening', { heading: 'Showcase week '.repeat(8), body: '' })], { photo }))
    expect(m.length).toBeLessThanOrEqual(700)
    expect(m).toContain('https://pra.edu.vn/vi/newsletter/2026-27-q2-week-9/?from=chat')
    expect(m).toContain('https://pra.edu.vn/newsletter/2026-27-q2-week-9/?from=chat')
  })
})

describe('wording and answers', () => {
  it('flags “trường” for PRA but not in words such as môi trường', () => {
    expect(wordingNotes('', 'Bảo vệ môi trường. Trường hợp mưa.')).toEqual([])
    expect(wordingNotes('', 'Các con đến trường.')).toHaveLength(1)
    expect(wordingNotes('Come to the school.', '')).toHaveLength(1)
  })
  it('an answer saved here while the list was being read is not put back to the older one', () => {
    const shown = new Map([['a', { answer: 'new', updated_at: '2026-12-10T05:00:02+00:00' }], ['b', { answer: 'just added', updated_at: '2026-12-10T05:00:03+00:00' }]])
    const read = new Map([['a', { answer: 'old', updated_at: '2026-12-10T05:00:00+00:00' }], ['c', { answer: 'theirs', updated_at: '2026-12-10T05:00:01+00:00' }]])
    expect(Object.fromEntries([...newestAnswers(shown, read)].map(([k, r]) => [k, r.answer]))).toEqual({ a: 'new', b: 'just added', c: 'theirs' })
    expect(newestAnswers(null, read).get('a').answer).toBe('old')
  })
})

describe('Early Years: the week being answered', () => {
  it('is the newsletter\'s, also in the week that two quarters share', () => {
    const q = (d) => { const w = answerWeek(d, CAL); return `Q${w.quarter}W${w.week}` }
    expect(['2027-03-22', '2027-03-24', '2027-03-25', '2027-03-28'].map(q)).toEqual(['Q4W1', 'Q4W1', 'Q4W1', 'Q4W1'])
    expect(['2027-03-19', '2027-03-21', '2027-03-29', '2026-12-16', '2027-01-05'].map(q)).toEqual(['Q3W11', 'Q3W11', 'Q4W2', 'Q2W10', 'Q3W1'])
  })
})

describe('Early Years: Cooking is one answer for both classes', () => {
  const saved = (rows) => (ck, k) => rows[`${ck}|${k}`]
  const count = (rows, ck) => progress(ck, classAnswers(ck, saved(rows))).done
  it('written under either class, it counts for both', () => {
    for (const ck of ['nursery', 'kindergarten']) {
      const rows = { [`${ck}|cooking.1`]: 'We made banana pancakes.' }
      expect([count(rows, 'nursery'), count(rows, 'kindergarten')]).toEqual([1, 1])
    }
    expect([count({}, 'nursery'), count({}, 'kindergarten')]).toEqual([0, 0])
  })
  it('two different answers, as some earlier weeks have, both stay', () => {
    const rows = { 'nursery|cooking.1': 'Nursery made soup.', 'kindergarten|cooking.1': 'Kindergarten made bread.' }
    expect(classAnswers('nursery', saved(rows))('cooking.1')).toBe('Nursery made soup.')
    expect(classAnswers('kindergarten', saved(rows))('cooking.1')).toBe('Kindergarten made bread.')
  })
  it('a new one is kept under Nursery, and an answer there is changed there', () => {
    expect(holderOf('kindergarten', 'cooking.1', () => false)).toBe('nursery')
    expect(holderOf('nursery', 'cooking.1', (ck) => ck === 'kindergarten')).toBe('kindergarten')
  })
  it('every other section still belongs to its own class', () => {
    expect(count({ 'nursery|math.1': 'Counting to ten.' }, 'kindergarten')).toBe(0)
    expect(holderOf('kindergarten', 'math.1', (ck) => ck === 'nursery')).toBe('kindergarten')
  })
  it('copied, its heading says it is for both', () => {
    expect(answersText('kindergarten', classAnswers('kindergarten', saved({ 'nursery|cooking.1': 'We made soup.' })))).toBe('🍳 Cooking | Nursery & Kindergarten\nWe made soup.')
  })
})
