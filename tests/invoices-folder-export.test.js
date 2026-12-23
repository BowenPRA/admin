// The folder export against a pretend folder that, like Windows, takes "an.pdf" and "An.pdf" as one file.
import { describe, it, expect, vi } from 'vitest'
vi.mock('../src/lib/invoicePdf', () => ({ invoicePdfBlob: async (inv) => new Blob([`invoice ${inv.number}`]) }))
vi.mock('../src/lib/exportExcel', () => ({ invoiceWorkbookBlob: () => new Blob(['x']), studentListBlob: async () => new Blob(['x']), officeOrder: (s) => s }))
import { db } from '../src/lib/db.js'
import { runFolderExport, safeName } from '../src/lib/folderExport.js'

function folder() {
  const entries = new Map() // lower-case name -> { name, dir | blob }
  const missing = () => Object.assign(new Error('not found'), { name: 'NotFoundError' })
  return {
    entries,
    async getDirectoryHandle(name, { create } = {}) {
      const k = name.toLowerCase()
      if (!entries.has(k)) { if (!create) throw missing(); entries.set(k, { name, dir: folder() }) }
      return entries.get(k).dir
    },
    async getFileHandle(name, { create } = {}) {
      const k = name.toLowerCase()
      if (!entries.has(k)) { if (!create) throw missing(); entries.set(k, { name, blob: new Blob([]) }) }
      const e = entries.get(k)
      return { getFile: async () => e.blob, createWritable: async () => ({ write: async (b) => { e.blob = b }, close: async () => {} }) }
    },
    async removeEntry(name) { if (!entries.delete(name.toLowerCase())) throw missing() },
  }
}
const files = (f, at = '') => [...f.entries.values()].flatMap((e) => (e.dir ? files(e.dir, `${at}${e.name}/`) : [`${at}${e.name}`]))
const data = { fees: {}, students: [], families: [], teachers: [], reportSettings: {}, schedule: null }
const row = { status: 'sent', school_year: '2026-2027', lang: 'en', doc: { sections: [] } }

describe('folder export', () => {
  it('a name corrected in capitals only keeps its file', async () => {
    const inv = await db.invoices.save({ ...row, number: 'PRA-2627-0001', student_names: 'an' })
    const root = folder()
    expect((await runFolderExport(root, data)).counts.invoice).toBe(1)
    await db.invoices.patch(inv.id, { student_names: 'An' })
    await runFolderExport(root, data)
    expect(files(root).filter((f) => f.startsWith('Invoices/'))).toHaveLength(1)
  })
  it('a renamed student replaces the old file; a second run writes nothing new', async () => {
    const inv = await db.invoices.save({ ...row, number: 'PRA-2627-0001', student_names: 'An' })
    const root = folder()
    await runFolderExport(root, data)
    expect((await runFolderExport(root, data)).counts.invoice).toBe(0)
    await db.invoices.patch(inv.id, { student_names: 'Binh' })
    await runFolderExport(root, data)
    expect(files(root).filter((f) => f.startsWith('Invoices/'))).toEqual(['Invoices/2026-2027/PRA-2627-0001 – Binh (EN).pdf'])
  })
  it('leaves void invoices out and makes names Windows accepts', async () => {
    await db.invoices.save({ ...row, number: 'PRA-2627-0001', status: 'void' })
    const root = folder()
    await runFolderExport(root, data)
    expect(files(root).some((f) => f.startsWith('Invoices/'))).toBe(false)
    expect(safeName('Bé An: "A/B" .')).toBe('Bé An A B')
    expect(safeName('PRA-2627-0001')).toBe('PRA-2627-0001')
  })
})
