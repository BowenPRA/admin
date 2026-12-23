// A nationality typed on a form, as one English word the lists can be sorted by:
// "israel", "Isreli" and "ISRAELI" -> "Israeli"; "Việt Nam" -> "Vietnamese". Shown to the
// office as a suggestion next to what the family wrote. A word it does not know is kept.

import { foldName, tidyName } from './names.js'

// Nationality: the countries and other words people write for it (folded: small letters, no accents).
const NATIONS = {
  Afghan: 'afghanistan', Albanian: 'albania', Algerian: 'algeria', American: 'usa|us|u s a|u s|united states|united states of america|america|hoa ky',
  Argentinian: 'argentina|argentine', Armenian: 'armenia', Australian: 'australia|aussie|uc', Austrian: 'austria', Azerbaijani: 'azerbaijan', Bangladeshi: 'bangladesh',
  Belarusian: 'belarus', Belgian: 'belgium', Bolivian: 'bolivia', Bosnian: 'bosnia|bosnia and herzegovina', Brazilian: 'brazil|brasil',
  British: 'uk|u k|gb|united kingdom|great britain|britain|england|english|scotland|scottish|wales|welsh|northern irish', Bulgarian: 'bulgaria', Cambodian: 'cambodia|khmer|campuchia',
  Canadian: 'canada', Chilean: 'chile', Chinese: 'china|prc|trung quoc', Colombian: 'colombia|columbia', Croatian: 'croatia', Cuban: 'cuba', Cypriot: 'cyprus', Czech: 'czechia|czech republic', Danish: 'denmark|dane|dan mach',
  Dutch: 'netherlands|the netherlands|holland|nederland|ha lan', Ecuadorian: 'ecuador', Egyptian: 'egypt', Estonian: 'estonia', Ethiopian: 'ethiopia', Filipino: 'philippines|the philippines|filipina|pilipino',
  Finnish: 'finland|finn', French: 'france|francaise|francais|phap', Georgian: 'georgia', German: 'germany|deutsch|deutschland|duc', Ghanaian: 'ghana', Greek: 'greece', Hungarian: 'hungary', Icelandic: 'iceland',
  Indian: 'india|an do', Indonesian: 'indonesia', Iranian: 'iran', Iraqi: 'iraq', Irish: 'ireland|republic of ireland', Israeli: 'israel|isreal', Italian: 'italy|italia|italiana|italiano', Jamaican: 'jamaica',
  Japanese: 'japan|nhat ban|nhat', Jordanian: 'jordan', Kazakh: 'kazakhstan|kazakhstani', Kenyan: 'kenya', Kyrgyz: 'kyrgyzstan', Lao: 'laos|laotian', Latvian: 'latvia', Lebanese: 'lebanon', Lithuanian: 'lithuania',
  Luxembourgish: 'luxembourg', Malaysian: 'malaysia', Maltese: 'malta', Mexican: 'mexico', Moldovan: 'moldova', Mongolian: 'mongolia', Moroccan: 'morocco', Burmese: 'myanmar|burma', Nepali: 'nepal|nepalese',
  'New Zealander': 'new zealand|nz|kiwi', Nigerian: 'nigeria', Norwegian: 'norway', Pakistani: 'pakistan', Palestinian: 'palestine', Peruvian: 'peru', Polish: 'poland|ba lan', Portuguese: 'portugal', Romanian: 'romania',
  Russian: 'russia|russian federation|nga', Saudi: 'saudi arabia', Serbian: 'serbia', Singaporean: 'singapore', Slovak: 'slovakia|slovakian', Slovenian: 'slovenia|slovene', 'South African': 'south africa|rsa',
  Korean: 'south korean|south korea|korea|republic of korea|korea republic of|rok|han quoc', Spanish: 'spain|espanol|espanola|espana|tay ban nha', 'Sri Lankan': 'sri lanka', Swedish: 'sweden|swede', Swiss: 'switzerland|thuy si', Syrian: 'syria',
  Taiwanese: 'taiwan|dai loan', Thai: 'thailand|thai lan', Tunisian: 'tunisia', Turkish: 'turkey|turkiye|turk', Ukrainian: 'ukraine', Emirati: 'uae|united arab emirates', Uruguayan: 'uruguay', Uzbek: 'uzbekistan', Venezuelan: 'venezuela',
  Vietnamese: 'vietnam|viet nam|vietnamnese|vn|viet', Zimbabwean: 'zimbabwe', Hongkonger: 'hong kong|hongkong|hong konger',
}
const KNOWN = new Map(Object.entries(NATIONS).flatMap(([name, words]) => [name.toLowerCase(), ...words.split('|').filter(Boolean)].map((w) => [w, name])))

/** How many letters apart two words are, two swapped neighbours counting as one; stops counting at 3. */
function lettersApart(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 0; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  }
  return d[a.length][b.length]
}

function nationFor(raw) {
  // "Mỹ" is America, but "my" alone is not read as a country.
  if (/^mỹ$/i.test(raw.trim().normalize('NFC'))) return 'American'
  if (/^anh( quốc)?$/i.test(raw.trim().normalize('NFC'))) return 'British'
  const word = foldName(raw).replace(/[^a-z]+/g, ' ').trim()
  if (!word) return ''
  if (KNOWN.has(word)) return KNOWN.get(word)
  // A slip of a letter ("Isreli", "Getmany"): only a longer word, and only when it can mean one nationality.
  if (word.length < 5) return ''
  for (const most of word.length >= 8 ? [1, 2] : [1]) {
    const near = new Set([...KNOWN].filter(([k]) => k.length >= 5 && k[0] === word[0] && lettersApart(word, k) <= most).map(([, name]) => name))
    if (near.size === 1) return [...near][0]
    if (near.size > 1) return ''
  }
  return ''
}

/** "israel" -> "Israeli"; "USA / france" -> "American / French"; "Martian" stays "Martian". */
export function tidyNationality(raw) {
  const text = String(raw ?? '').replace(/\s+/g, ' ').trim()
  if (!text) return ''
  const whole = nationFor(text)
  if (whole) return whole
  // "and" can be inside one country's name (Trinidad and Tobago): it separates only two nationalities that are both known.
  const both = text.split(/\s+(?:and|và)\s+/i).map(nationFor)
  if (both.length > 1 && both.every(Boolean)) return [...new Set(both)].join(' / ')
  const parts = text.split(/\s*[/,;&+|]\s*/).filter(Boolean)
  if (parts.length > 1) return [...new Set(parts.map(tidyNationality))].join(' / ')
  // "Swiss-Italian", "British Vietnamese": only when every part is known.
  const pair = text.split(/[\s-]+/).map(nationFor)
  if (pair.length > 1 && pair.every(Boolean)) return [...new Set(pair)].join(' / ')
  return tidyName(text).replace(/ (And|Of|The)\b/g, (m) => m.toLowerCase())
}
