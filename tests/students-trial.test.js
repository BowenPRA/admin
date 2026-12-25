import { describe, it, expect } from 'vitest'
import { db } from '../src/lib/db.js'
import { trialOf, isTrial, onTrial, trialOutcome, canRemoveTrial, trialMarks, addSchoolDays, schoolDays, nextSchoolDay, trialDay, trialMailState, trialsFor } from '../src/lib/trial.js'
import { trialFamilies, trialMailFamilies, trialDaysText, noteHours, trialClassDays, timetableLines, draftTrialMail, withTimetable, trialMailNews, gapsIn } from '../src/lib/trialMail.js'
import { calendarEntries, monthWeeks, shiftMonth } from '../src/lib/trialCalendar.js'
import { writeOnboarding } from '../src/lib/onboarding.js'

// Trial days, the trial calendar and the trial day email. Made-up people only.
const kid = (extra = {}) => ({ id: 'a', full_name: 'Test Ann', level: 'Year 3', status: 'pending', trial_from: '2026-11-25', trial_to: '2026-11-27', ...extra })
const TODAY = '2026-11-20' // a Friday

describe('trial days', () => {
  it('count school days, over a weekend and from one', () => {
    expect(addSchoolDays('2026-11-26', 3)).toBe('2026-11-30')
    expect(schoolDays('2026-11-26', '2026-11-30')).toBe(3)
    expect(nextSchoolDay('2026-11-21')).toBe('2026-11-23')
    expect(addSchoolDays('2026-11-21', 1)).toBe('2026-11-23')
    expect(trialDay({ from: '2026-11-26', to: '2026-11-30' }, '2026-11-30')).toEqual({ n: 3, of: 3 })
  })
  it('only a Pending student is on trial; the days stay on everyone', () => {
    expect(onTrial(kid(), '2026-11-27')).toBe(true)
    expect(onTrial(kid(), '2026-11-28')).toBe(false)
    expect(isTrial(kid({ status: 'active' }))).toBe(false)
    expect(trialOf(kid({ status: 'active' }))).toEqual({ from: '2026-11-25', to: '2026-11-27' })
    expect(trialOf(kid({ trial_to: '2026-11-01' })).to).toBe('2026-11-25')
    expect(trialOutcome(kid({ status: 'active' }))).toBe('joined')
    expect(trialOutcome(kid({ status: 'inactive' }))).toBe('not_joined')
    expect(trialOutcome(kid({ status: 'inactive', end_date: '2027-03-01' }))).toBe('left')
  })
  it('come off before the first day, or after it when the child never came', () => {
    const marks = (...st) => trialMarks(trialOf(kid()), st.map((status, i) => ({ status, date: `2026-11-2${5 + i}` })))
    expect(canRemoveTrial(kid(), null, TODAY)).toBe(true)
    expect(canRemoveTrial(kid(), null, '2026-11-25')).toBe(false) // the register not read yet
    expect(canRemoveTrial(kid(), marks('absent'), '2026-11-26')).toBe(true)
    expect(canRemoveTrial(kid(), marks('absent', 'late'), '2026-11-27')).toBe(false)
    expect(canRemoveTrial(kid({ status: 'active' }), marks(), '2026-11-26')).toBe(false)
  })
  it('stay on the office’s card for 30 days after they end, past the winter break', () => {
    expect(trialsFor([kid()], { today: '2026-12-27', withEnded: true }).ended).toHaveLength(1)
    expect(trialsFor([kid()], { today: '2026-12-28', withEnded: true }).ended).toHaveLength(0)
    const beforeBreak = kid({ trial_from: '2026-12-15', trial_to: '2026-12-17' })
    expect(trialsFor([beforeBreak], { today: '2027-01-05', withEnded: true }).ended).toHaveLength(1)
  })
})

