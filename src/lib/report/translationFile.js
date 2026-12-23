// Translation by file: the head teacher downloads the reports' English text as
// one JSON file, has Claude (desktop app) fill in the Vietnamese, then uploads
// the file Claude returns. Nothing is sent anywhere by the app itself.

import { subjectByKey, sectionsByTier, studentSections, TIER_KEYS, templateForYearGroup, textLimits, writingFor, sectionTeacher, reportHomeroom, printedTeacher, isPublished, byTeacher, teacherGroups, groupCommentKey } from './utils'
import { legalFirstName } from '../names'
import { wordingIssues } from './wording'
import { viField, fromField, viState, sameText } from './viSource'

export const FILE_TYPE = 'pra-report-translation'

// Rewritten 23 October 2026 from the rules used for the first Vietnamese reports (Q1
// 2026-2027) and the website's VIETNAMESE.md: staff found a sentence-by-sentence
// translation of the website awkward, so the file asks for Vietnamese written as a
// Vietnamese teacher would write it, and spells out the words that make it read translated.
const INSTRUCTIONS = [
  'You are writing the Vietnamese page of Learning Progress Reports from Palm River Academy (PRA), a licensed English language center in Hội An. Teachers wrote the comments in English; Vietnamese parents read your Vietnamese as a separate printed page. PRA\'s Vietnamese staff found an earlier sentence-by-sentence translation awkward, so the test for every part is: would a thoughtful Vietnamese teacher at PRA have written this to the parents? Write it that way, then check that every fact, judgement, example and next step of the English is still there, in the same order of praise, next step and positive close.',
  'Fill in every empty "vietnamese" value in "shared_topics" and in every report\'s "parts". Do not change ids, "english" or anything else. Leave a "vietnamese" value that is already filled exactly as it is.',
  'A part with "vietnamese_before" was translated earlier, and then its English was changed: "english_before" is the English it was translated from. Start from "vietnamese_before" and change only what the new "english" needs; keep the rest of it word for word, as staff may have corrected it. If it still says what the new English says, give it back unchanged. Write the result in "vietnamese".',
  'The child: use the name exactly as the English writes it ("call_the_student" is the legal first name), never "nickname_do_not_use". For a pronoun use the report\'s "pronoun": "bé" in Nursery and Kindergarten, "em" from Year 1 up. Never "nó", "cậu bé", "cô bé", "bạn ấy". Do not start every sentence with the name; Vietnamese can leave out a subject that is clear.',
  'The teacher who wrote the part ("writer") speaks as "thầy" (Mr.) or "cô" (Ms.), never "tôi": "I look forward to..." is "Cô rất mong...". For "we", say who is meant ("thầy và em", "cả lớp"). Parents are "ba mẹ" and their child "con"; not "quý phụ huynh" or "bố mẹ".',
  'PRA is never a school: never "trường", "trường học", "nhà trường", "đến trường" for PRA ("môi trường" is fine). Students are "học viên", never "học sinh". The document is a "báo cáo tiến bộ học tập", never "học bạ". Assessments are "bài đánh giá" and scores "điểm", never "bài kiểm tra", "kiểm tra", "bài thi" or "thi". Periods are quarters: "quý", never "học kỳ" or "kỳ".',
  'Keep in English: year groups ("Year 7", never "lớp 7": Year 7 is grade 6 in Vietnam), Nursery, Kindergarten, Upper Secondary, named classes (Master Minds, Art of Science, Presentation & Play, Everyday Life), and words the child is learning in English, in quotation marks (các từ “mixing”, “stirring”; letter sounds, CVC). People\'s names and titles (Mr. Caleb), numbers, percentages and scores stay exactly as written. Subjects in running text: Toán, Khoa học, tiếng Anh, Mỹ thuật, Nấu ăn, Công nghệ, Vận động. For learning areas, levels and skills use "glossary".',
  'Natural, not translated: join or split sentences as Vietnamese needs, and give every sentence a subject and a verb. Say what a Vietnamese teacher says, not the English idiom: "a joy to teach" is "cô rất vui khi được dạy em", "continue to flourish" is "ngày càng tiến bộ", "give things a go" is "mạnh dạn thử". Do not translate "real", "truly", "genuinely" word for word. Avoid chains of "việc", "một cách" before every adjective, and "được" passives where Vietnamese uses an active verb.',
  'Never use these clichés: toàn diện, năng động, đẳng cấp, hàng đầu, chắp cánh, khơi dậy, khơi gợi, tiềm năng, hành trang, hành trình, vững bước, tương lai tươi sáng, vươn tầm, bứt phá, tỏa sáng, trải nghiệm tuyệt vời. Use the words of central and southern Vietnam (bị bệnh, not ốm; trái cây, not hoa quả), modern tone marks (hóa, khỏe, xóa, not hoá, khoẻ, xoá) and quotation marks “like this”.',
  'Each part has "max_chars", the most characters (spaces included) its box on the one-page report holds. Never go over it; count with code, not by eye. When the English is near the limit, say the same thing more tightly (join sentences, drop a repeated compliment), never by dropping a fact, a difficulty or a next step.',
  'Course descriptions in "shared_topics" print after the label "Nội dung đã học:", so a compact list of topics is right there, starting with a capital and ending with a full stop.',
  'Plain text only, no markdown and no line breaks. Translate only what is there: no greetings, additions or notes. If the English has a slip, translate what the teacher meant.',
  'When done, give back the complete file as a downloadable JSON file with exactly the same structure, named like the original with "-vi" added.',
]

