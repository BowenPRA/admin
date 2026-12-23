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
 */
export function emailTemplate(inv, fees) {
  const vi = inv.lang === 'vi'
  const total = docTotals(inv.doc).total
  const period = inv.period_label
  const due = fmtDate(inv.due_date, inv.lang)
  const b = fees.bank
  const cash = !!inv.inputs?.cashOnly && !inv.doc.flags?.bank
  const subject = vi
    ? `Thông báo học phí ${period}, năm học ${inv.school_year} - ${inv.student_names}`
    : `Fee announcement for ${period}, academic year ${inv.school_year} - ${inv.student_names}`
  const text = vi
    ? `Kính gửi Quý phụ huynh,

Palm River Academy xin gửi thông báo học phí ${period}, năm học ${inv.school_year} cho ${inv.student_names} (đính kèm file PDF).

Tổng thanh toán: ${fmt(total)} VNĐ
Hạn thanh toán: ${due}
${cash ? '' : `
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

Total payment: ${fmt(total)} VND
Due date: ${due}
${cash ? '' : `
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
