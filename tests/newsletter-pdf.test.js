// The newsletter PDF, made for real (pdfmake in node, the fonts of public/fonts) and read back
// with pdf.js: every word an issue says must be in it. pdfmake keeps only the first page of a
// block marked unbreakable, so a long section kept whole loses its end without any error.
import { describe, it, expect } from 'vitest'
import path from 'node:path'
import { createRequire } from 'node:module'
import { buildPayload } from '../src/lib/newsletter/payload.js'
import { newsletterPdfDefinition, PDF_FONTS } from '../src/lib/newsletter/pdfLayout.js'

const require = createRequire(import.meta.url)
const pdfMake = require('pdfmake')
const font = (f) => path.resolve('public/fonts', f)
const FONTS = Object.fromEntries(Object.entries(PDF_FONTS).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([s, f]) => [s, font(f)]))]))
pdfMake.setFonts(FONTS)
pdfMake.setLocalAccessPolicy(() => true)
pdfMake.setUrlAccessPolicy(() => false)

// One pixel stands in for every photo.
const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='
const photo = (id) => ({ id, key: `i/${id}.jpg`, w: 1600, h: 1200, en: '', vi: '', cleared: true })
const issue = { id: 'i', edition: 'post', issue_date: '2026-11-13', school_year: '2026-2027', quarter: 2, week: 5, slug: '2026-27-q2-week-5', settings: {} }
const src = (p) => ({ src: `https://x.test/${p.id}.jpg` })

async function pdfText(parts, lang = 'en') {
  const payload = buildPayload(issue, parts, { photo: src })
  const images = {}
  for (const p of payload.parts) for (const ph of p.photos || []) images[ph.src] = { data: PIXEL, w: ph.w, h: ph.h }
  const def = newsletterPdfDefinition(payload, lang, { images, icons: {}, fonts: PDF_FONTS })
  const buf = await pdfMake.createPdf(def).getBuffer()
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), useSystemFonts: false, verbosity: 0 }).promise
  let text = ''
  for (let n = 1; n <= doc.numPages; n++) text += ` ${(await (await doc.getPage(n)).getTextContent()).items.map((x) => x.str).join(' ')}`
  return { text, pages: doc.numPages }
}
/** Sentences with a number each, so a missing one can be named. */
const words = (n, from = 1) => Array.from({ length: n }, (_, i) => `mark${from + i}x children counted shells and shared what they found.`).join(' ')
const missing = (text, n) => Array.from({ length: n }, (_, i) => i + 1).filter((i) => !text.includes(`mark${i}x`))
const story = (body, photos = []) => ({ id: 'aaaaaaaa-0000-4000-8000-000000000001', type: 'story', position: 100, data: { icon: 'book-open', en: { heading: 'A long section', when: '', body }, vi: {}, photos } })
const paras = (n, per) => Array.from({ length: n / per }, (_, k) => `<p>${words(per, k * per + 1)}</p>`).join('')

describe('nothing written is cut from the PDF', () => {
  for (const [name, n, photos] of [['no photo', 80, []], ['one photo, 2,400 characters', 40, [photo('p1')]], ['one photo, 4,800 characters', 80, [photo('p1')]], ['two photos', 80, [photo('p1'), photo('p2')]]]) {
    it(`a section with ${name}`, async () => {
      const { text, pages } = await pdfText([story(paras(n, 4), photos)])
      expect({ missing: missing(text, n), pages }).toEqual({ missing: [], pages })
    }, 60000)
  }
  it('a list of 60 short lines', async () => {
    const { text } = await pdfText([story(`<p>${Array.from({ length: 60 }, (_, i) => `mark${i + 1}x`).join('<br>')}</p>`)])
    expect(missing(text, 60)).toEqual([])
  }, 60000)
  it('the same in Vietnamese, which runs longer', async () => {
    const p = story(paras(40, 4), [photo('p1')])
    p.data.vi = { heading: 'Một mục dài', body: `<p>${Array.from({ length: 36 }, (_, i) => `mark${i + 1}x các con cùng nhau đếm vỏ sò và kể lại điều đã học được.`).join('</p><p>')}</p>` }
    const { text } = await pdfText([p], 'vi')
    expect(missing(text, 36)).toEqual([])
  }, 60000)
  it('a class with a very long card', async () => {
    const p = story(`<p><b>Phonics</b></p>${paras(80, 4)}<p><b>Math</b></p><p>Shapes.</p>`)
    p.data.en.heading = 'Nursery | Under the sea'
    const { text } = await pdfText([p])
    expect(missing(text, 80)).toEqual([])
  }, 60000)
  it('a checklist with long lines', async () => {
    const p = story(`<ul>${Array.from({ length: 8 }, (_, k) => `<li>${words(10, k * 10 + 1)}</li>`).join('')}</ul>`)
    const { text } = await pdfText([p])
    expect(missing(text, 80)).toEqual([])
  }, 60000)
  it('a list of dates with long lines', async () => {
    const p = story(`<ul>${Array.from({ length: 8 }, (_, k) => `<li><b>${k + 16} November:</b> ${words(10, k * 10 + 1)}</li>`).join('')}</ul>`)
    const { text } = await pdfText([p])
    expect(missing(text, 80)).toEqual([])
  }, 60000)
})
