// The invoice PDF, made for real (pdfmake in node) and read back with pdf.js: every row must be in it.
// pdfmake keeps only the first page of a block marked unbreakable, and a table kept whole that is
// taller than a page would lose its last rows without any error.
import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'
import { fitInvoicePdf } from '../src/lib/invoicePdfLayout.js'
import { DEFAULT_FEES } from '../src/lib/fees.js'

const require = createRequire(import.meta.url)
const pdfMake = require('pdfmake')
const font = (f) => require.resolve(`pdfmake/fonts/Roboto/${f}.ttf`)
pdfMake.setFonts({ Roboto: { normal: font('Roboto-Regular'), bold: font('Roboto-Medium'), italics: font('Roboto-Italic'), bolditalics: font('Roboto-MediumItalic') } })
pdfMake.setLocalAccessPolicy(() => true)
pdfMake.setUrlAccessPolicy(() => false)

const section = (rows, note = '') => ({
  id: 's1', kind: 'custom', heading: 'Other fees', note, billedKeys: ['total'],
  columns: [{ key: 'name', label: 'Student', type: 'text' }, { key: 'item', label: 'Item', type: 'text' }, { key: 'total', label: 'Total', type: 'money' }],
  rows: Array.from({ length: rows }, (_, i) => ({ id: `r${i}`, cells: { name: 'Test Student', item: `mark${i + 1}x item`, total: 100000 } })),
})
async function read(doc) {
  const out = await fitInvoicePdf(pdfMake, { doc: { lang: 'en', intro: '', notes: [], deductions: [], flags: {}, ...doc }, number: 'PRA-2627-0001', students: 'Test Student', issueDate: 'January 5, 2027', dueDate: '', fees: DEFAULT_FEES, images: {} })
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await out.getBuffer()), verbosity: 0 }).promise
  let text = ''
  for (let n = 1; n <= pdf.numPages; n++) text += ` ${(await (await pdf.getPage(n)).getTextContent()).items.map((x) => x.str).join(' ')}`
  return { text, pages: pdf.numPages }
}
const missing = (text, n) => Array.from({ length: n }, (_, i) => i + 1).filter((i) => !text.includes(`mark${i}x`))

describe('no row is cut from an invoice', () => {
  for (const n of [6, 30, 60, 90]) {
    it(`a table of ${n} rows`, async () => {
      const { text, pages } = await read({ sections: [section(n)] })
      expect({ missing: missing(text, n), pages }).toEqual({ missing: [], pages })
    }, 60000)
  }
})
