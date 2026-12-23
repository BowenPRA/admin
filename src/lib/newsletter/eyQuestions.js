// The Early Years weekly questions (Bowen, 22 October 2026). Each week the Nursery
// and Kindergarten teachers answer a short form about their class; Seth writes the
// Early Years newsletter from the answers, and at the end of the quarter the
// answers for one area, week by week, help with the progress reports.
//
// The questions are Seth's, from the forms in his Google Doc "Weekly Newsletters
// 2026-27" (Nursery Qs and Kindy Qs, one copy per week). They are grouped by the
// areas of the Early Years report (TEMPLATES.early_years in report/defaults.js):
// `area` is the report subject key, 'skills' the Early Years learner skills, and
// null a part that is for the newsletter only. Seth's "Morning Experiences" are
// spread over the areas they belong to (Show & Tell and Library under
// Communication & Language, Tinker & Explore under Understanding the World, Music
// under Make & Create, Mindfulness under Growing Together), as the reports do.
// Pure data and functions, no browser.

import { addDays, dateRange, toDate, isoOf } from './dates.js'

/** When the answers are wanted, in the page's subtitle (Bowen, 22 October 2026). */
export const ANSWER_BY = { en: 'the end of Thursday', vi: 'hết ngày thứ Năm' }

/** The two classes, with the year group their reports are for. */
export const EY_CLASSES = {
  nursery: { key: 'nursery', name: 'Nursery', yearGroup: 'Nursery', emoji: '🐣' },
  kindergarten: { key: 'kindergarten', name: 'Kindergarten', yearGroup: 'Kindergarten', emoji: '🐞' },
}
export const EY_CLASS_KEYS = Object.keys(EY_CLASSES)

const q = (key, en, vi, hint = '', hintVi = '') => ({ key, en, vi, hint, hintVi })

// Shared between the two forms.
const FOCUS = { key: 'focus', emoji: '🌟', en: 'Weekly Learning Focus', vi: 'Trọng tâm học tập trong tuần', area: null,
  questions: [q('1', 'What was the main focus of learning this week?', 'Tuần này các bé học tập trung vào điều gì?', 'One or two sentences.', 'Một hai câu.')] }
const APPLIED = (one, two) => ({ key: 'applied_english', emoji: '🗣', en: 'Applied English', vi: 'Tiếng Anh ứng dụng', area: 'applied_english', questions: [one, two] })
// `shared`: Mr. Seth answers Cooking once for both classes (Bowen, 23 December 2026), so an
// answer written under either class counts for, and shows under, both (holderOf below).
const COOKING = { key: 'cooking', emoji: '🍳', en: 'Cooking', vi: 'Nấu ăn', area: 'cooking', shared: true,
  questions: [
    q('1', 'What did children prepare?', 'Các bé đã làm món gì?', 'If there was no cooking this week, say so.', 'Nếu tuần này không có giờ nấu ăn, ghi rõ như vậy.'),
    q('2', 'What English vocabulary and practical life skills were reinforced?', 'Các bé được củng cố những từ vựng tiếng Anh và kỹ năng sống nào?'),
  ] }
const PHYSICAL = (hint, hintVi) => ({ key: 'physical', emoji: '🤸', en: 'Physical Development', vi: 'Phát triển thể chất', area: 'physical',
  questions: [q('1', 'How did children move, play and use their hands this week?', 'Tuần này các bé vận động, vui chơi và rèn luyện đôi tay như thế nào?', hint, hintVi)] })
const GROWING = (hint, hintVi) => ({ key: 'growing', emoji: '❤️', en: 'Growing Together', vi: 'Cùng nhau trưởng thành', area: 'skills',
  questions: [q('1', 'What positive behaviours or developmental milestones stood out this week?', 'Tuần này có những hành vi tích cực hoặc cột mốc phát triển nào nổi bật?', hint, hintVi)] })
const AHEAD = (en, vi, hint, hintVi) => ({ key: 'ahead', emoji: '📅', en: 'Looking Ahead', vi: 'Tuần tới', area: null, questions: [q('1', en, vi, hint, hintVi)] })
const REMINDERS = { key: 'reminders', emoji: '📌', en: 'Reminders', vi: 'Ghi nhớ', area: null,
  questions: [q('1', 'Any reminders or upcoming events for families?', 'Có điều gì cần nhắc gia đình, hoặc sự kiện nào sắp tới không?', 'One line each.', 'Mỗi việc một dòng.')] }

