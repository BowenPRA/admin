import { genId } from '../db'
import { TEXT_LIMITS, TEXT_MINIMUMS, NAME_LEADS, PERIODS } from './defaults'
import { legalFirstName } from '../names'
import { classForYearGroup } from '../schedule'
import { partialFrom } from '../studentRecords'

export const fmtDate = (d, opts) => {
  if (!d) return ''
  const dt = new Date(d.length === 10 ? `${d}T00:00:00` : d)
  if (Number.isNaN(dt.getTime())) return d
  return dt.toLocaleDateString('en-GB', opts || { day: 'numeric', month: 'short', year: 'numeric' })
}

// A report's statuses in order. Sent = published and emailed to the family (since 26 October 2026).
export const REPORT_STATUSES = [['draft', 'Draft'], ['ready', 'Ready to review'], ['published', 'Published'], ['sent', 'Sent']]
/** Published or sent: finished, and locked for everyone but the head. */
export const isPublished = (r) => r?.status === 'published' || r?.status === 'sent'

/**
 * A learning area from Report settings. With `yearGroup`, as that year group has
 * it: an area with `specialistIn` (Movement: Year 7, since 22 October 2026) is a
 * specialist area there, with an individual comment and no fixed description;
 * and a template's `areaNames` rename an area in its year groups (none since
 * 22 October 2026).
 */
export function subjectByKey(settings, key, yearGroup) {
  let sub = (settings?.subjects || []).find((s) => s.key === key) || { key, name: key, kind: 'vocational' }
  const renamed = yearGroup && templateForYearGroup(settings, yearGroup)?.areaNames?.[key]
  if (renamed?.name) sub = { ...sub, name: renamed.name, name_vi: renamed.name_vi || sub.name_vi }
  return yearGroup && (sub.specialistIn || []).includes(yearGroup) ? { ...sub, kind: 'specialist', comment: false } : sub
}

/**
 * An area's name in two parts for the printed report: the lead ("Intensive English
 * in", a small line) and the class name ("Technology", in bold). A "the" after the lead
 * joins it ("Intensive English in the" / "Art of Science"). A name with a colon splits
 * there, as the "Life Skills: Technology" names did; any other name has no lead.
 */
export function nameParts(name) {
  const text = String(name || '').trim()
  const colon = text.indexOf(': ')
  if (colon > 0) return { lead: text.slice(0, colon), head: text.slice(colon + 2) }
  const lead = NAME_LEADS.find((p) => text.startsWith(p) && text.length > p.length)
  if (!lead) return { lead: '', head: text }
  const the = /^the (?=\S)/.exec(text.slice(lead.length))?.[0] || ''
  return { lead: `${lead}${the}`.trim(), head: text.slice(lead.length + the.length) }
}

export function levelInfo(settings, value) {
  const v = Number(value)
  return (settings?.levels || []).find((l) => l.value === v) || null
}

export function templateForYearGroup(settings, yg) {
  return Object.values(settings?.templates || {}).find((t) => !t.forProgram && (t.yearGroups || []).includes(yg)) || null
}

/**
 * A program's template (the Global Program, since 18 November 2026) as one year group has it:
 * the learning areas, learner skills, limits and headings of that year group's template, with
 * the program's own name, program line, headings and teacher prompts, and no review scores.
 */
export function programTemplate(own, base) {
  // Since the redesign (`nextSteps`), a subject's comment limit gives `nextSteps` characters to
  // the next steps box, so the subject has as many as on the year group's own report.
  const lim = { ...TEXT_LIMITS, ...(base?.limits || {}) }
  const split = Number(own.nextSteps) || 0
  const limits = split ? { ...lim, academic_comment: lim.academic_comment - split, specialist_comment: lim.specialist_comment - split, next_steps: split } : lim
  // The program's own ratings (English in Class). Nursery and Kindergarten rate their own Early Years
  // report's learner skills (Bowen, 19 November 2026), unless the program sets `skillGroupsEarly`.
  const early = (base?.yearGroups || []).some((g) => g === 'Nursery' || g === 'Kindergarten')
  const skillGroups = early ? (own.skillGroupsEarly?.length ? own.skillGroupsEarly : base?.skillGroups) : own.skillGroups || base?.skillGroups
  return {
    ...(base || {}), ...own,
    areas: templateAreas(base), yearGroups: [], scoreYearGroups: [], earlyYears: early,
    ...(skillGroups && { skillGroups }),
    limits, minimums: { ...TEXT_MINIMUMS, ...(base?.minimums || {}), ...(own.minimums || {}) },
    titles: { ...(base?.titles || {}), ...(own.titles || {}) },
  }
}

