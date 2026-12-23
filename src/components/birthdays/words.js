// Dates as the birthday screens say them.
const VI_DAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']
const VI_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const at = (iso) => new Date(`${iso}T00:00:00`)
/** 'Fri 18 Dec' / 'T6 18/12' */
export const dayWords = (iso, lang) => (lang === 'vi' ? `${VI_SHORT[at(iso).getDay()]} ${Number(iso.slice(8))}/${Number(iso.slice(5, 7))}`
  : at(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' }).replace(',', '') + ` ${monthShort(iso.slice(0, 7), lang)}`)
/** 'Friday' / 'Thứ Sáu' */
export const weekdayWords = (iso, lang) => (lang === 'vi' ? VI_DAYS[at(iso).getDay()] : at(iso).toLocaleDateString('en-GB', { weekday: 'long' }))
/** 'December' / 'tháng 12'; with the year when `year` is set. */
export const monthWords = (key, lang, year = false) => (lang === 'vi' ? `tháng ${Number(key.slice(5, 7))}${year ? `/${key.slice(0, 4)}` : ''}`
  : at(`${key.slice(0, 7)}-01`).toLocaleDateString('en-GB', year ? { month: 'long', year: 'numeric' } : { month: 'long' }))
/** 'Dec' / 'Th 12' */
export const monthShort = (key, lang) => (lang === 'vi' ? `Th ${Number(key.slice(5, 7))}` : at(`${key}-01`).toLocaleDateString('en-US', { month: 'short' }))
