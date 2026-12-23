/**
 * Asked when a photo is unchecked, delisted or removed while a post waiting on Facebook carries it.
 * Facebook has its own copy by then and would publish it all the same.
 */
export function askTakeOff(lang, photo, waiting) {
  const vi = lang === 'vi'
  const day = (iso) => new Date(iso).toLocaleString(vi ? 'vi-VN' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  const list = waiting.map((p) => `\u2022 ${p.title || (vi ? 'Bài Facebook' : 'Facebook post')}, ${day(p.facebook.scheduled_for)}`).join('\n')
  const name = photo.title || photo.code
  return window.confirm(vi
    ? `Ảnh "${name}" có trong bài đã hẹn giờ đăng trên Facebook và chưa đăng:\n${list}\n\nNếu không gỡ, bài vẫn sẽ lên trang cùng với ảnh này. Gỡ khỏi Facebook ngay bây giờ? Bài sẽ trở lại thành bản nháp ở đây.`
    : `"${name}" is in a post scheduled on Facebook that has not gone out yet:\n${list}\n\nUnless it is taken off Facebook, it still goes out with this photo in it. Take it off now? It becomes a draft again here.`)
}
