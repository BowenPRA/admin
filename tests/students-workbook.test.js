import { describe, it, expect } from 'vitest'
import ExcelJS from 'exceljs/dist/exceljs.min.js'
import { studentWorkbookBlob } from '../src/lib/studentWorkbook.js'
import { officeOrder } from '../src/lib/exportExcel.js'

// The student list as an Excel file (lib/studentWorkbook.js). Made-up people only.
const fam = { id: 'f', name: 'Test family', email: '', phone: '', language: 'en', contacts: [{ name: 'Test Mother', relation: 'Mother', email: 'mum@example.com', phone: '0900 000 001' }] }
const students = [
  { id: '1', full_name: 'Ann Test', nickname: 'Ann', level: 'Year 3', status: 'active', gender: 'female', dob: '2018-05-01', family_id: 'f', allergies: 'nuts', program: 'regular', start_date: '2026-10-26', end_date: '2026-11-13' },
  { id: '2', full_name: 'Ben Test', nickname: '', level: 'Nursery', status: 'pending', gender: 'male', dob: '2022-12-31', family_id: 'f', allergies: null, program: 'regular' },
  { id: '3', full_name: 'Cal Test', nickname: 'Cal', level: 'Year 3', status: 'inactive', gender: 'male', dob: null, family_id: null, parents_email: 'cal@example.com', parent_phone: '0900 000 002', program: 'regular' },
  { id: '4', full_name: 'Dan Test', nickname: 'Dan', level: null, status: 'active', gender: null, dob: '', family_id: null, program: null },
]
const book = async (list = students) => { const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await (await studentWorkbookBlob({ list, students, families: [fam], label: 'Enrolled' })).arrayBuffer()); return wb }
const values = (ws) => { const out = []; ws.eachRow((row) => out.push(row.values.slice(1).map((v) => (v && typeof v === 'object' && 'result' in v ? v.result : v && typeof v === 'object' && 'formula' in v ? '' : v)))); return out }

describe('the student list workbook', () => {
  it('is made even for a student with nearly nothing filled in, and counts everyone who is not Past', async () => {
    const wb = await book()
    expect(wb.worksheets.map((w) => w.name)).toEqual(['Summary', 'Students', 'Class lists', 'Allergies', 'Birthdays', 'Contacts'])
    const total = values(wb.getWorksheet('Summary')).find((r) => r[0] === 'TOTAL')
    expect(total.slice(1, 7)).toEqual([2, 1, 1, 1, 1, 3]) // enrolled, pending, boys, girls, allergies, total
  }, 30000)
  it('has the family’s contacts, the dates’ program and the birthdays as typed', async () => {
    const wb = await book()
    const ws = wb.getWorksheet('Students')
    const head = values(ws).find((r) => r[0] === 'No.')
    const row = values(ws).find((r) => r[3] === 'Ann Test')
    const get = (h) => row[head.indexOf(h)]
    expect([get('Program'), get('Parent emails'), get('Parent phones'), get('Status')]).toEqual(['Global', 'mum@example.com', '0900 000 001', 'Enrolled'])
    expect(get('Birthday').toISOString().slice(0, 10)).toBe('2018-05-01')
    expect(values(wb.getWorksheet('Allergies')).filter((r) => r[2] === 'Ann Test')).toHaveLength(1)
  }, 30000)
  it('an empty list still makes a file', async () => {
    expect((await book([])).worksheets).toHaveLength(6)
  }, 30000)
  it('office order: year group, then name', () => {
    expect(officeOrder(students).map((s) => s.id)).toEqual(['2', '1', '3', '4'])
  })
})