/** Whether a report prints on the program's own page (the Global Program, since 18 November 2026). */
export const ownLayout = (settings, report) => templateOf(settings, report)?.layout === 'global'

/** "6 weeks", "1 week", "3 days" (Vietnamese "6 tuần", "3 ngày"): a stay's length from its weekdays, or ''. */
export function stayLength(student, lang = 'en') {
  const from = String(student?.start_date || '').slice(0, 10)
  const to = String(student?.end_date || '').slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || to < from) return ''
  let days = 0
  for (const d = new Date(`${from}T00:00:00`); d <= new Date(`${to}T00:00:00`); d.setDate(d.getDate() + 1)) if (d.getDay() % 6) days++
  if (!days) return ''
  const vi = lang === 'vi'
  if (days < 5) return vi ? `${days} ngày` : `${days} day${days === 1 ? '' : 's'}`
  const weeks = Math.round(days / 5)
  return vi ? `${weeks} tuần` : `${weeks} week${weeks === 1 ? '' : 's'}`
}

/** The template a student's report is made from: their Program's (Global Program) when one serves it, else their year group's. */
export function templateForStudent(settings, student) {
  const own = Object.values(settings?.templates || {}).find((t) => t.forProgram && t.forProgram === student?.program)
  return own || templateForYearGroup(settings, student?.level)
}

/** The template a report was made from (or, failing that, the one for its year group). */
export function templateOf(settings, report) {
  const own = settings?.templates?.[report?.template]
  if (own?.forProgram) return programTemplate(own, templateForYearGroup(settings, report?.year_group))
  return own || templateForYearGroup(settings, report?.year_group) || null
}

/**
 * A Global Program student's stay as the report prints it, from their start and expected end
 * dates (Students → Enrollment): "3 November – 12 December 2026", "3/11 – 12/12/2026", or
 * "From 3 November 2026" with no end date; '' with no start date.
 */
export function stayLine(student, lang = 'en') {
  const from = String(student?.start_date || '').slice(0, 10)
  const to = String(student?.end_date || '').slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) return ''
  const d = (iso) => new Date(`${iso}T00:00:00`)
  const vi = lang === 'vi'
  const full = (iso) => (vi ? d(iso).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric', year: 'numeric' }) : d(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }))
  if (!/^\d{4}-\d{2}-\d{2}$/.test(to) || to < from) return vi ? `Từ ${full(from)}` : `From ${full(from)}`
  const sameYear = from.slice(0, 4) === to.slice(0, 4)
  const start = !sameYear ? full(from) : vi ? d(from).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric' }) : d(from).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })
  return `${start} – ${full(to)}`
}

/** Whether a report was made from a program's template (the Global Program). */
export const isProgramReport = (settings, report) => !!settings?.templates?.[report?.template]?.forProgram

/** Whether a part of this report ('homeroom', 'skills') may be left empty: the template's `optional` (Global Program). */
export const optionalPart = (settings, report, part) => (templateOf(settings, report)?.optional || []).includes(part)

/** Whether any learner skill has a level on this report. */
export const skillsRated = (report) => Object.values(report?.skills || {}).some((v) => v != null && v !== '')

/** Whether the homeroom comment prints: always, unless it is optional and empty (in English and Vietnamese). */
export const homeroomPrints = (settings, report) =>
  !optionalPart(settings, report, 'homeroom') || !!String(report?.homeroom_note || '').trim() || !!String(report?.homeroom_note_vi || '').trim()

/** Whether this report's year group has progress review scores (a template can limit them, e.g. Primary: Years 4 to 6). */
export function hasReviewScores(settings, report) {
  const only = templateOf(settings, report)?.scoreYearGroups
  return !Array.isArray(only) || only.includes(report?.year_group)
}

/** Character limits for a report's boxes: the standard ones, raised where its template says (Early Years Applied English). */
export const textLimits = (settings, report) => ({ ...TEXT_LIMITS, ...(templateOf(settings, report)?.limits || {}) })
/** Suggested minimums, likewise. */
export const textMinimums = (settings, report) => ({ ...TEXT_MINIMUMS, ...(templateOf(settings, report)?.minimums || {}) })