/** Suggested message to type in the Claude desktop app with the file attached. */
export const CLAUDE_PROMPT = 'Please translate this Palm River Academy progress report file into Vietnamese. Follow the instructions inside the file, fill in every empty "vietnamese" value, and give me back the complete JSON file to download.'

const filled = (v) => !!(v || '').trim()

function glossary(settings) {
  const pairs = [
    ...(settings?.subjects || []),
    ...(settings?.levels || []),
    ...[settings?.skillGroups || [], ...Object.values(settings?.templates || {}).map((t) => t.skillGroups || [])]
      .flat().flatMap((g) => [g, ...(g.items || [])]),
  ].filter((x) => x?.name && x?.name_vi)
  return Object.fromEntries([['Learning Progress Report', 'Báo cáo tiến bộ học tập'], ...pairs.map((x) => [x.name, x.name_vi])])
}

/** The Vietnamese a part goes out with: as it is, or, when its English has changed since, empty with the earlier pair beside it. */
const vietnameseOf = (row, field) => (viState(row, field) === 'changed'
  ? { vietnamese: '', english_before: row[fromField(field)], vietnamese_before: row[viField(field)] }
  : { vietnamese: row[viField(field)] || '' })

const topicsLimit = (settings, key, yearGroup) =>
  textLimits(settings, { year_group: yearGroup, template: templateForYearGroup(settings, yearGroup)?.key })[subjectByKey(settings, key).kind === 'academic' ? 'academic_topics' : 'vocational_topics']

/** Every translatable part of one report: [{ id, where, writer, max_chars, english, vietnamese, english_before?, vietnamese_before? }]. */
function reportParts(report, sections, settings, teachers, schedule) {
  const parts = []
  const limits = textLimits(settings, report)
  const add = (kind, row, field, where, writer, max) => { if (filled(row[field])) parts.push({ id: `${kind}:${row.id}:${field}`, where, writer, max_chars: max, english: row[field].trim(), ...vietnameseOf(row, field) }) }
  add('report', report, 'homeroom_note', 'Homeroom teacher comment', printedTeacher(reportHomeroom(schedule, report)), limits.homeroom_note)
  const tiers = sectionsByTier(settings, sections, report.year_group)
  // A Global Program report grouped by teacher (since 19 November 2026) has one comment per teacher, on the group's lead section.
  const groups = byTeacher(settings, report) ? teacherGroups(settings, report, sections, teachers).groups : null
  for (const tier of TIER_KEYS) {
    for (const s of tiers[tier] || []) {
      let name = subjectByKey(settings, s.subject_key).name
      const writer = printedTeacher(sectionTeacher(teachers, s, report.year_group, settings.assistants))
      if (writingFor(settings, s.subject_key, report.year_group, report).comment) {
        let max = limits[tier === 'academic' ? 'academic_comment' : 'specialist_comment']
        if (groups) {
          const g = groups.find((x) => x.lead.id === s.id)
          if (!g) continue
          name = g.sections.map((x) => subjectByKey(settings, x.subject_key).name).join(', ')
          max = limits[groupCommentKey(g)]
        }
        add('section', s, 'comment', `${name}: ${groups ? 'one teacher comment' : 'individual teacher comment'}`, writer, max)
        // A Global Program report's next steps for the subject (since 18 November 2026).
        if (limits.next_steps) add('section', s, 'next_focus', `${name}: next steps`, writer, limits.next_steps)
      }
    }
  }
  return parts
}

/**
 * The file to download. Only reports set to English and Vietnamese are included.
 * `onlyMissing` leaves out parts that already have Vietnamese, unless their English has changed since.
 * Returns { data, filename, count, changed, total } (count = parts to translate, changed = those of them
 * whose English has changed since they were translated, total = parts in the file).
 */
