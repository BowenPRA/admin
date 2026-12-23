// Invoice status: what the office picks by hand, and what recorded payments imply.

import { lastDraft } from './invoiceDraft'

export const INVOICE_STATUSES = ['draft', 'sent', 'partial', 'paid', 'void']

/**
 * The fields to write when the office sets a status by hand. "Sent" notes when
 * it went and to whom (the last Gmail draft's address, else `to`); back to
 * "draft" clears that again.
 */
export function statusFields(inv, status, to = '') {
  if (status === 'draft') return { status, sent_at: null, sent_to: null }
  if (status === 'sent' && !inv.sent_at) return { status, sent_at: new Date().toISOString(), sent_to: lastDraft(inv)?.to || to || null }
  return { status }
}

/**
 * The status once payments or the total change. Money received decides between
 * partial and paid; with nothing received, the status picked by hand stays.
 */
export function statusWithPayments(status, paid, total) {
  if (status === 'void') return status
  if (paid > 0 && paid >= total) return 'paid'
  if (paid > 0) return 'partial'
  return status
}

/** What the payments add up to. */
export const paidTotal = (payments) => (payments || []).reduce((s, p) => s + (Number(p.amount) || 0), 0)

/**
 * Everything on an invoice that is written by hand or built from choices, as one text. Two rows read
 * from the database differ here only when someone has changed the invoice in between (a status, a
 * payment or a draft noted is not such a change).
 */
export const contentKey = (inv) => JSON.stringify([inv?.doc, inv?.inputs, inv?.lang, inv?.period_label, inv?.issue_date, inv?.due_date, inv?.notes].map((v) => v ?? null))

/** Asked before a save would replace a change made elsewhere since this page read the invoice. */
export const CHANGED_ELSEWHERE = {
  en: 'This invoice was changed in another tab or by someone else after you opened it here. Save your version over theirs? Press Cancel to keep theirs, then reload the page to see it.',
  vi: 'Hoá đơn này đã được sửa ở tab khác hoặc bởi người khác sau khi bạn mở trang này. Lưu bản của bạn đè lên bản đó? Bấm Huỷ để giữ bản đó, rồi tải lại trang để xem.',
}