/** The learner skills rated on a report: its template's own (Early Years) or the shared ones. */
export function skillGroupsFor(settings, report) {
  const own = templateOf(settings, report)?.skillGroups
  return (Array.isArray(own) && own.length ? own : settings?.skillGroups) || []
}

export const TIER_KEYS = ['academic', 'specialist', 'vocational']

/**
 * What teachers write for a learning area: an individual comment on each
 * student, one course description for the year group, or both (core areas).
 * The tier (subject.kind) decides, except that a vocational area with
 * `comment: true` (Early Years Physical Development) takes a comment instead of
 * the description, and one with a fixed description in Report settings
 * (Movement) needs only a level. Every screen reads writingFor() so they agree;
 * given the year group, it also follows `specialistIn` (Year 7 Movement takes a
 * comment, as a specialist area).
 */
export const WRITING = {
  academic: { comment: true, description: true },
  specialist: { comment: true, description: false },
  vocational: { comment: false, description: true },
  levelOnly: { comment: false, description: false },
}
export function writingFor(settings, key, yearGroup, report = null) {
  const sub = subjectByKey(settings, key, yearGroup)
  let w = WRITING[sub.kind] || WRITING.vocational
  if (sub.kind === 'vocational' && sub.comment) w = WRITING.specialist
  else if (fixedDescription(sub)) w = WRITING.levelOnly
  // A Global Program report has no course descriptions: a comment where the area takes one, else a level.
  if (!report || !isProgramReport(settings, report)) return w
  const t = templateOf(settings, report)
  // Since 19 November 2026 (`byTeacher`) every class is part of its teacher's one comment, except the
  // template's `levelOnly` classes (Movement, Presentation & Play), which take a level only.
  if ((t?.levelOnly || []).includes(key)) return WRITING.levelOnly
  if (t?.byTeacher) return WRITING.specialist
  return w.comment ? WRITING.specialist : WRITING.levelOnly
}

/**
 * Whether a report groups its classes by teacher: a Global Program report since 19 November
 * 2026 (Bowen: "group by teacher and have one written comment from each teacher (except for
 * Mr. Chiến who does movement)").
 */
export const byTeacher = (settings, report) => !!(report && isProgramReport(settings, report) && templateOf(settings, report)?.byTeacher)

const foldName = (s) => String(s || '').normalize('NFC').trim().toLowerCase()
const wroteSomething = (s) => [s.comment, s.comment_vi, s.next_focus, s.next_focus_vi].some((x) => String(x || '').trim())

/**
 * The teacher a class is grouped under: the printed name ("Mr. Caleb"), from the Teachers page,
 * else the name saved on the section, with a helping teacher (Report settings → assistants) left
 * out where she shares the class, as on the printed page.
 */
function groupTeacher(settings, teachers, s, yearGroup) {
  const assistants = settings?.assistants || []
  const helps = new Set(assistants.map(foldName))
  const parts = sectionTeacher(teachers || [], s, yearGroup, assistants).split(' & ').map((p) => p.trim()).filter(Boolean)
  const leads = parts.filter((p) => !helps.has(foldName(p.replace(/^(Mr|Ms|Mrs|Miss|Dr)\.?\s+/i, ''))))
  return printedTeacher((leads.length ? leads : parts).join(' & '))
}

/**
 * A by-teacher report's classes (byTeacher): { groups, levelOnly }. Each group is one teacher's
 * classes in the page's order, { id, teacher, sections, lead, academic }: the teacher writes one
 * comment and next steps for all of them, kept in the comment and next_focus columns of the
 * group's `lead` (the first of its classes with anything written, else its first class); the
 * others take a level only. The classes with no teacher on the Teachers page share one group (no
 * `teacher`), so the page keeps one row per teacher however many are unlinked. `academic` (the group
 * has Math, Science or English) gives it the academic comment's limit, else the specialist one's.
 * `levelOnly` lists the classes with a level only (Movement, Presentation & Play).
 */
export function teacherGroups(settings, report, sections, teachers) {
  const yearGroup = report?.year_group
  const tiers = sectionsByTier(settings, sections || [], yearGroup)
  const all = TIER_KEYS.flatMap((t) => tiers[t])
  const writes = (s) => writingFor(settings, s.subject_key, yearGroup, report).comment
  const groups = []
  for (const s of all.filter(writes)) {
    const teacher = groupTeacher(settings, teachers, s, yearGroup)
    const id = teacher ? foldName(teacher) : '_unlinked'
    let g = groups.find((x) => x.id === id)
    if (!g) groups.push(g = { id, teacher, sections: [] })
    g.sections.push(s)
  }
  for (const g of groups) {
    g.lead = g.sections.find(wroteSomething) || g.sections[0]
    g.academic = g.sections.some((s) => tierOf(settings, s, yearGroup) === 'academic')
  }
  return { groups, levelOnly: all.filter((s) => !writes(s)) }
}