/**
 * The questions for each class, section by section, in the order of the report.
 * A section's `en` name is its heading in the newsletter. Maths is "Numbers &
 * Reasoning" and Kindergarten's science "Investigate & Describe" since 27 October
 * 2026 (Bowen), so the headings read as English classes, as on the reports. The
 * Vietnamese names were left as they were.
 */
export const EY_FORMS = {
  nursery: [
    FOCUS,
    { key: 'communication', emoji: '💬', en: 'Communication & Language', vi: 'Giao tiếp & Ngôn ngữ', area: 'communication',
      questions: [
        q('1', 'What did children listen to, talk about or share this week?', 'Tuần này các bé đã nghe, nói hoặc chia sẻ về điều gì?',
          '(Stories, songs, Show & Tell, Library, following directions, asking and answering questions)', '(Truyện, bài hát, Show & Tell, Thư viện, làm theo hướng dẫn, hỏi và trả lời)'),
        q('2', 'Which new English words or phrases did they start to use?', 'Các bé bắt đầu dùng những từ, cụm từ tiếng Anh mới nào?'),
      ] },
    { key: 'math', emoji: '🔢', en: 'Numbers & Reasoning', vi: 'Toán', area: 'math',
      questions: [q('1', 'What maths did children explore this week?', 'Tuần này các bé đã khám phá gì về Toán?',
        '(Counting, numbers, shapes, colours, sizes, sorting, patterns)', '(Đếm, chữ số, hình dạng, màu sắc, kích thước, phân loại, quy luật)')] },
    { key: 'understanding_world', emoji: '🔍', en: 'Theme-Based Discovery', vi: 'Khám phá theo chủ đề', area: 'understanding_world',
      questions: [
        q('1', 'What did children explore or investigate this week?', 'Tuần này các bé đã khám phá, tìm hiểu điều gì?', '(The theme, Tinker & Explore)', '(Chủ đề của tuần, Tinker & Explore)'),
        q('2', 'What new English vocabulary or language was reinforced through these experiences?', 'Qua những trải nghiệm này, các bé được củng cố những từ vựng, mẫu câu tiếng Anh mới nào?'),
      ] },
    APPLIED(
      q('1', 'What language skills were the focus this week?', 'Tuần này tập trung vào những kỹ năng ngôn ngữ nào?',
        '(Vocabulary, speaking, listening, phonological awareness, following directions, asking and answering questions, etc.)', '(Từ vựng, nói, nghe, nhận biết âm, làm theo hướng dẫn, hỏi và trả lời…)'),
      q('2', 'How are children becoming more confident using English?', 'Các bé tự tin hơn khi dùng tiếng Anh như thế nào?'),
    ),
    COOKING,
    PHYSICAL('(Outdoor play, dancing and action songs, Water Play, cutting, tracing)', '(Chơi ngoài trời, nhảy múa và hát kèm động tác, Water Play, cắt, tô nét)'),
    { key: 'expressive_arts', emoji: '🎨', en: 'Make & Create', vi: 'Sáng tạo', area: 'expressive_arts',
      questions: [
        q('1', 'What did children create, sing or act out?', 'Các bé đã làm, hát hoặc đóng vai điều gì?', '(Art and crafts, music, dancing, role play)', '(Mỹ thuật, thủ công, âm nhạc, nhảy múa, đóng vai)'),
        q('2', 'How did this activity help reinforce English vocabulary or communication?', 'Hoạt động này giúp củng cố từ vựng hoặc giao tiếp tiếng Anh như thế nào?'),
      ] },
    GROWING('(Confidence, independence, teamwork, curiosity, communication, resilience, kindness, Mindfulness, etc.)', '(Tự tin, tự lập, hợp tác, tò mò, giao tiếp, kiên trì, tử tế, Mindfulness…)'),
    AHEAD('What will children be exploring next week?', 'Tuần tới các bé sẽ khám phá điều gì?', '(The theme, the letters and sounds, the Doodle Town unit)', '(Chủ đề, chữ cái và âm, bài Doodle Town)'),
    REMINDERS,
  ],
  kindergarten: [
    FOCUS,
    { key: 'communication', emoji: '🔤', en: 'Phonics & Early Reading', vi: 'Ngữ âm và đọc sớm', area: 'communication',
      questions: [
        q('1', 'What phonics concepts, letters, sounds, or early reading skills were practised?', 'Các bé đã luyện những âm, chữ cái hoặc kỹ năng đọc sớm nào?'),
        q('2', 'What did children talk about, listen to or share?', 'Các bé đã nói, nghe hoặc chia sẻ về điều gì?', '(Stories, Show & Tell, Library, speaking in front of the class)', '(Truyện, Show & Tell, Thư viện, nói trước lớp)'),
      ] },
    { key: 'math', emoji: '🔢', en: 'Numbers & Reasoning', vi: 'Toán', area: 'math',
      questions: [q('1', 'What maths concepts were explored?', 'Các bé đã tìm hiểu những nội dung Toán nào?',
        '(Number sense, counting, patterns, shapes, measurement, sorting, etc.)', '(Số và đếm, quy luật, hình dạng, đo lường, phân loại…)')] },
    { key: 'understanding_world', emoji: '🌍', en: 'Understanding the World', vi: 'Khám phá thế giới xung quanh', area: 'understanding_world',
      questions: [
        q('1', 'What topic or concept did children investigate this week?', 'Tuần này các bé đã tìm hiểu chủ đề hoặc khái niệm nào?'),
        q('2', 'How did this learning help build English vocabulary and understanding?', 'Bài học này giúp các bé mở rộng vốn từ và hiểu biết bằng tiếng Anh như thế nào?'),
      ] },
    { key: 'science', emoji: '🔬', en: 'Investigate & Describe', vi: 'Khoa học và khám phá', area: 'understanding_world',
      questions: [
        q('1', 'What science topic, experiment, or investigation did children explore this week?', 'Tuần này các bé đã tìm hiểu chủ đề, thí nghiệm hoặc hoạt động khám phá khoa học nào?'),
        q('2', 'What new science vocabulary and observation skills were introduced?', 'Các bé được làm quen với những từ vựng khoa học và kỹ năng quan sát mới nào?'),
      ] },
    APPLIED(
      q('1', 'What vocabulary, language structures, or communication skills were introduced or reinforced this week?', 'Tuần này các bé được học hoặc củng cố những từ vựng, cấu trúc câu, kỹ năng giao tiếp nào?'),
      q('2', 'How are children growing in confidence using English?', 'Các bé ngày càng tự tin dùng tiếng Anh như thế nào?'),
    ),
    COOKING,
    PHYSICAL('(Yoga, Outdoor Learning, Water Play, games, cutting, tracing, letter formation)', '(Yoga, Outdoor Learning, Water Play, trò chơi, cắt, tô nét, tập viết chữ)'),
    { key: 'expressive_arts', emoji: '🎨', en: 'Creative & Play Experiences', vi: 'Sáng tạo và vui chơi', area: 'expressive_arts',
      questions: [
        q('1', 'What was a highlight from these experiences?', 'Điều gì nổi bật nhất trong các hoạt động này?', '(Free Play, Art, Library, music, role play, etc.)', '(Free Play, Mỹ thuật, Thư viện, âm nhạc, đóng vai…)'),
        q('2', 'How did these activities encourage communication, creativity, or collaboration in English?', 'Các hoạt động này khuyến khích các bé giao tiếp, sáng tạo hoặc hợp tác bằng tiếng Anh như thế nào?'),
      ] },
    GROWING('(Confidence, independence, resilience, teamwork, curiosity, communication, problem-solving, etc.)', '(Tự tin, tự lập, kiên trì, hợp tác, tò mò, giao tiếp, giải quyết vấn đề…)'),
    AHEAD('What will children be learning next week?', 'Tuần tới các bé sẽ học gì?', '(Phonics, maths, the topic)', '(Phonics, Toán, chủ đề)'),
    REMINDERS,
  ],
}

