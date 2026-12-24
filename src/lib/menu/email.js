// The weekly menu email: the kitchen's week grid (meals down the side, Monday to Friday
// across), first in English, then the same grid in Vietnamese.
//
// This is the layout Bowen approved on 30 October 2026 and families have had since. It was
// built by Menus/menu_email.py on his laptop; tests/menu.test.js holds this file to what that
// script made. Do not merge the languages or turn the grid into day blocks: that was tried
// and turned down.
//
// The table's rules, from the first sendings:
//   - colours use bgcolor and background-color together (some mail programs drop one)
//   - text is always dark, so it still reads where the colours are dropped

import { DAY_NAMES, LANGS, MEALS, menuLabels, menuSubject } from './week.js'

const FONT = "'Helvetica Neue',Helvetica,Arial,sans-serif"
const BLUE = '#116DFF'
const NAVY = '#0B3D91'
const GREEN = '#2F7D14'
const INK = '#1E293B'
const SOFT = '#334155'
const LINE = '#CBD5E1'
const HEAD = '#DCEBFF'
const LABEL = '#F1F6FC'
const LUNCH = '#EEF7E8'
const LUNCH_LABEL = '#E1F0D8'
const LOGO = 'https://pra.edu.vn/assets/img/logo.png'

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const fill = (colour) => [`bgcolor="${colour}"`, `background-color:${colour};`]

/** The fixed wording around the grid, with this week's dates in it. */
function words(menu, labels) {
  const { quarter: q, week: n } = menu
  return {
    en: {
      days: DAY_NAMES.en,
      dates: labels.day_dates,
      meals: ['Morning<br>snack', 'Lunch', 'Afternoon<br>snack'],
      title: 'Weekly Menu',
      sub: `${labels.dates_en} &nbsp;·&nbsp; Quarter ${q}, Week ${n}`,
      intro: `Dear Parents,<br><br>Please find the <b>Quarter ${q} Week ${n} menu</b> (${labels.dates_short_en}) below.<br>Should you have any queries or specific dietary requests, please don’t hesitate to reach out to the PRA team.`,
      note: 'The menu may be adjusted based on ingredient availability without prior notice. On days when Western dishes are served, we also prepare rice, eggs or meat, served with salad and cucumber. If your child cannot eat the Western dish on any day, please let the Admin team know by Monday each week.',
    },
    vi: {
      days: DAY_NAMES.vi,
      dates: labels.day_dates_vi,
      meals: ['Bữa phụ<br>sáng', 'Bữa trưa', 'Bữa phụ<br>xế chiều'],
      title: 'Thực đơn tuần',
      sub: `${labels.dates_vi} &nbsp;·&nbsp; Tuần ${n}, Quý ${q}`,
      intro: `Kính gửi Quý Phụ huynh,<br><br>PRA xin gửi <b>Thực đơn Tuần ${n} – Quý ${q}</b> (ngày ${labels.dates_short_vi}) bên dưới để phụ huynh tiện theo dõi.<br>Nếu có bất kỳ thắc mắc nào hoặc cần lưu ý riêng về chế độ ăn uống, quý phụ huynh vui lòng liên hệ với đội ngũ PRA.`,
      note: 'Thực đơn có thể được điều chỉnh tùy theo tình hình nguyên liệu mà không cần thông báo trước. Với các ngày có món Âu, PRA có chuẩn bị thêm cơm, trứng hoặc thịt, ăn kèm xà lách và dưa leo. Nếu có ngày nào con không dùng được món Âu, quý phụ huynh vui lòng thông báo cho Admin trước thứ 2 hàng tuần.',
    },
  }
}

const dishes = (list) => list.map((d, i) => `<div style="padding-bottom:${i === list.length - 1 ? 0 : 8}px;">${esc(d)}</div>`).join('')