/** The limit (and minimum) key of a teacher's comment: the academic comment's when the group has an academic class. */
export const groupCommentKey = (g) => (g?.academic ? 'academic_comment' : 'specialist_comment')

/** The area's fixed course description ({ description, description_vi }), printed on every report instead of one written each quarter, or null. */
export const fixedDescription = (sub) =>
  (sub?.kind === 'vocational' && !sub.comment && String(sub.description || '').trim() ? { description: sub.description, description_vi: sub.description_vi || '' } : null)

/** A section's tier comes from the current settings (as `yearGroup` has the area), so re-tiering an area applies to existing reports. */
export function tierOf(settings, section, yearGroup) {
  const known = (settings?.subjects || []).some((s) => s.key === section.subject_key)
  return (known && subjectByKey(settings, section.subject_key, yearGroup).kind) || section.kind || 'vocational'
}

/** { academic: [...], specialist: [...], vocational: [...] } in the order areas are listed in settings, for one report's year group. */
export function sectionsByTier(settings, sections, yearGroup) {
  const keys = (settings?.subjects || []).map((s) => s.key)
  const order = (k) => (keys.includes(k) ? keys.indexOf(k) : keys.length)
  const sorted = [...sections].sort((a, b) => order(a.subject_key) - order(b.subject_key) || (a.sort ?? 0) - (b.sort ?? 0))
  return Object.fromEntries(TIER_KEYS.map((t) => [t, sorted.filter((s) => tierOf(settings, s, yearGroup) === t)]))
}

export const templateAreas = (t) => t?.areas || [...(t?.academic || []), ...(t?.specialist || []), ...(t?.vocational || [])]

/**
 * Learning areas a report for this template and year group contains (Movement
 * is Year 7 only, etc.). A partial-day student, who joins after the morning
 * lessons, has no academic areas.
 */
export function areasFor(settings, template, yearGroup, student = null) {
  const partial = !!partialFrom(student)
  // A program's template (Global Program) has the areas of the year group's own template.
  const t = template?.forProgram ? programTemplate(template, templateForYearGroup(settings, yearGroup)) : template
  return templateAreas(t).filter((k) => {
    const s = subjectByKey(settings, k)
    const only = s.yearGroups || []
    return (!only.length || only.includes(yearGroup)) && !(partial && s.kind === 'academic')
  })
}

/**
 * The sections a student's report is made of. For a partial-day student the
 * academic sections are left out (made before they went partial-day, they stay
 * saved and come back if the student returns to full days).
 */
export const studentSections = (settings, sections, student) =>
  (partialFrom(student) ? sections.filter((s) => tierOf(settings, s) !== 'academic') : sections)

/** Areas a report should have but does not, e.g. Movement on a report created before it was added. */
export function missingAreas(settings, report, sections, student = null) {
  const template = templateOf(settings, report)
  if (!template) return []
  return areasFor(settings, template, report.year_group, student).filter((k) => !sections.some((s) => s.subject_key === k))
}

/**
 * "Mr. Caleb" for the active teacher(s) linked to `movement:Year 7` on the Teachers page, or ''.
 * `assistants` (emails or names, Report settings) are left out where another teacher shares the area.
 */
export function teacherNameFor(teachers, key, yearGroup, assistants = []) {
  const fold = (s) => String(s || '').normalize('NFC').trim().toLowerCase()
  const helps = new Set(assistants.map(fold).filter(Boolean))
  const linked = (teachers || []).filter((x) => x.active !== false && (x.subjects || []).includes(`${key}:${yearGroup}`))
  const leads = linked.filter((t) => !helps.has(fold(t.email)) && !helps.has(fold(t.name)))
  return (leads.length ? leads : linked)
    .map((t) => `${t.title ? `${t.title} ` : ''}${t.name}`)
    .join(' & ')
}

/**
 * The teacher shown for a learning area. The Teachers page is the source, so
 * existing reports follow changes there; a name typed on the report is used
 * only while nobody is linked to that area and year group. The printed report
 * passes `assistants` (Report settings), so a helping teacher is left out.
 */
