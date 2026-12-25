// Small rules fixed on 25 December 2026. Made-up data.
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_CALENDAR } from '../src/lib/fees.js'
import { phoneHas } from '../src/lib/leads.js'
import { periodName, trialDaysShown } from '../src/lib/invoiceStatus.js'
import { isClassDay, isMakeupDay } from '../src/lib/studentDates.js'
import { nextFreeFriday, openFriday } from '../src/lib/newsletter/newIssue.js'
import { calendarEntries } from '../src/lib/trialCalendar.js'
import { familyPlan } from '../src/lib/report/familyEmails.js'
import { lockScroll } from '../src/lib/scrollLock.js'
import { backTo, withValues } from '../src/lib/listAddress.js'
import { LEAVE_EVENT, askToLeave, linkAway, mayLeave } from '../src/lib/useLeaveGuard.js'

describe('the page behind a window', () => {
  const had = globalThis.document
  beforeEach(() => { globalThis.document = { body: { style: { overflow: '' } } } })
  afterEach(() => { globalThis.document = had })
  it('scrolls again once the last window has gone, in whatever order they go', () => {
    const outer = lockScroll(), inner = lockScroll()
    outer(); expect(document.body.style.overflow).toBe('hidden')
    inner(); inner(); expect(document.body.style.overflow).toBe('')
    lockScroll()(); expect(document.body.style.overflow).toBe('')
  })
})

describe('a phone number in a search', () => {
  it('is found however it is spaced, and only by digits', () => {
    expect([phoneHas('0905 123 456', '0905123456'), phoneHas('+84 905 123 456', '0905 123'), phoneHas('0905 123 456', '3456')]).toEqual([true, true, true])
    expect([phoneHas('0905 123 456', '905'), phoneHas('0905 123 456', 'Year 1234'), phoneHas('', '0905')]).toEqual([false, false, false])
  })
})

describe('the period a family reads', () => {
  it('is its dates when nobody named it', () => {
    const inputs = { customRangeEn: '5 to 22 January 2027', customRangeVi: '5/1 đến 22/1/2027' }
    expect([periodName('the period', inputs, 'en'), periodName('kỳ', inputs, 'vi'), periodName('Quarter 3', inputs, 'en'), periodName('the period', {}, 'en')])
      .toEqual(['5 to 22 January 2027', '5/1 đến 22/1/2027', 'Quarter 3', 'the period'])
  })
})

describe('the next newsletter', () => {
  it('is not for a week PRA is closed', () => {
    expect(openFriday(DEFAULT_CALENDAR, '2026-12-25')).toBe('2027-01-08')
    expect(openFriday(DEFAULT_CALENDAR, '2026-12-14')).toBe('2026-12-18') // Monday to Thursday have classes
    expect(nextFreeFriday([{ edition: 'post', issue_date: '2027-01-08' }], 'post', '2026-12-25', DEFAULT_CALENDAR)).toBe('2027-01-15')
  })
})

describe('the trial calendar', () => {
  it('shows a first day somebody chose, not the day a Pending child was typed in', () => {
    const kid = (start_date) => ({ id: start_date, full_name: 'Test Child', status: 'pending', level: 'Year 3', start_date, created_at: '2026-12-10T03:00:00Z' })
    const found = calendarEntries([kid('2026-12-10'), kid('2027-01-05')], { from: '2026-12-01', to: '2027-01-31', today: '2026-12-10' })
    const text = JSON.stringify(found instanceof Map ? [...found] : found)
    expect([text.includes('"2026-12-10"') && text.includes('"id":"2026-12-10"'), text.includes('"id":"2027-01-05"')]).toEqual([false, true])
  })
})

