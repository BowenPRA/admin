import { describe, it, expect } from 'vitest'
import { proposeFamilies } from '../src/lib/families.js'
import { contactsOf } from '../src/lib/studentRecords.js'
import { fixSlip, emailIssues } from '../src/lib/emailCheck.js'

// Group into families (lib/families.js) and the email box check. Made-up people only.
const kid = (id, extra) => ({ id, full_name: `Test ${id}`, status: 'active', parents_email: '', parent_phone: '', ...extra })

describe('Group into families', () => {
  it('keeps two phone numbers in one box as two numbers', () => {
    const { create } = proposeFamilies([kid('Ann', { parent_phone: 'Mẹ: 0900 000 001 | Bố: 0900 000 002' }), kid('Ben', { parent_phone: '0900000001' })], [])
    expect(create).toHaveLength(1)
    expect(create[0].names).toEqual(['Test Ann', 'Test Ben'])
    const phones = contactsOf({ phone: create[0].phone }).map((c) => c.phone.replace(/\D/g, ''))
    expect(phones).toEqual(['0900000001', '0900000002'])
  })
  it('takes +84 and 0 as the same number', () => {
    const { create } = proposeFamilies([kid('Ann', { parent_phone: '+84 900 000 001' }), kid('Ben', { parent_phone: '0900.000.001' })], [])
    expect(create).toHaveLength(1)
  })
  it('does not join strangers: different numbers, short numbers, no contacts', () => {
    const { create } = proposeFamilies([kid('Ann', { parent_phone: '0900000001' }), kid('Ben', { parent_phone: '0900000003' }), kid('Cal', { parent_phone: '115' }), kid('Dan', { parent_phone: '115' }), kid('Eve', {}), kid('Fay', {})], [])
    expect(create.every((c) => c.studentIds.length === 1)).toBe(true)
  })
  it('puts a sibling in the family that is there, and leaves past students out', () => {
    const fam = { id: 'f1', name: "Ann's family" }
    const { create, attach } = proposeFamilies([kid('Ann', { family_id: 'f1', parents_email: 'a@example.com' }), kid('Ben', { parents_email: 'A@example.com, b@example.com' }), kid('Old', { status: 'inactive', parents_email: 'a@example.com' })], [fam])
    expect(create).toEqual([])
    expect(attach).toMatchObject([{ familyId: 'f1', studentIds: ['Ben'] }])
  })
})

describe('putting a mistyped address right', () => {
  it('changes only that address', () => {
    const text = 'test@gmail.co, test@gmail.com'
    const [slip] = emailIssues(text).slips
    expect(fixSlip(text, slip)).toBe('test@gmail.com, test@gmail.com')
  })
  it('keeps the rest of the box as typed', () => {
    const text = 'an@gmai.com ; other@example.org'
    expect(fixSlip(text, emailIssues(text).slips[0])).toBe('an@gmail.com ; other@example.org')
  })
})