export const sectionTeacher = (teachers, section, yearGroup, assistants = []) =>
  teacherNameFor(teachers, section.subject_key, yearGroup, assistants) || section.teacher_name || ''

/** "Ms. Kiu": the homeroom teacher of the class a year group follows on the Schedule, or ''. */
export const scheduledHomeroom = (schedule, yearGroup) =>
  String((schedule && yearGroup && classForYearGroup(schedule, yearGroup)?.homeroom) || '').trim()

/**
 * The homeroom teacher shown on a report. The Schedule is the source, so
 * existing reports follow changes there; the name saved on the report is used
 * only while the Schedule has no homeroom teacher for that year group.
 */
export const reportHomeroom = (schedule, report) =>
  scheduledHomeroom(schedule, report?.year_group) || report?.homeroom_teacher || ''

/**
 * A teacher's name as the printed report shows it: without the initial that tells
 * two teachers apart in The Current ("Ms. Thắm V" prints "Ms. Thắm", "Mr. Caleb &
 * Ms. Thắm V" prints "Mr. Caleb & Ms. Thắm"; Bowen, 22 October 2026).
 */
export const printedTeacher = (name) => String(name || '').replace(/(\p{L}{2,}) \p{Lu}\.?(?= &|$)/gu, '$1').trim()

export const isHomeroomSignature = (sg) => /homeroom/i.test(sg?.role || '')

/** Signature lines, with the homeroom teacher's line named from the Schedule. */
export function reportSignatures(schedule, report) {
  const homeroom = scheduledHomeroom(schedule, report?.year_group)
  return (report?.signatures || []).map((sg) => (homeroom && isHomeroomSignature(sg) ? { ...sg, name: homeroom } : sg))
}

export function buildSection(reportId, key, settings, { yearGroup, prev, teachers } = {}) {
  const s = subjectByKey(settings, key)
  return {
    id: genId(), report_id: reportId, subject_key: key, kind: s.kind,
    sort: Math.max(0, (settings?.subjects || []).findIndex((x) => x.key === key)), name: s.name,
    level: null, level_prev: prev?.level ?? null, comment: '', comment_vi: '', next_focus: '',
    score_raw: '', score_pct: null, class_avg: null, teacher_name: teacherNameFor(teachers, key, yearGroup),
  }
}

/** Section rows for a brand-new report. */
export function buildSections(reportId, template, settings, { yearGroup, prevSections = [], teachers = [], student = null } = {}) {
  return areasFor(settings, template, yearGroup, student).map((key) =>
    buildSection(reportId, key, settings, { yearGroup, teachers, prev: prevSections.find((p) => p.subject_key === key) }))
}

/** Skeleton report row for a student + period. The student's `level` is the year group. */
export function buildReport(student, period, template, settings, homeroom = '') {
  return {
    id: genId(),
    student_id: student.id,
    student_name: student.full_name,
    school_year: settings.schoolYear,
    period_label: period.label,
    period_index: period.index,
    period_start: period.start || null,
    period_end: period.end || null,
    template: template.key,
    year_group: student.level,
    class_name: student.class_group || '',
    homeroom_teacher: homeroom,
    report_date: null,
    glance: '',
    overview_note: '',
    homeroom_note: '',
    homeroom_note_vi: '',
    experiences: [],
    student_voice: '',
    skills: {},
    skill_notes: {},
    status: 'draft',
    lang: 'en',
    show_course_notes: false,
    signatures: (settings.signatures || []).map((s) => (homeroom && isHomeroomSignature(s) && !s.name ? { ...s, name: homeroom } : { ...s })),
  }
}

/** Whether `text` is written: at least `min` characters (a box with no minimum only needs some text). */
const written = (text, min) => charCount(text) >= Math.max(1, min || 0)

/** What a section still needs: 'level', 'comment', 'next steps'. `min`: the characters a box needs to count as written ({}: any text). The rules are sectionDone's. */
function sectionNeeds(settings, s, report, ctx, min) {
  const needs = s.level ? [] : ['level']
  const tier = tierOf(settings, s, report?.year_group)
  if (!writingFor(settings, s.subject_key, report?.year_group, report).comment) return needs
  let key = tier === 'academic' ? 'academic_comment' : 'specialist_comment'
  if (ctx?.sections && byTeacher(settings, report)) {
    const g = teacherGroups(settings, report, ctx.sections, ctx.teachers).groups.find((x) => x.sections.some((y) => y.id === s.id))
    if (g && g.lead.id !== s.id) return needs
    if (g) key = groupCommentKey(g)
  }
  if (!written(s.comment, min[key])) needs.push('comment')
  // A Global Program subject also has its next steps (the next_focus column).
  if (textLimits(settings, report).next_steps && !written(s.next_focus, min.next_steps)) needs.push('next steps')
  return needs
}

