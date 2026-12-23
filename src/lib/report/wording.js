// Wording rules for what teachers write on progress reports. The editor shows
// these as advice while typing; nothing is ever blocked.

import { foldName } from '../names.js'

// Unicode-aware whole-word match (\b does not understand Vietnamese letters).
const word = (w) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${w})(?![\\p{L}\\p{N}])`, 'iu')

const RULES = {
  en: [
    { re: word('schools?'), msg: 'Never call Palm River Academy a "school". Say "Palm River Academy" or "our learning community".' },
    { re: word('report\\s+cards?'), msg: 'This is a Learning Progress Report, not a "report card".' },
    { re: word('grades?|graded|grading'), msg: 'Say "scores" or "levels" instead of "grades".' },
    { re: /(?<!fair\s)(?<![\p{L}\p{N}])(?:tests?|tested|testing|exams?)(?![\p{L}\p{N}])/iu, msg: 'Say "assessments" instead of "tests".' },
    // The reporting period is a quarter. Only "term" as a period of time: not
    // "long-term", "in terms of", "key terms" (plural) or the term "fraction".
    { re: /(?<![\p{L}\p{N}-])(?:term|termly)(?![\p{L}\p{N}])(?!\s*["'“‘])/iu, msg: 'Say "quarter" instead of "term".' },
  ],
  vi: [
    { re: /(?<!môi\s)(?<![\p{L}])trường(?![\p{L}])(?!\s+hợp)/iu, msg: 'Không gọi Palm River Academy là "trường". Dùng "Palm River Academy" hoặc "trung tâm".', en: 'Says "trường" (school). Use "Palm River Academy" or "trung tâm".' },
    { re: word('học bạ|sổ liên lạc'), msg: 'Đây là Báo cáo tiến bộ học tập, không phải "học bạ".', en: 'Says "học bạ" (report card). It is a "Báo cáo tiến bộ học tập".' },
    { re: word('(?:bài\\s+)?kiểm tra|bài thi|thi cử'), msg: 'Dùng "bài đánh giá" thay cho "kiểm tra" / "bài thi".', en: 'Says "kiểm tra" / "bài thi" (test). Use "bài đánh giá" (assessment).' },
    { re: word('học kỳ|học kì'), msg: 'Dùng "quý" thay cho "học kỳ".', en: 'Says "học kỳ" (term). Use "quý" (quarter).' },
    { re: word('học sinh'), msg: 'Dùng "học viên" thay cho "học sinh". Khi nói về một học viên, viết "bé" hoặc "em".', en: 'Says "học sinh". Students are "học viên"; for one child write "bé" or "em".' },
  ],
}

/**
 * Messages for the rules `text` breaks, e.g. using a nickname instead of the legal first name.
 * `lang` is the language of the text; `messages: 'en'` explains Vietnamese problems in English.
 */
export function wordingIssues(text, { lang = 'en', legalName = '', nickname = '', messages } = {}) {
  const t = String(text || '')
  if (!t.trim()) return []
  const viMessages = lang === 'vi' && messages !== 'en'
  const out = RULES[lang === 'vi' ? 'vi' : 'en'].filter((r) => r.re.test(t)).map((r) => (viMessages || !r.en ? r.msg : r.en))
  const nick = foldName(nickname)
  const legal = foldName(legalName)
  // Only when the nickname is used on its own: "Chau" is flagged, "Bảo Châu" is not. And only with a
  // capital letter: "an", "may" and the Vietnamese "bị" are ordinary words, not An, May or Bi.
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const cased = t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
  const outsideLegal = legal ? cased.replace(new RegExp(word(esc(legal)).source, 'giu'), ' ') : cased
  const saysNick = nick && [...outsideLegal.matchAll(new RegExp(word(esc(nick)).source, 'giu'))].some((m) => /^\p{Lu}/u.test(m[0]))
  if (saysNick && legal && nick !== legal && !word(esc(legal)).test(nick)) {
    out.push(viMessages ? `Dùng tên chính thức "${legalName}", không dùng tên thường gọi "${nickname}".` : `Use the legal first name "${legalName}", not the nickname "${nickname}".`)
  }
  // "Bao Chau" typed without the accents of "Bảo Châu". Only with its capital
  // letters: Thế or Mỹ without accents would otherwise match every "the" and "my".
  const plain = legal.replace(/(?<![\p{L}\p{N}])\p{L}/gu, (c) => c.toUpperCase())
  if (legal && legal !== legalName.toLowerCase() && new RegExp(word(esc(plain)).source, 'u').test(t.normalize('NFC'))) {
    out.push(viMessages ? `Viết tên có dấu: "${legalName}".` : `Write the name with its Vietnamese accents: "${legalName}".`)
  }
  return out
}
