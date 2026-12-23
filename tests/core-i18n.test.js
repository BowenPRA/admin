import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it, expect } from 'vitest'
import { tFor } from '../src/lib/i18n.jsx'

const src = new URL('../src/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : /\.jsx?$/.test(e.name) ? [join(d, e.name)] : []))

describe('labels', () => {
  it('every t("…") in the code has its English and Vietnamese', () => {
    const en = tFor('en'), vi = tFor('vi')
    const missing = new Set() // a key with no label comes back as itself, in both languages
    for (const file of walk(src)) {
      if (file.endsWith('i18n.jsx')) continue
      for (const [, key] of readFileSync(file, 'utf8').matchAll(/(?<![\w.$])t\(\s*'([A-Za-z]\w*)'/g)) if (en(key) === key && vi(key) === key) missing.add(`${key} (${file.slice(src.length)})`)
    }
    expect([...missing]).toEqual([])
  })
})