/**
 * A section is done when it has a level and, for areas with an individual
 * comment, a comment at least as long as its minimum. A shorter comment is
 * flagged as incomplete everywhere (completion, task lists), though nothing
 * stops it being saved. `report` picks the template's minimums (Early Years).
 * On a report grouped by teacher (Global Program), `ctx` ({ sections, teachers }: the report's
 * sections and the Teachers page) finds the section's group: only the group's lead holds the
 * teacher's comment, and the others need a level only.
 */
export const sectionDone = (settings, s, report = null, ctx = null) =>
  !!s.level && !sectionNeeds(settings, s, report, ctx, textMinimums(settings, report)).length

/** The homeroom teacher comment is done once it reaches its minimum; an optional one (Global Program) always counts as done. */
export const homeroomDone = (settings, report) =>
  optionalPart(settings, report, 'homeroom') || written(report?.homeroom_note, textMinimums(settings, report).homeroom_note)

/** A course description (shared note) for `key` in `yearGroup` is done once it reaches its minimum (core areas have none). */
export function descriptionDone(settings, note, yearGroup) {
  const kind = subjectByKey(settings, note?.subject_key || '').kind
  const min = textMinimums(settings, { year_group: yearGroup })[kind === 'academic' ? 'academic_topics' : 'vocational_topics']
  return written(note?.description, min)
}

/** How much of a report is filled in: every section plus the homeroom teacher comment (unless it is optional). `teachers` groups a Global Program report's classes. */
export function completion(report, sections, settings, teachers = []) {
  const homeroom = optionalPart(settings, report, 'homeroom') ? 0 : 1
  const total = Math.max(1, sections.length + homeroom)
  const done = sections.filter((s) => sectionDone(settings, s, report, { sections, teachers })).length + (homeroom && homeroomDone(settings, report) ? 1 : 0)
  return { done, total, pct: Math.round((done / total) * 100) }
}

/**
 * What stops a report going to its family: a level not chosen, or a box its template needs left
 * empty. The parts completion() counts, so an optional one never stops it; a comment under its
 * minimum does not either. ['Math Topics (level, comment)', 'Homeroom (comment)']; on a report
 * grouped by teacher, the comment is named by its teacher.
 */
export function emptyParts(settings, report, sections, teachers = []) {
  const tiers = sectionsByTier(settings, sections, report.year_group)
  const groups = byTeacher(settings, report) ? teacherGroups(settings, report, sections, teachers).groups : []
  const out = TIER_KEYS.flatMap((t) => tiers[t]).flatMap((s) => {
    const needs = sectionNeeds(settings, s, report, { sections, teachers }, {})
    const area = nameParts(subjectByKey(settings, s.subject_key, report.year_group).name).head
    const teacher = groups.find((g) => g.lead.id === s.id)?.teacher
    if (!teacher) return needs.length ? [`${area} (${needs.join(', ')})`] : []
    const boxes = needs.filter((x) => x !== 'level')
    return [needs.includes('level') && `${area} (level)`, boxes.length > 0 && `${teacher} (${boxes.join(', ')})`].filter(Boolean)
  })
  return optionalPart(settings, report, 'homeroom') || written(report.homeroom_note) ? out : [...out, 'Homeroom (comment)']
}

export const HOMEROOM_PART = '_homeroom'

/**
 * The course descriptions one person still writes for these reports: one per
 * (year group, area) that is on their Teachers row (`subjects`), needs a
 * description (writingFor) and appears on at least one of the reports. Done
 * once the note has enough English text, or every report of the group is
 * published. `notes` are the period's adm_course_notes rows.
 *   [{ yearGroup, key, name, note, done, report }]  (report = where to write it: the first
 *   unpublished one that has the area; a partial-day student's report may not)
 */