describe('a family email draft', () => {
  it('is out of date once a comment on the report has changed', () => {
    const at = (updated_at) => familyPlan({
      reports: [{ id: 'r', student_id: 's', student_name: 'Test Child', lang: 'en', status: 'published' }], students: [], families: [],
      sends: [{ report_id: 'r', lang: 'en', draft_id: 'd', drafted_at: '2027-01-14T03:00:00Z', updated_at: '2027-01-14T03:00:00.5Z' }], sections: [{ report_id: 'r', updated_at }],
    })[0].stale
    expect([at('2027-01-13T03:00:00Z'), at('2027-01-15T03:00:00Z')]).toEqual([false, true])
  })
  it('is out of date once the homeroom comment or a course description of the class has changed', () => {
    const plan = (report, notes = []) => familyPlan({
      reports: [{ id: 'r', student_id: 's', student_name: 'Test Child', lang: 'en', status: 'published', year_group: 'Year 3', updated_at: '2027-01-13T03:00:00Z', ...report }], students: [], families: [],
      sends: [{ report_id: 'r', lang: 'en', draft_id: 'd', drafted_at: '2027-01-14T03:00:00Z', updated_at: '2027-01-14T03:00:00.5Z' }], sections: [], notes,
    })[0].stale
    const later = '2027-01-15T03:00:00Z'
    expect([plan({}), plan({ updated_at: later }), plan({ updated_at: later, status: 'sent' })]).toEqual([false, true, false])
    expect([plan({}, [{ year_group: 'Year 3', updated_at: later }]), plan({}, [{ year_group: 'Year 5', updated_at: later }])]).toEqual([true, false])
  })
})

describe('leaving a page with unsaved work', () => {
  const had = globalThis.window
  beforeEach(() => { globalThis.window = new EventTarget() })
  afterEach(() => { globalThis.window = had })
  it('quick find stays where it is when somebody says no', () => {
    expect(mayLeave()).toBe(true)
    window.addEventListener(LEAVE_EVENT, (e) => e.preventDefault())
    expect(mayLeave()).toBe(false)
  })
  it('says whether a page has asked, so nobody is asked twice', () => {
    expect(askToLeave()).toEqual({ ok: true, asked: false })
    window.addEventListener(LEAVE_EVENT, (e) => { e.asked = true })
    expect(askToLeave()).toEqual({ ok: true, asked: true })
  })
  it('asks for a link to another page of The Current only', () => {
    const click = (href, more = {}, a = {}) => ({ button: 0, target: { closest: () => ({ getAttribute: () => href, ...a }) }, ...more })
    expect([click('#/students'), click('#/schedule'), click('https://pra.edu.vn'), click('#/students', { ctrlKey: true }), click('#/students', {}, { target: '_blank' }), { button: 0, target: { closest: () => null } }, click('#/print/cover', {}, { dataset: { asksItself: '' } })]
      .map((e) => linkAway(e, '#/schedule'))).toEqual(['#/students', null, null, null, null, null, null])
  })
})

describe('a list and what is opened from it', () => {
  it('keeps the filters in the address, and only the ones in use', () => {
    const now = new URLSearchParams('lead=7&status=draft')
    expect(withValues(now, { status: 'ready', q: 'mai', group: '' }).toString()).toBe('lead=7&status=ready&q=mai')
    expect(withValues(now, { status: 'draft', q: '' })).toBe(null)
    expect(withValues(now, { status: '' }).toString()).toBe('lead=7')
  })
  it('goes back to the list as it was left', () => {
    expect([backTo('/reports', { state: { list: '?status=ready' } }), backTo('/reports', { state: null }), backTo('/reports', { state: { list: '//elsewhere' } })])
      .toEqual(['/reports?status=ready', '/reports', '/reports'])
  })
})

describe('the Trial days box', () => {
  it('shows the one day that is charged, and stays empty while a number is typed', () => {
    expect([trialDaysShown('trial', 0), trialDaysShown('trial', undefined), trialDaysShown('trial', 2), trialDaysShown('trial', ''), trialDaysShown('quarterly', 0)]).toEqual([1, 1, 2, '', 0])
  })
})

describe('a make-up day', () => {
  it('is not a class day by itself, and Home and Schedule can tell it from a closed one', () => {
    expect([isClassDay(DEFAULT_CALENDAR, '2027-01-29'), isMakeupDay(DEFAULT_CALENDAR, '2027-01-29'), isMakeupDay({ schoolYear: DEFAULT_CALENDAR.schoolYear }, '2027-02-01'), isMakeupDay(DEFAULT_CALENDAR, '2026-12-25')]).toEqual([false, true, true, false])
  })
})