export function buildTranslationFile({ reports, sections, notes, students, teachers = [], schedule = null, settings, period, yearGroup, onlyMissing = true }) {
  const bi = reports.filter((r) => r.lang === 'bi' && (!yearGroup || r.year_group === yearGroup))
    .sort((a, b) => String(a.year_group).localeCompare(String(b.year_group), undefined, { numeric: true }) || String(a.student_name).localeCompare(String(b.student_name)))
  const keep = (p) => !onlyMissing || !filled(p.vietnamese)
  const groups = new Set(bi.map((r) => r.year_group))
  const shared_topics = notes
    .filter((n) => groups.has(n.year_group) && filled(n.description))
    // Only areas with a course description on the page (core and vocational areas).
    .filter((n) => writingFor(settings, n.subject_key, n.year_group).description)
    .map((n) => ({ id: `note:${n.id}:description`, year_group: n.year_group, where: `${subjectByKey(settings, n.subject_key).name}: course description (topics covered this quarter), shared by every ${n.year_group} report`, max_chars: topicsLimit(settings, n.subject_key, n.year_group), english: n.description.trim(), ...vietnameseOf(n, 'description') }))
    .filter(keep)
  const out = bi.map((r) => {
    const student = students.find((s) => s.id === r.student_id)
    const legal = legalFirstName(student || { full_name: r.student_name })
    return {
      report_id: r.id,
      student: student?.full_name || r.student_name,
      year_group: r.year_group,
      call_the_student: legal.name,
      nickname_do_not_use: student?.nickname && student.nickname.toLowerCase() !== legal.name.toLowerCase() ? student.nickname : '',
      pronoun: templateForYearGroup(settings, r.year_group)?.key === 'early_years' ? 'bé' : 'em',
      parts: reportParts(r, studentSections(settings, sections.filter((s) => s.report_id === r.id), student), settings, teachers, schedule).filter(keep),
    }
  }).filter((r) => r.parts.length)
  const all = [...shared_topics, ...out.flatMap((r) => r.parts)]
  const count = all.filter((p) => !filled(p.vietnamese)).length
  const changed = all.filter((p) => p.vietnamese_before).length
  const data = {
    file_type: FILE_TYPE,
    version: 3, // 3: "english_before" and "vietnamese_before" on a part whose English has changed since (23 December 2026)
    instructions_for_claude: INSTRUCTIONS,
    academic_year: settings.schoolYear,
    period,
    year_group: yearGroup || 'All year groups',
    downloaded_at: new Date().toISOString(),
    glossary: glossary(settings),
    shared_topics,
    reports: out,
  }
  const slug = (s) => String(s || '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
  const filename = `PRA-reports-${slug(period)}-${slug(yearGroup || 'all')}-${settings.schoolYear}.json`
  return { data, filename, count, changed, total: all.length, reports: out.length }
}

/** Parse the uploaded text: plain JSON, or JSON inside a ``` block if pasted from a chat. */
export function parseTranslationFile(text) {
  let t = String(text || '').trim()
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (fence) t = fence[1].trim()
  let data
  try { data = JSON.parse(t) } catch { throw new Error('This file is not valid JSON. Upload the .json file Claude gave back.') }
  if (data?.file_type !== FILE_TYPE) throw new Error('This is not a Palm River Academy translation file.')
  return data
}

/** Every { id, english, vietnamese } in the file, wherever Claude put it. */
function collectParts(node, out = []) {
  if (Array.isArray(node)) node.forEach((n) => collectParts(n, out))
  else if (node && typeof node === 'object') {
    if (typeof node.id === 'string' && 'vietnamese' in node) out.push(node)
    else Object.values(node).forEach((n) => collectParts(n, out))
  }
  return out
}

/**
 * Compares the uploaded file with the reports as they are now. `teachers` (the Teachers page) groups
 * a Global Program report's classes, as in the file, so its comments are measured against the same limit.
 * Returns { changes, unchanged, emptyParts, notFound } where each change is
 * { kind: 'report'|'section'|'note', rowId, field, index?, vi, from, current, redo, fits, englishChanged, over, max, issues, where, who, published }.
 * `from` is the English it was made from, kept with it. `redo`: the box has Vietnamese that went out as
 * out of date and nobody has touched it since, so it is replaced without asking; `fits` when it came
 * back the same, so only the note that the English had changed goes.
 */
export function planTranslationImport(data, { reports, sections, notes, students, settings, teachers = [] }) {
  const changes = []
  let unchanged = 0, emptyParts = 0, notFound = 0
  const reportById = new Map(reports.map((r) => [r.id, r]))
  const sectionById = new Map(sections.map((s) => [s.id, s]))
  const noteById = new Map(notes.map((n) => [n.id, n]))
  const nameFor = (r) => {
    const student = students.find((s) => s.id === r?.student_id)
    return { who: student?.full_name || r?.student_name || '', legal: legalFirstName(student || { full_name: r?.student_name }).name, nickname: student?.nickname || '' }
  }
  for (const part of collectParts(data)) {
    const vi = String(part.vietnamese || '').normalize('NFC').trim()
    if (!vi) { emptyParts++; continue }
    // Parts from older files (next focus, experiences, student's words) no longer print, so they count as not found.
    const [kind, rowId, field] = part.id.split(':')
    let row, english, current, max, report, where = part.where || ''
    if (kind === 'report' && (row = reportById.get(rowId))) {
      report = row
      if (field === 'homeroom_note') { english = row.homeroom_note; current = row.homeroom_note_vi; max = textLimits(settings, row).homeroom_note }
    } else if (kind === 'section' && (row = sectionById.get(rowId))) {
      report = reportById.get(row.report_id)
      const tier = subjectByKey(settings, row.subject_key, report?.year_group).kind
      if (field === 'comment' && writingFor(settings, row.subject_key, report?.year_group, report).comment) {
        const g = byTeacher(settings, report) && teacherGroups(settings, report, sections.filter((s) => s.report_id === report.id), teachers).groups.find((x) => x.sections.some((s) => s.id === row.id))
        english = row.comment; current = row.comment_vi; max = textLimits(settings, report)[g ? groupCommentKey(g) : tier === 'academic' ? 'academic_comment' : 'specialist_comment']
      }
      // Next steps print only on a Global Program report; elsewhere they count as not found, as before.
      if (field === 'next_focus' && textLimits(settings, report).next_steps && writingFor(settings, row.subject_key, report?.year_group, report).comment) { english = row.next_focus; current = row.next_focus_vi; max = textLimits(settings, report).next_steps }
    } else if (kind === 'note' && field === 'description' && (row = noteById.get(rowId))) {
      english = row.description; current = row.description_vi; max = topicsLimit(settings, row.subject_key, row.year_group)
    }
    if (!row || max == null) { notFound++; continue }
    const redo = viState(row, field) === 'changed' && !!part.vietnamese_before && sameText(part.vietnamese_before, current)
    const fits = (current || '').trim() === vi
    if (fits && !redo) { unchanged++; continue }
    const n = kind === 'note' ? { who: `All ${row.year_group} reports`, legal: '', nickname: '' } : nameFor(report)
    changes.push({
      id: part.id, kind, rowId, field, vi, from: String(part.english || '').trim(), current: current || '', redo, fits, where, who: n.who,
      englishChanged: (english || '').trim() !== String(part.english || '').trim(),
      over: vi.length > max, max, published: isPublished(report),
      issues: wordingIssues(vi, { lang: 'vi', legalName: n.legal, nickname: n.nickname, messages: 'en' }),
    })
  }
  return { changes, unchanged, emptyParts, notFound }
}

/**
 * Writes the chosen changes, each one only its own Vietnamese column and the English it was made from: a teacher typing on the same
 * report meanwhile keeps every word (whole rows were written back until 22 December 2026). `db` is
 * the app's data layer. Returns how many records were written; throws when some were not, once
 * the others are saved.
 */
export async function applyTranslationImport(changes, db) {
  const store = { report: db.reports, section: db.sections, note: db.courseNotes }
  const rows = new Map()
  for (const c of changes) {
    const key = `${c.kind}:${c.rowId}`
    if (!rows.has(key)) rows.set(key, { kind: c.kind, id: c.rowId, fields: {} })
    rows.get(key).fields[viField(c.field)] = c.vi
    if (c.from) rows.get(key).fields[fromField(c.field)] = c.from
  }
  const list = [...rows.values()]
  const problems = []
  // A few at a time: a whole quarter is some 250 records.
  for (let i = 0; i < list.length; i += 10) {
    const done = await Promise.allSettled(list.slice(i, i + 10).map((r) => store[r.kind].patch(r.id, r.fields)))
    problems.push(...done.filter((d) => d.status === 'rejected').map((d) => d.reason?.message || String(d.reason)))
  }
  if (problems.length) throw new Error(`${problems.length} of ${list.length} record${list.length === 1 ? '' : 's'} could not be saved (${problems[0]}). The others are in. Choose the file again to fill in the rest.`)
  return list.length
}