export function descriptionTasks(settings, reports, sections, { subjects = [], notes = [] } = {}) {
  const out = []
  // Global Program reports print no course descriptions, so they set no description task.
  const regular = reports.filter((r) => !isProgramReport(settings, r))
  for (const yearGroup of [...new Set(regular.map((r) => r.year_group))]) {
    const rs = regular.filter((r) => r.year_group === yearGroup)
    const ids = new Set(rs.map((r) => r.id))
    const keys = [...new Set(sections.filter((s) => ids.has(s.report_id)).map((s) => s.subject_key))]
    for (const key of keys) {
      if (!subjects.includes(`${key}:${yearGroup}`) || !writingFor(settings, key, yearGroup).description) continue
      const note = notes.find((n) => n.year_group === yearGroup && n.subject_key === key) || null
      const done = rs.every(isPublished) || descriptionDone(settings, note || { subject_key: key }, yearGroup)
      const open = rs.filter((r) => !isPublished(r))
      const report = open.find((r) => sections.some((s) => s.report_id === r.id && s.subject_key === key)) || open[0] || rs[0]
      out.push({ yearGroup, key, name: subjectByKey(settings, key).name, note, done, report })
    }
  }
  return out
}

/**
 * One person's own share of the writing in a set of reports: the learning areas on
 * their Teachers row (`english:Year 7`) plus the homeroom comment for their homeroom
 * year groups. Heads may edit everything, but only what is assigned to them counts.
 * Parts of published reports count as done. Each area has a per-student part
 * (a level, plus an individual comment where the area has one) and, where the
 * area has a course description, one description task for the year group.
 *   { done, total, groups: [{ yearGroup, done, total,
 *       areas: [{ key, name, tier, writing, done, total, description: null | { done } }] }] }
 * Group and overall totals include the description tasks. Areas follow the
 * order of settings.subjects, with the homeroom comment last. `teachers` (the Teachers page)
 * groups a Global Program report's classes by teacher (sectionDone).
 */
export function reportWork(settings, reports, sections, { subjects = [], homeroom_groups = [], notes = [], teachers = [] } = {}) {
  const byReport = new Map()
  for (const s of sections) byReport.set(s.report_id, [...(byReport.get(s.report_id) || []), s])
  const groups = new Map()
  const areaOf = (yearGroup, key) => {
    if (!groups.has(yearGroup)) groups.set(yearGroup, { yearGroup, done: 0, total: 0, areas: new Map() })
    const g = groups.get(yearGroup)
    if (!g.areas.has(key)) {
      const homeroom = key === HOMEROOM_PART
      g.areas.set(key, { key, name: homeroom ? 'Homeroom' : subjectByKey(settings, key).name, tier: homeroom ? null : subjectByKey(settings, key, yearGroup).kind, writing: homeroom ? null : writingFor(settings, key, yearGroup), done: 0, total: 0, description: null })
    }
    return [g, g.areas.get(key)]
  }
  const tally = (yearGroup, key, done) => {
    const [g, a] = areaOf(yearGroup, key)
    a.total++; g.total++
    if (done) { a.done++; g.done++ }
  }
  for (const r of reports) {
    const published = isPublished(r)
    for (const s of byReport.get(r.id) || []) {
      if (subjects.includes(`${s.subject_key}:${r.year_group}`)) tally(r.year_group, s.subject_key, published || sectionDone(settings, s, r, { sections: byReport.get(r.id), teachers }))
    }
    // An optional homeroom comment (Global Program) is not on anyone's list.
    if (homeroom_groups.includes(r.year_group) && !optionalPart(settings, r, 'homeroom')) tally(r.year_group, HOMEROOM_PART, published || homeroomDone(settings, r))
  }
  for (const d of descriptionTasks(settings, reports, sections, { subjects, notes })) {
    const [g, a] = areaOf(d.yearGroup, d.key)
    a.description = { done: d.done }
    g.total++
    if (d.done) g.done++
  }
  const keys = (settings?.subjects || []).map((s) => s.key)
  const order = (k) => (k === HOMEROOM_PART ? Infinity : keys.includes(k) ? keys.indexOf(k) : keys.length)
  const list = [...groups.values()].map((g) => ({ ...g, areas: [...g.areas.values()].sort((a, b) => order(a.key) - order(b.key)) }))
  return { done: list.reduce((n, g) => n + g.done, 0), total: list.reduce((n, g) => n + g.total, 0), groups: list }
}

export const hasNum = (v) => v !== null && v !== undefined && v !== '' && !Number.isNaN(Number(v))

/**
 * Every score behind the class reference for one area in one period: the other students'
 * (`cohort`: their sections, each with its report's `period_index`) and this student's own
 * section. Blanks and N/A are left out. The reference is worked out from these each time a
 * report is drawn, so it always covers every score entered so far.
 */