function grid(rowsOf, w) {
  const [attr, style] = fill(HEAD)
  const edge = `border-bottom:3px solid ${BLUE};`
  const head = `<td width="13%" ${attr} style="width:13%;${style}${edge}"></td>` + w.days.map((day, i) => (
    `<td align="center" width="17%" ${attr} style="width:17%;${style}${edge}padding:9px 4px;border-left:1px solid ${LINE};color:${NAVY};font-size:15px;line-height:20px;">`
    + `<b>${day}</b><div style="font-size:13px;line-height:18px;color:${SOFT};">${w.dates[i]}</div></td>`)).join('')
  const rows = MEALS.map((meal, m) => {
    const lunch = meal === 'lunch'
    const [lAttr, lStyle] = fill(lunch ? LUNCH_LABEL : LABEL)
    const [cAttr, cStyle] = lunch ? fill(LUNCH) : ['', '']
    return `<tr><td ${lAttr} style="${lStyle}padding:10px 8px;border-top:1px solid ${LINE};font-size:13px;line-height:18px;font-weight:700;color:${lunch ? GREEN : NAVY};">${w.meals[m]}</td>`
      + rowsOf[meal].map((list) => `<td valign="top" ${cAttr} style="${cStyle}padding:10px 8px;border-top:1px solid ${LINE};border-left:1px solid ${LINE};font-size:14px;line-height:20px;color:${INK};">${dishes(list)}</td>`).join('')
      + '</tr>'
  }).join('')
  return `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;border-spacing:0;border:1px solid ${LINE};border-radius:8px;overflow:hidden;"><tr>${head}</tr>${rows}</table>`
}

const half = (rowsOf, w) => `
      <tr><td style="padding:14px 8px 0;font-size:15px;line-height:22px;color:${INK};">${w.intro}</td></tr>
      <tr><td align="center" style="padding:20px 8px 12px;">
        <div style="font-size:24px;line-height:30px;font-weight:700;color:${NAVY};">${w.title}</div>
        <div style="font-size:15px;line-height:22px;font-weight:700;color:${GREEN};">${w.sub}</div>
      </td></tr>
      <tr><td>${grid(rowsOf, w)}</td></tr>
      <tr><td style="padding:12px 8px 20px;font-size:14px;line-height:20px;color:${SOFT};">${w.note}</td></tr>`

// By hand, admin@'s Gmail signature followed "Best regards". The mailer adds no signature, so
// the logo and the name are written here.
const SIGN_OFF = `
      <tr><td style="padding:4px 8px 16px;font-size:14px;line-height:20px;color:${SOFT};"><img src="${LOGO}" width="134" height="54" alt="Palm River Academy" style="display:block;width:134px;height:54px;border:0;margin:0 0 6px;"><b style="color:${NAVY};">Palm River Academy English Center</b><br><a href="https://pra.edu.vn/" style="color:${NAVY};">pra.edu.vn</a></td></tr>`

/** The whole email as HTML. `labels` and `signOff` are only passed by the test that compares it with the old script. */
export function menuHtml(menu, { subject, labels = menuLabels(menu), signOff = SIGN_OFF } = {}) {
  const w = words(menu, labels)
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;">
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="font-family:${FONT};">
  <tr><td align="center" style="padding:8px 4px;">
    <table width="760" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:760px;">
      <tr><td align="right" style="padding:0 8px;font-size:13px;line-height:18px;color:${SOFT};">Tiếng Việt bên dưới</td></tr>
      ${half(menu.en, w.en)}
      <tr><td style="padding:0 8px;"><div style="border-top:3px solid ${BLUE};font-size:0;line-height:0;">&nbsp;</div></td></tr>
      ${half(menu.vi, w.vi)}
      <tr><td style="padding:0 8px 8px;font-size:15px;line-height:22px;color:${INK};">Best regards, / Trân trọng,</td></tr>${signOff}
    </table>
  </td></tr>
</table>
</body></html>
`
}

/** The plain-text copy, for mail programs that show no tables: day by day. */
export function menuText(menu, { labels = menuLabels(menu), signOff = 'Palm River Academy English Center\npra.edu.vn\n' } = {}) {
  const w = words(menu, labels)
  const flat = (s) => s.replaceAll('<br>', '\n').replaceAll('<b>', '').replaceAll('</b>', '').replaceAll('&nbsp;', '')
  const lines = ['Tiếng Việt bên dưới', '']
  for (const lang of LANGS) {
    const t = w[lang]
    lines.push(flat(t.intro), '', t.title.toUpperCase(), flat(t.sub), '')
    t.days.forEach((day, i) => {
      lines.push(`${day} (${t.dates[i]})`)
      MEALS.forEach((meal, m) => lines.push(`  ${flat(t.meals[m]).replaceAll('\n', ' ')}: ${menu[lang][meal][i].join('; ')}`))
      lines.push('')
    })
    lines.push(t.note, '', '')
  }
  lines.push('Best regards, / Trân trọng,')
  return `${lines.join('\n')}\n${signOff}`
}

/** What goes in the outbox: { subject, html, text }. */
export function menuEmail(menu, { schoolYear }) {
  const subject = menuSubject(menu, schoolYear)
  return { subject, html: menuHtml(menu, { subject }), text: menuText(menu) }
}