/** The teachers who usually answer a section: the report area's teacher (Teachers page), or the homeroom teacher. */
export function writersOf(section, yearGroup, teachers) {
  const list = (teachers || []).filter((t) => t.active !== false)
  if (section.area && section.area !== 'skills') {
    const by = list.filter((t) => (t.subjects || []).includes(`${section.area}:${yearGroup}`))
    if (by.length) return by
  }
  return list.filter((t) => (t.homeroom_groups || []).includes(yearGroup))
}

/** How an answer is stored: 'communication.2'. */
export const questionKey = (section, question) => `${section.key}.${question.key}`

/** The sections both classes answer once, together. */
const SHARED = new Set(EY_CLASS_KEYS.flatMap((ck) => EY_FORMS[ck].filter((s) => s.shared).map((s) => s.key)))

/**
 * Which class's saved answer a box shows and writes to. Its own, except in a shared section
 * (Cooking): there the class's own answer if it has one (earlier weeks have two), otherwise the
 * other class's, and a new answer is kept under Nursery. `has(classKey)` says whether that
 * class has an answer to this question.
 */
export function holderOf(classKey, key, has) {
  if (!SHARED.has(String(key).split('.')[0]) || has(classKey)) return classKey
  return EY_CLASS_KEYS.find((ck) => ck !== classKey && has(ck)) || EY_CLASS_KEYS[0]
}

