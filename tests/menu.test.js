// The weekly lunch menu: the email must be the one families have had since 30 October 2026.
// tests/fixtures/menus holds the seven menus sent by hand (dishes only, no names) as the
// laptop script Menus/menu_email.py made them.
import { readFileSync, readdirSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { menuEmail, menuHtml, menuText } from '../src/lib/menu/email.js'
import { dayOff, dishesToText, emptyMenu, isClosed, menuChecks, menuLabels, menuSubject, mondayOf, textToDishes } from '../src/lib/menu/week.js'

const DIR = new URL('./fixtures/menus/', import.meta.url)
const read = (f) => readFileSync(new URL(f, DIR), 'utf8').replace(/\r\n/g, '\n')
const SENT = readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, 10)).sort()
const sent = (monday) => { const w = JSON.parse(read(`${monday}.json`)); return { ...w, monday } }

const CAL = { schoolYear: '2026-2027', quarters: [
  { id: 'Q1', start: '2026-08-04', end: '2026-10-08' }, { id: 'Q2', start: '2026-10-15', end: '2026-12-17' },
  { id: 'Q3', start: '2027-01-05', end: '2027-03-24' }, { id: 'Q4', start: '2027-03-25', end: '2027-06-04' }] }
const EVENTS = [
  { iso: '2026-11-24', en: 'PRA closed', vi: 'Trung tâm nghỉ', tag: 'off' },
  { iso: '2026-12-17', en: 'End of Quarter 2', vi: 'Kết thúc Quý 2', tag: 'fees' },
  { iso: '2026-12-18', end: '2027-01-04', en: 'Winter holiday', vi: 'Kỳ nghỉ đông', tag: 'off' }]
const same = (s) => s.replace(/\s*–\s*/g, '–')

describe('the email is the one families know', () => {
  it('all seven menus are here', () => expect(SENT).toHaveLength(7))
  it.each(SENT)('%s: the same HTML and text as was sent', (monday) => {
    const w = sent(monday)
    expect(menuHtml(w, { subject: w.subject, labels: w, signOff: '' })).toBe(read(`${monday}.html`))
    expect(menuText(w, { labels: w, signOff: '' })).toBe(read(`${monday}.txt`))
  })
  it.each(SENT)('%s: its dates, week and subject come from the Monday and the calendar', (monday) => {
    const w = sent(monday)
    const labels = menuLabels(w)
    expect(labels.day_dates).toEqual(w.day_dates)
    expect(labels.day_dates_vi).toEqual(w.day_dates_vi)
    expect(same(labels.dates_en)).toBe(same(w.dates_en))
    expect(same(labels.dates_short_en)).toBe(same(w.dates_short_en))
    expect(same(labels.dates_vi)).toBe(same(w.dates_vi))
    const e = emptyMenu(monday, { calendar: CAL, events: EVENTS })
    expect([e.quarter, e.week]).toEqual([w.quarter, w.week])
    expect(menuSubject(e, CAL.schoolYear)).toBe(w.subject)
  })
  it('signs as PRA signs everything from admin@, since the mailer adds no Gmail signature', () => {
    const { html, text } = menuEmail(sent('2026-12-07'), { schoolYear: '2026-2027' })
    expect(html).toContain('Palm River Academy English Center')
    expect(html).toContain('https://pra.edu.vn/assets/img/logo.png')
    expect(text.trim().endsWith('pra.edu.vn')).toBe(true)
  })
  it('a dish is never code', () => {
    const w = sent('2026-12-07'); w.en.lunch[0] = ['Fish & chips <script>x</script>']
    const html = menuHtml(w, { subject: 'a <b>' })
    expect(html).toContain('Fish &amp; chips &lt;script&gt;')
    expect(html).toContain('<title>a &lt;b&gt;</title>')
  })
})

describe('the week', () => {
  it('a weekend belongs to the week that follows', () => {
    expect(['2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14'].map(mondayOf)).toEqual(['2026-12-07', '2026-12-14', '2026-12-14', '2026-12-14'])
  })
  it('the first week back starts on Tuesday 5 January, with the holiday written in', () => {
    const m = emptyMenu('2027-01-04', { calendar: CAL, events: EVENTS })
    expect([m.quarter, m.week]).toEqual([3, 1])
    expect(m.en.lunch[0]).toEqual(['Winter holiday'])
    expect(m.vi.lunch[0]).toEqual(['Kỳ nghỉ đông'])
    expect(isClosed(m, 0)).toBe(true)
    expect(menuLabels(m).dates_en).toBe('5–8 January 2027')
    expect(menuLabels(m).dates_vi).toBe('5/1 – 8/1/2027')
  })
  it('is never numbered without the calendar', () => {
    for (const calendar of [undefined, null, {}, { quarters: [] }]) expect(() => emptyMenu('2026-12-14', { calendar, events: EVENTS })).toThrow(/calendar has not loaded/)
  })
  it('a day with nothing typed is not a closed day', () => {
    const m = emptyMenu('2027-01-11', { calendar: CAL, events: EVENTS })
    expect(menuLabels(m).dates_en).toBe('11–15 January 2027')
    expect(isClosed(m, 0)).toBe(false)
  })
  it('a week across two years names both', () => {
    const w = { ...sent('2026-12-07'), monday: '2026-12-28' }
    expect(menuLabels(w).dates_en).toBe('28 December 2026 – 1 January 2027')
    expect(menuLabels(w).dates_vi).toBe('28/12/2026 – 1/1/2027')
  })
  it('only days off close the kitchen, not fee days', () => {
    expect(dayOff('2026-12-17', EVENTS)).toBe(null)
    expect(dayOff('2027-01-04', EVENTS).en).toBe('Winter holiday')
  })
})

describe('what to look at before it goes', () => {
  const looks = (w) => menuChecks(w).map((c) => [c.level, c.day, c.meal])
  it('finds the granola that was missing from the Vietnamese on 14 December', () => {
    expect(looks(sent('2026-12-14'))).toEqual([['look', 0, 'afternoon']])
  })
  it('an empty box, a day with nothing and one language only all stop the menu', () => {
    const w = sent('2026-12-07')
    w.en.morning[1] = []; w.vi.morning[1] = []; w.vi.lunch[2] = []
    for (const l of ['en', 'vi']) for (const m of ['morning', 'lunch', 'afternoon']) w[l][m][4] = []
    const c = menuChecks(w)
    expect(c.map((x) => [x.level, x.day, x.meal])).toEqual([['stop', 1, 'morning'], ['stop', 2, 'lunch'], ['stop', 4, undefined]])
    expect(c[1].lang).toBe('vi')
  })
  it('a closed day needs its reason in both languages', () => {
    const w = sent('2026-12-14'); w.vi.lunch[4] = []
    expect(menuChecks(w).find((c) => c.day === 4)).toMatchObject({ level: 'stop', meal: 'lunch', lang: 'vi' })
  })
  it('"học sinh" is caught', () => {
    const w = sent('2026-12-07'); w.vi.lunch[0] = [...w.vi.lunch[0].slice(1), 'Cơm cho học sinh']
    expect(menuChecks(w).some((c) => c.level === 'look' && c.lang === 'vi' && c.day === 0)).toBe(true)
  })
  it('dishes typed one to a line, with or without the kitchen’s dashes', () => {
    expect(textToDishes('- Orange juice\n\n-Guava,  bananas \n• Rice')).toEqual(['Orange juice', 'Guava, bananas', 'Rice'])
    expect(textToDishes(dishesToText(['a', 'b']))).toEqual(['a', 'b'])
  })
})
