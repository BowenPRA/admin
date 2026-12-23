// The email that goes with an invoice. Families read this text: what is not meant to change is
// written out in full here. Made-up students only.
import { describe, it, expect } from 'vitest'
import { DEFAULT_FEES as FEES } from '../src/lib/fees.js'
import { fmtDate } from '../src/lib/money.js'
import { emailTemplate } from '../src/lib/invoiceEmail.js'

const inv = (lang, { cashOnly = false, bank = !cashOnly } = {}) => ({
  lang, period_label: lang === 'vi' ? 'Quý 3' : 'Quarter 3', due_date: '2026-12-17', school_year: '2026-2027', student_names: 'Test Ann, Test Ben',
  inputs: { cashOnly }, doc: { sections: [{ rows: [{ cells: { total: 53_200_000 } }], billedKeys: ['total'] }], deductions: [], flags: { bank, qr: bank } },
})
const REFUND_EN = 'Refunds: Any applicable refund can only be made by bank transfer. We cannot refund money paid through Wise.'
const REFUND_VI = 'Lưu ý về hoàn tiền: Việc hoàn tiền (nếu có) chỉ được thực hiện qua chuyển khoản ngân hàng. Trung tâm không thể hoàn lại các khoản thanh toán qua Wise.'
const BANK_EN = `
Bank transfer details:
  Account holder: ${FEES.bank.holder}
  Account number: ${FEES.bank.number}
  Bank: ${FEES.bank.branch} (SWIFT: ${FEES.bank.swift})

After transferring, please send us a screenshot of the successful payment so we can verify it.
`
const BANK_VI = `
Thông tin chuyển khoản:
  Tên chủ tài khoản: ${FEES.bank.holder}
  Số tài khoản: ${FEES.bank.number}
  Ngân hàng: ${FEES.bank.branch} (SWIFT: ${FEES.bank.swift})

Phụ huynh chuyển tiền xong vui lòng chụp ảnh màn hình giao dịch thành công gửi lại cho trung tâm để đối chiếu.
`
const english = (bank) => `Dear Parents,

Please find attached the fee announcement for Quarter 3, academic year 2026-2027, for Test Ann, Test Ben.

Total payment: 53,200,000 VND
Due date: ${fmtDate('2026-12-17', 'en')}
${bank}
${REFUND_EN}

Kind regards,
Palm River Academy English Center`
const vietnamese = (bank) => `Kính gửi Quý phụ huynh,

Palm River Academy xin gửi thông báo học phí Quý 3, năm học 2026-2027 cho Test Ann, Test Ben (đính kèm file PDF).

Tổng thanh toán: 53,200,000 VNĐ
Hạn thanh toán: ${fmtDate('2026-12-17', 'vi')}
${bank}
${REFUND_VI}

Trân trọng,
Trung tâm Anh ngữ Palm River Academy`
const text = (...args) => emailTemplate(inv(...args), FEES).text

describe('the invoice email, word for word', () => {
  it('paid by transfer: the account and the screenshot, as before', () => {
    expect(text('en')).toBe(english(BANK_EN))
    expect(text('vi')).toBe(vietnamese(BANK_VI))
  })
  it('cash only: neither, and nothing else is different', () => {
    expect(text('en', { cashOnly: true })).toBe(english(''))
    expect(text('vi', { cashOnly: true })).toBe(vietnamese(''))
    expect(emailTemplate(inv('en', { cashOnly: true }), FEES).subject).toBe(emailTemplate(inv('en'), FEES).subject)
  })
  it('the lines stay when the bank details were switched back on, or when only the switch is off', () => {
    expect(text('en', { cashOnly: true, bank: true })).toBe(english(BANK_EN))
    expect(text('vi', { bank: false })).toBe(vietnamese(BANK_VI))
  })
})