/** One class's answers, with those it shares: (key) => text. `textOf(classKey, key)` gives a saved answer. */
export const classAnswers = (classKey, textOf) => (key) => textOf(holderOf(classKey, key, (ck) => !!String(textOf(ck, key) || '').trim()), key) || ''

/** A section's heading in copied text: "🍳 Cooking | Nursery & Kindergarten" for a shared one, as in the newsletter. */
export const copyHeading = (s) => `${s.emoji} ${s.en}${s.shared ? ` | ${EY_CLASS_KEYS.map((ck) => EY_CLASSES[ck].name).join(' & ')}` : ''}`

/** The report area's name on the Early Years report ('skills' = the learner skills); `short` takes the scores table's label where there is one. */
export function areaName(area, reportSettings, lang = 'en', short = false) {
  if (!area) return ''
  if (area === 'skills') return lang === 'vi' ? 'Kỹ năng học tập' : 'Learner skills'
  const s = (reportSettings?.subjects || []).find((x) => x.key === area)
  if (short && (lang === 'vi' ? s?.short_vi : s?.short)) return lang === 'vi' ? s.short_vi : s.short
  return (lang === 'vi' ? s?.name_vi : s?.name) || s?.name || area
}

/**
 * The weeks of a quarter, as the newsletter counts them (quarterWeek in dates.js):
 * week 1 is the week the quarter starts in, Monday to Friday. `from` and `to` are the
 * days of that week inside the quarter.
 */
export function quarterWeeks(calendar, quarter) {
  const q = (calendar?.quarters || []).find((x) => Number(String(x.id || '').replace(/\D/g, '')) === Number(quarter))
  if (!q?.start || !q?.end) return []
  const start = toDate(q.start)
  let monday = isoOf(new Date(start.getTime() - ((start.getUTCDay() + 6) % 7) * 864e5))
  const out = []
  for (let n = 1; monday <= q.end && n < 30; n++, monday = addDays(monday, 7)) {
    const friday = addDays(monday, 4)
    const from = monday < q.start ? q.start : monday
    const to = friday > q.end ? q.end : friday
    out.push({ week: n, monday, friday, from, to })
  }
  return out
}
/** "19–23 Oct" / "T2, 19/10 đến T6, 23/10". */
export const weekRange = (w, lang) => dateRange(w.from, w.to, lang).replace(/^(Mon|Tue|Wed|Thu|Fri) /, '').replace(/ to (Mon|Tue|Wed|Thu|Fri) /, '–')

/** Whether a section has an answer (one of its questions has a few words). */
export const answered = (section, get) => section.questions.some((qq) => String(get(questionKey(section, qq)) || '').trim().length >= 3)
/** How many of a class's sections are answered for a week: { done, total }. */
export function progress(classKey, get) {
  const form = EY_FORMS[classKey] || []
  return { done: form.filter((s) => answered(s, get)).length, total: form.length }
}

/**
 * One class's answers for a week as plain text, heading by heading, to paste into the
 * newsletter. Questions are left out; an unanswered section is too.
 */
export function answersText(classKey, get, title = '') {
  const form = EY_FORMS[classKey] || []
  const blocks = form.map((s) => {
    const lines = s.questions.map((qq) => String(get(questionKey(s, qq)) || '').trim()).filter(Boolean)
    return lines.length ? `${copyHeading(s)}\n${lines.join('\n')}` : ''
  }).filter(Boolean)
  return [title, ...blocks].filter(Boolean).join('\n\n')
}

/** One section's answers across the weeks of a quarter, for writing a report. */
export function areaText(classKey, sectionKeys, weeks, getFor) {
  const form = (EY_FORMS[classKey] || []).filter((s) => sectionKeys.includes(s.key))
  return weeks.map((w) => {
    const lines = form.flatMap((s) => s.questions.map((qq) => String(getFor(w.week, questionKey(s, qq)) || '').trim())).filter(Boolean)
    return lines.length ? `Week ${w.week}\n${lines.join('\n')}` : ''
  }).filter(Boolean).join('\n\n')
}
