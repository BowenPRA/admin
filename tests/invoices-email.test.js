// The email that goes with an invoice. Families read this text: what is not meant to change is
// written out in full here. Made-up students only.
import { describe, it, expect, vi } from 'vitest'

const sent = vi.hoisted(() => [])
vi.mock('../src/lib/invoicePdf.js', () => ({ invoicePdfBlob: async () => 'pdf' }))
vi.mock('../src/lib/pdf.js', () => ({ blobToBase64: async (b) => b, downloadBlob: () => {} }))
vi.mock('../src/lib/gmail.js', () => ({ createDraft: async (d) => { sent.push(d); return { id: 'd1' } } }))

import { db } from '../src/lib/db.js'
import { draftInvoice } from '../src/lib/invoiceDraft.js'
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

describe('once money has been received', () => {
  const after = (lang, paid, o) => emailTemplate({ ...inv(lang, o), paid }, FEES).text
  const due = (lang) => (lang === 'vi' ? `Hạn thanh toán: ${fmtDate('2026-12-17', 'vi')}` : `Due date: ${fmtDate('2026-12-17', 'en')}`)
  it('gives the total, what was received and the balance; the rest is word for word the same', () => {
    expect(after('en', 20_000_000)).toBe(english(BANK_EN).replace('Total payment: 53,200,000 VND', 'Total: 53,200,000 VND\nReceived: 20,000,000 VND\nBalance to pay: 33,200,000 VND'))
    expect(after('vi', 20_000_000)).toBe(vietnamese(BANK_VI).replace('Tổng thanh toán: 53,200,000 VNĐ', 'Tổng cộng: 53,200,000 VNĐ\nĐã thanh toán: 20,000,000 VNĐ\nCòn lại cần thanh toán: 33,200,000 VNĐ'))
    expect(after('en', 20_000_000, { cashOnly: true })).not.toContain('Bank transfer details')
  })
  it('paid in full, or more: says so, and asks for nothing', () => {
    expect(after('en', 53_200_000)).toBe(english('').replace('Total payment: 53,200,000 VND', 'Total: 53,200,000 VND\nReceived: 53,200,000 VND').replace(due('en'), 'This has been paid in full. There is nothing more to pay.'))
    expect(after('vi', 53_200_000)).toBe(vietnamese('').replace('Tổng thanh toán: 53,200,000 VNĐ', 'Tổng cộng: 53,200,000 VNĐ\nĐã thanh toán: 53,200,000 VNĐ').replace(due('vi'), 'Khoản phí này đã được thanh toán đủ, phụ huynh không cần thanh toán thêm.'))
    expect(after('en', 60_000_000)).not.toMatch(/Balance|: -|Due date|Bank transfer/)
  })
  it('nothing received leaves the text as it was', () => {
    for (const none of [0, null, undefined, '']) expect(after('en', none)).toBe(english(BANK_EN))
  })
  it('a draft made from a list read earlier has the payment recorded since', async () => {
    const saved = await db.invoices.save({ ...inv('en'), number: 'PRA-2627-0001', paid: 0 })
    await db.invoices.patch(saved.id, { paid: 20_000_000 })
    await draftInvoice({ inv: saved, fees: FEES, to: 'parent@example.com' })
    expect(sent.at(-1).text).toContain('Balance to pay: 33,200,000 VND')
    // Text a person has read and changed in the window goes out as it is.
    await draftInvoice({ inv: saved, fees: FEES, to: 'parent@example.com', subject: 'S', text: 'Mine' })
    expect(sent.at(-1)).toMatchObject({ subject: 'S', text: 'Mine' })
  })
})
