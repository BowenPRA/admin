// Upper Secondary transcripts: one PDF per student per quarter. With Supabase they go
// in the private `adm-transcripts` bucket and the student's row in adm_upper_secondary
// holds { path, name, size, added_at }; offline the PDF is kept as a data URL in the
// row itself. See supabase/updates-2026-10-27-upper-secondary.sql.

import { supabase, hasSupabase } from './supabaseClient.js'
import { genId } from './db.js'
import { legalFirstName } from './names.js'

const BUCKET = 'adm-transcripts'
const MAX_BYTES = 10 * 1024 * 1024
export const SETUP_HINT = 'Upper Secondary is not set up yet: run supabase/updates-2026-10-27-upper-secondary.sql in Supabase first.'

/** Turns "no such table / bucket" and refusals into something the office can act on. */
export function transcriptError(e) {
  const msg = e?.message || String(e)
  if (/adm_upper_secondary|adm-transcripts|bucket not found|schema cache/i.test(msg) && /does not exist|not found|schema cache|could not find/i.test(msg)) return `${SETUP_HINT} (${msg})`
  if (/row-level security|violates/i.test(msg)) return 'Your account cannot change this. Head teachers, the office and the Upper Secondary homeroom teacher can.'
  return msg
}

const readDataUrl = (blob) => new Promise((resolve, reject) => {
  const r = new FileReader()
  r.onload = () => resolve(String(r.result))
  r.onerror = reject
  r.readAsDataURL(blob)
})

/** Stores one PDF for a student's quarter and returns the entry to keep in `row.transcript`. */
export async function uploadTranscript(row, file) {
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '')
  if (!isPdf) throw new Error(`"${file.name}" is not a PDF.`)
  if (file.size > MAX_BYTES) throw new Error(`"${file.name}" is larger than 10 MB.`)
  const entry = { name: file.name || 'transcript.pdf', size: file.size, added_at: new Date().toISOString() }
  if (!hasSupabase) return { ...entry, data: await readDataUrl(file) }
  const path = `${row.school_year}/${row.period_label}/${row.student_id}-${genId()}.pdf`.replace(/\s+/g, '-')
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: 'application/pdf', upsert: false })
  if (error) throw new Error(transcriptError(error))
  return { ...entry, path }
}

/** Opens a stored transcript in a new tab: a link that lasts an hour, or (offline) the PDF itself. */
export async function openTranscript(entry) {
  const tab = window.open('', '_blank')
  try {
    let url
    if (entry?.data) {
      // Browsers refuse to open a data: link in a new tab, so it is handed over as a blob: link.
      url = URL.createObjectURL(await (await fetch(entry.data)).blob())
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } else {
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(entry.path, 3600)
      if (error) throw new Error(transcriptError(error))
      url = data.signedUrl
    }
    if (tab) tab.location.href = url; else window.open(url, '_blank')
  } catch (e) { tab?.close(); throw e }
}

/** Removes a stored transcript (when it is replaced or taken off). */
export async function removeTranscript(entry) {
  if (!entry?.path || !hasSupabase) return
  const { error } = await supabase.storage.from(BUCKET).remove([entry.path])
  if (error) throw new Error(transcriptError(error))
}

// Letters without their Vietnamese marks, lower case, for matching names.
const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase()
const words = (s) => fold(s).split(/[^a-z0-9]+/).filter((w) => w.length > 1)

/**
 * The student a file's name points to, or null. "An Van Nguyen - Acellus progress Q1.pdf"
 * matches Nguyễn Văn An: the student whose name has the most words in the file name,
 * at least two (or the whole of a one-word nickname), and no other student as many.
 * The student's own first name has to be one of them: "Nguyen Van Binh.pdf" shares two words
 * with Nguyễn Văn An, but it is another child's transcript.
 */
export function studentForFile(fileName, students) {
  const inName = new Set(words(fileName.replace(/\.pdf$/i, '')))
  const scored = students.map((s) => {
    const first = words(legalFirstName(s).name).at(-1)
    const full = !first || inName.has(first) ? words(s.full_name).filter((w) => inName.has(w)).length : 0
    const nick = words(s.nickname)
    const nickHit = nick.length > 0 && nick.every((w) => inName.has(w))
    return { s, score: Math.max(full, nickHit ? Math.max(nick.length, 2) : 0) }
  }).filter((x) => x.score >= 2).sort((a, b) => b.score - a.score)
  if (!scored.length || (scored[1] && scored[1].score === scored[0].score)) return null
  return scored[0].s
}
