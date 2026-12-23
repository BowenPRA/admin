// Birthdays: which day, who is here for it, and a homeroom teacher's class. Made-up children.
import { describe, expect, it } from 'vitest'
import { birthdayIn, birthdaysBetween, classLevels, daysUntil, lastOfMonth, monthAfter, staffBirthdaysBetween, withoutBirthday } from '../src/lib/birthdays.js'

const kid = (o) => ({ id: o.full_name, status: 'active', level: 'Year 2', ...o })
const names = (list) => list.map((b) => `${(b.s || b.staff).full_name || b.staff.name} ${b.date} ${b.age}`)

describe('the day', () => {
  it('29 February is kept on the 28th when there is no 29th', () => {
    expect([birthdayIn('2020-02-29', 2027), birthdayIn('2020-02-29', 2028), birthdayIn('2020-03-01', 2027)]).toEqual(['2027-02-28', '2028-02-29', '2027-03-01'])
  })
  it('months and days to go', () => {
    expect([monthAfter('2026-12'), monthAfter('2026-12', 3), lastOfMonth('2027-02'), daysUntil('2027-01-01', '2026-12-23')]).toEqual(['2027-01', '2027-03', '2027-02-28', 9])
  })
})

describe('who has a birthday', () => {
  it('in order over the new year, with the age they turn', () => {
    const list = [kid({ full_name: 'Jan', dob: '2019-01-06' }), kid({ full_name: 'Dec', dob: '2020-12-24' }), kid({ full_name: 'Nov', dob: '2020-11-30' })]
    expect(names(birthdaysBetween(list, '2026-12-23', '2027-01-31'))).toEqual(['Dec 2026-12-24 6', 'Jan 2027-01-06 8'])
  })
  it('only children who are here that day', () => {
    const dob = '2018-01-20'
    const list = [
      kid({ full_name: 'Stays', dob }),
      kid({ full_name: 'Leaves before', dob, end_date: '2027-01-15' }),
      kid({ full_name: 'Last day', dob, end_date: '2027-01-20' }),
      kid({ full_name: 'Starts after', dob, start_date: '2027-02-01' }),
      kid({ full_name: 'New by then', dob, status: 'pending', start_date: '2027-01-05' }),
      kid({ full_name: 'No first day', dob, status: 'pending' }),
      kid({ full_name: 'Past', dob, status: 'inactive' }),
      kid({ full_name: 'No birthday', dob: null }),
    ]
    expect(birthdaysBetween(list, '2027-01-01', '2027-01-31').map((b) => b.s.full_name)).toEqual(['Last day', 'New by then', 'Stays'])
    expect(withoutBirthday(list).map((s) => s.full_name)).toEqual(['No birthday'])
  })
  it('a year that cannot be right gives no age', () => {
    expect(birthdaysBetween([kid({ full_name: 'Typo', dob: '2027-01-10' })], '2027-01-01', '2027-01-31')[0].age).toBeNull()
  })
  it('staff by day and month, without an age, and not once they have left', () => {
    const staff = [{ id: 1, name: 'An', birthday: '1990-01-02' }, { id: 2, name: 'Bo', birthday: '1990-01-03', active: false }, { id: 3, name: 'Chi' }]
    expect(names(staffBirthdaysBetween(staff, '2026-12-20', '2027-01-31'))).toEqual(['An 2027-01-02 null'])
  })
})

it('a homeroom class is every year group taught in it', () => {
  const schedule = { classes: [{ yearGroups: ['Year 2', 'Year 3'] }, { yearGroups: ['Year 5'] }] }
  expect([classLevels(schedule, ['Year 2']), classLevels(schedule, ['*']), classLevels(null, ['Year 7'])]).toEqual([['Year 2', 'Year 3'], [], ['Year 7']])
})
