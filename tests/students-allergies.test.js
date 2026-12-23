import { describe, expect, it } from 'vitest'
import { allergyText } from '../src/lib/allergies.js'

describe('allergyText', () => {
  it('leaves out an answer that only says there are none', () => {
    for (const v of ['', null, undefined, ' ', '-', 'na', 'N/A', 'n/a.', 'None', 'NO', 'Không', 'không có', 'Khong', 'No known allergies'.toUpperCase()]) expect(allergyText(v)).toBe('')
  })
  it('keeps everything else exactly as written', () => {
    for (const v of ['Peanuts', 'No nuts', 'None known, but mild asthma', 'Không ăn được hải sản', 'no dairy', 'n/a for food, penicillin', 'Nashi pear']) expect(allergyText(v)).toBe(v)
  })
})