describe('the trial calendar', () => {
  it('has whole weeks, and moves over the year end', () => {
    expect(monthWeeks('2026-11')[0]).toEqual(['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06'])
    expect(monthWeeks('2027-01')[0]).toEqual([null, null, null, null, '2027-01-01'])
    expect(monthWeeks('2026-12').flat().filter(Boolean)).toHaveLength(23)
    expect([shiftMonth('2026-12', 1), shiftMonth('2027-01', -1)]).toEqual(['2027-01', '2026-12'])
  })
  it('leaves out closed days and weekends; keeps ended trials only as records', () => {
    const opts = { from: '2026-11-01', to: '2026-11-30', today: TODAY, closed: new Set(['2026-11-26']) }
    expect(Object.keys(calendarEntries([kid({ trial_to: '2026-11-30' })], opts)).sort()).toEqual(['2026-11-25', '2026-11-27', '2026-11-30'])
    expect(calendarEntries([kid({ status: 'active' })], { ...opts, records: false })).toEqual({})
  })
  it('shows a Pending child’s first day once the trial has ended', () => {
    const starts = (extra, today) => {
      const out = calendarEntries([kid({ start_date: '2027-01-05', ...extra })], { from: '2026-11-01', to: '2027-01-31', today, records: false })
      return Object.entries(out).filter(([, list]) => list.some((e) => e.kind === 'start')).map(([d]) => d)
    }
    expect(starts({}, '2026-11-28')).toEqual(['2027-01-05'])
    expect(starts({}, '2026-11-27')).toEqual([]) // the last trial day: still on trial
    expect(starts({}, TODAY)).toEqual([])
    expect(starts({ start_date: '2026-11-26' }, '2026-11-28')).toEqual([]) // a start date inside the trial is a trial day
    expect(starts({ start_date: '2026-11-27' }, '2026-11-28')).toEqual([])
    expect(starts({ status: 'active' }, '2026-11-28')).toEqual(['2027-01-05'])
  })
})

