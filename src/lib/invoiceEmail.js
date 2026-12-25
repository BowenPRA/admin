import { periodName } from './invoiceStatus'
import { fmt, fmtDate } from './money'
import { docTotals } from './pricing'
import { REFUND_NOTE } from './invoicePdfLayout'

export function invoiceFilename(inv) {
  const who = String(inv.student_names || '').replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, '-')
  return `${inv.number}-${who}.pdf`
}

/**
 * Default subject + body for emailing an invoice, in the invoice's language.
 * Follows what the office actually sent for Quarters 1 and 2 of 2026-2027:
 * no "Palm River Academy –" at the start of the subject, the names after a
 * dash, no invoice number line (it is on the PDF and in the file name) and
 * no "any questions" line. Signed Palm River Academy English Center, like
 * every email from admin@ (the PDF header has the company's name instead,
 * from the settings; the emails did not change with it on 11 November 2026).
 * A cash-only invoice (the builder's "Cash only", with the bank details still off) says nothing
 * about a bank transfer: no account and no screenshot (Bowen, 23 December 2026).
 * Once money has been received (`inv.paid`), the one total becomes the total, what was received and
 * the balance; when nothing is left to pay it says so, and the due date and the bank lines go
 * (23 December 2026). With nothing received the text is as it always was.
 */
export function emailTemplate(inv, fees) {
  const vi = inv.lang === 'vi'
  const total = docTotals(inv.doc).total
  const paid = Math.max(0, Number(inv.paid) || 0)
  const settled = paid > 0 && paid >= total
  const period = periodName(inv.period_label, inv.inputs, inv.lang)
  const due = fmtDate(inv.due_date, inv.lang)
  const b = fees.bank
  const cash = !!inv.inputs?.cashOnly && !inv.doc.flags?.bank
  const noTransfer = cash || settled
  const amounts = !paid
    ? (vi ? `Tổng thanh toán: ${fmt(total)} VNĐ` : `Total payment: ${fmt(total)} VND`)
    : [
      vi ? `Tổng cộng: ${fmt(total)} VNĐ` : `Total: ${fmt(total)} VND`,
      vi ? `Đã thanh toán: ${fmt(paid)} VNĐ` : `Received: ${fmt(paid)} VND`,
      ...(settled ? [] : [vi ? `Còn lại cần thanh toán: ${fmt(total - paid)} VNĐ` : `Balance to pay: ${fmt(total - paid)} VND`]),
    ].join('\n')
  const when = settled
    ? (vi ? 'Khoản phí này đã được thanh toán đủ, phụ huynh không cần thanh toán thêm.' : 'This has been paid in full. There is nothing more to pay.')
    : (vi ? `Hạn thanh toán: ${due}` : `Due date: ${due}`)
  const subject = vi
    ? `Thông báo học phí ${period}, năm học ${inv.school_year} - ${inv.student_names}`
    : `Fee announcement for ${period}, academic year ${inv.school_year} - ${inv.student_names}`
  const text = vi
    ? `Kính gửi Quý phụ huynh,

Palm River Academy xin gửi thông báo học phí ${period}, năm học ${inv.school_year} cho ${inv.student_names} (đính kèm file PDF).

${amounts}
${when}
${noTransfer ? '' : `
Thông tin chuyển khoản:
  Tên chủ tài khoản: ${b.holder}
  Số tài khoản: ${b.number}
  Ngân hàng: ${b.branch} (SWIFT: ${b.swift})

Phụ huynh chuyển tiền xong vui lòng chụp ảnh màn hình giao dịch thành công gửi lại cho trung tâm để đối chiếu.
`}
${REFUND_NOTE.vi}

Trân trọng,
Trung tâm Anh ngữ Palm River Academy`
    : `Dear Parents,

Please find attached the fee announcement for ${period}, academic year ${inv.school_year}, for ${inv.student_names}.

${amounts}
${when}
${noTransfer ? '' : `
Bank transfer details:
  Account holder: ${b.holder}
  Account number: ${b.number}
  Bank: ${b.branch} (SWIFT: ${b.swift})

After transferring, please send us a screenshot of the successful payment so we can verify it.
`}
${REFUND_NOTE.en}

Kind regards,
Palm River Academy English Center`
  return { subject, text }
}