export function classScores(cohort, periodIndex, key, own, field = 'score_pct') {
  const naField = field === 'summative_pct' ? 'summative_raw' : 'score_raw'
  return [...cohort.filter((c) => c.period_index === periodIndex && c.subject_key === key), own]
    .filter((s) => s && !isNA(s[naField]) && hasNum(s[field])).map((s) => Number(s[field]))
}

/** "45/50" -> 90, "42.5/50" and "42,5/50" -> 85; anything else -> null, as is a score above its total ("45/5" while typing). */
export function pctFromRaw(raw) {
  const m = String(raw || '').replace(/,/g, '.').match(/^\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s*$/)
  const pct = m && parseFloat(m[2]) > 0 ? Math.round((parseFloat(m[1]) / parseFloat(m[2])) * 100) : null
  return pct != null && pct <= 100 ? pct : null
}

/** A percentage typed by hand that cannot be right. */
export const overHundred = (pct) => hasNum(pct) && Number(pct) > 100

/** A teacher can type N/A as the raw score when a student was not reviewed. */
export const isNA = (raw) => /^\s*n\s*\/?\s*a\s*$/i.test(raw || '')

/**
 * Rows for the review score table: one per scored academic area, with a cell
 * per period plus a summative cell. Cell states:
 *   score  a percentage (with the class average as `ref` when known)
 *   tbd    still to come: a later quarter, or this quarter's score not entered yet
 *   na     not enrolled that quarter (no report), or N/A typed as the score
 *   blank  an earlier report exists but no score was recorded
 * The summative is the end-of-year test, entered on the last period's report
 * (earlier reports show TBD).
 */
export function reviewRows(settings, { report, sections, history = [], cohort = [] }) {
  if (!hasReviewScores(settings, report)) return []
  const periods = settings?.periods || []
  const cur = Number(report.period_index)
  const last = Math.max(...periods.map((p) => Number(p.index)), cur)
  return sectionsByTier(settings, sections).academic
    .filter((sec) => subjectByKey(settings, sec.subject_key).scored !== false)
    .map((sec) => {
      const key = sec.subject_key
      const cells = periods.map((p) => {
        const idx = Number(p.index)
        if (idx > cur) return { state: 'tbd' }
        const past = idx === cur ? { sections } : history.find((h) => Number(h.report.period_index) === idx)
        if (!past) return { state: 'na' }
        const found = past.sections.find((x) => x.subject_key === key)
        if (!found || isNA(found.score_raw)) return { state: 'na' }
        if (!hasNum(found.score_pct)) return { state: idx === cur ? 'tbd' : 'blank' }
        return { state: 'score', pct: Math.round(Number(found.score_pct)), ref: avg(classScores(cohort, idx, key, found)) }
      })
      let summative = { state: 'tbd' }
      if (cur >= last && isNA(sec.summative_raw)) summative = { state: 'na' }
      else if (cur >= last && hasNum(sec.summative_pct)) summative = { state: 'score', pct: Math.round(Number(sec.summative_pct)), ref: avg(classScores(cohort, cur, key, sec, 'summative_pct')) }
      return { key, name: subjectByKey(settings, key).name, icon: subjectByKey(settings, key).icon, cells, summative }
    })
}

export function avg(nums) {
  const xs = nums.filter(hasNum).map(Number)
  return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null
}

// Reports use the student's legal first name, never the nickname.
export const firstName = (student) => legalFirstName(student).name

export const charCount = (t) => (t || '').trim().length

export function currentPeriod(settings) {
  // Today in local time (toISOString is UTC: still yesterday until 7am in Vietnam).
  const d = new Date()
  const t = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const ps = settings?.periods || []
  // A period that has ended stays current until its reports go out (on that day too), even
  // once the next period has started. Settings saved before `reports` existed take the default.
  const reportsDay = (p) => p.reports || PERIODS.find((x) => Number(x.index) === Number(p.index))?.reports || ''
  const finishing = [...ps].reverse().find((p) => p.end && p.end < t && t <= reportsDay(p))
  // Between two periods it is still the one that just ended (its reports are
  // being finished), not the next one. Before the year starts, the first.
  const ended = [...ps].reverse().find((p) => p.end && p.end < t)
  return finishing || ps.find((p) => p.start <= t && t <= p.end) || ended || ps.find((p) => t < p.start) || ps[ps.length - 1] || null
}