describe('the trial day email', () => {
  const fam = { id: 'f', name: 'Test family', email: 'mum@example.com', contacts: [{ name: 'Test Mother', email: 'mum@example.com' }, { name: 'Test Father', email: 'dad@example.com' }] }
  const rec = (day) => ({ steps: { trial_mail: { at: '2026-11-18T03:00:00Z', by: 'office@example.com', for: day, to: 'mum@example.com' } } })
  it('is due once for each set of trial days', () => {
    expect(trialMailState(kid(), { today: TODAY })).toMatchObject({ sent: false, moved: false, soon: true })
    expect(trialMailState(kid(), { today: TODAY, flagDays: 3 }).soon).toBe(false)
    expect(trialMailState(kid({ onboarding: rec('2026-11-25') }), { today: TODAY }).sent).toBe(true)
    expect(trialMailState(kid({ onboarding: rec('2026-11-24') }), { today: TODAY })).toMatchObject({ sent: false, moved: true })
    expect(trialMailState(kid(), { today: '2026-11-26' })).toBeNull()
    expect(trialMailState(kid({ status: 'active' }), { today: TODAY })).toBeNull()
  })
  it('Home does not list a trial that started with no email sent', () => {
    const listed = (list, today) => trialMailFamilies(list, [], { today }).map((g) => g.kids[0].s.id)
    expect(listed([kid()], TODAY)).toEqual(['a'])
    expect(listed([kid()], '2026-11-25')).toEqual(['a']) // the first morning: it can still go
    expect(listed([kid()], '2026-11-26')).toEqual([])
    expect(listed([kid({ onboarding: rec('2026-11-25') })], '2026-11-26')).toEqual(['a']) // it went
    // One child under way, a brother still to come: the family still needs the email.
    expect(listed([kid({ family_id: 'f' }), kid({ id: 'b', family_id: 'f', trial_from: '2026-11-30', trial_to: '2026-11-30' })], '2026-11-26')).toEqual(['a'])
  })
  it('goes to one family’s own addresses, with every child on trial in it', () => {
    const list = [kid({ family_id: 'f', parents_email: 'old@example.com' }), kid({ id: 'b', full_name: 'Ben Test', family_id: 'f', trial_from: '2026-11-26' }), kid({ id: 'c', full_name: 'Test Cal', parents_email: 'cal@example.com' }), kid({ id: 'd', family_id: 'f', status: 'active' })]
    const groups = trialFamilies(list, [fam], { today: TODAY })
    expect(groups.map((g) => g.kids.map((k) => k.s.id))).toEqual([['a', 'b'], ['c']])
    const tpl = { subject: { en: '{first_day}' }, body: { en: 'Dear {parent},\n\n{schedule}\n\n{form}\n\n[Lunch]' } }
    const mail = draftTrialMail(groups[0], tpl, { students: list, enrollments: [{ student_id: 'a' }], today: TODAY })
    expect(mail.to).toBe('mum@example.com, dad@example.com')
    expect(mail.subject).toBe('Wednesday 25 November')
    expect(mail.text).toContain('Dear Test Mother')
    expect(mail.text).toContain('enrollment form for Ben')
    expect(gapsIn(mail.text)).toEqual(['[Lunch]'])
    expect(draftTrialMail(groups[1], tpl, { students: list, enrollments: null, today: TODAY }).to).toBe('cal@example.com')
  })
  it('names the days, the hours in the note, and one line a period', () => {
    expect(trialDaysText({ from: '2026-11-30', to: '2026-12-02' }, TODAY)).toBe('Monday 30 November to Wednesday 2 December')
    expect(trialDaysText({ from: '2027-01-05', to: '2027-01-05' }, TODAY)).toBe('Tuesday 5 January 2027')
    expect(noteHours('8:30 to 9:00, with a parent')).toEqual({ start: 510, end: 540 })
    expect(noteHours('with a parent')).toBeNull()
    expect(trialClassDays({ from: '2026-11-27', to: '2026-12-01' }, new Set(['2026-11-30']))).toEqual(['2026-11-27', '2026-12-01'])
    const cls = { rows: [{ time: '8:45–9:35', all: 'English' }, { time: '9:35–10:25', all: 'English' }, { time: '10:25–11:00', days: [{ s: 'Art' }, { s: 'Art' }, { s: 'Art' }, { s: 'Music' }, { s: 'Art' }] }] }
    expect(timetableLines(cls, ['2026-11-25', '2026-11-26'])).toEqual(['8:45–10:25 English', '10:25–11:00 Wed: Art; Thu: Music'])
    expect(timetableLines(cls, ['2026-11-25'], noteHours('9:00 to 9:30'))).toEqual(['9:00–9:30 English'])
  })
  it('takes the timetable out and puts it back where it was', () => {
    const m = { timetable: "Ann's timetable:\n8:45–9:35 English", scheduleHead: 'Trial day: Wednesday' }
    const text = `Hello\n\n${m.scheduleHead}\n\n${m.timetable}\n\nBye`
    const off = withTimetable(text, m, false)
    expect(off.text).toBe('Hello\n\nTrial day: Wednesday\n\nBye')
    expect(withTimetable(off.text, m, true).text).toBe(text)
    expect(withTimetable('Hello', m).fixed).toBe(true)
  })

  describe('a window that has been open a while', () => {
    const open = async () => {
      const s = await db.students.save(kid({ id: undefined, family_id: 'f' }))
      return { s, group: trialFamilies([s], [fam], { today: TODAY })[0] }
    }
    it('sends when nothing has changed', async () => {
      expect(await trialMailNews((await open()).group)).toBeNull()
    })
    it('stops when a colleague has sent it meanwhile', async () => {
      const { s, group } = await open()
      await writeOnboarding(db, s, (ob) => ({ ...ob, ...rec('2026-11-25') }))
      expect(await trialMailNews(group)).toMatchObject({ kind: 'sent', rec: { by: 'office@example.com' } })
    })
    it('stops when the days, or the time or note, are not the ones in the email any more', async () => {
      const a = await open()
      await db.students.patch(a.s.id, { trial_from: '2026-11-30', trial_to: '2026-11-30' })
      expect(await trialMailNews(a.group)).toEqual({ kind: 'moved' })
      const b = await open()
      await db.students.patch(b.s.id, { trial_note: '8:30 to 9:00' })
      expect(await trialMailNews(b.group)).toEqual({ kind: 'moved' })
    })
  })
})
