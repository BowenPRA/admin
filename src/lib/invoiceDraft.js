// Invoice → PDF → Gmail draft in admin@'s Drafts folder, ready to review and send.

import { db } from './db'
import { blobToBase64 } from './pdf'
import { invoicePdfBlob } from './invoicePdf'
import { createDraft } from './gmail'
import { invoiceFilename, emailTemplate } from './invoiceEmail'
import { emailsOf } from './families'
import { contactsOf } from './studentRecords'

/** Parent emails for an invoice: the family's contacts, then the children's records. */
export function invoiceRecipients(inv, families = [], students = []) {
  const fam = families.find((f) => f.id === inv.family_id)
  const kids = students.filter((s) => (inv.student_ids || []).includes(s.id))
  const fromFam = fam ? contactsOf(fam, kids).map((c) => (c.email || '').trim().toLowerCase()).filter((e) => e.includes('@')) : []
  // Someone on the invoice with no student record (the builder's "Someone not in The Current"): the email typed for them.
  const guests = (inv.inputs?.students || []).filter((e) => e.student?.guest).map((e) => (e.student.guest_email || '').trim().toLowerCase()).filter((e) => e.includes('@'))
  return [...new Set([...fromFam, ...kids.flatMap(emailsOf), ...guests])].join(', ')
}

/**
 * Makes the invoice PDF and saves a Gmail draft with it attached.
 * Subject and text default to the invoice's email template, with what has been paid by now: the list a
 * draft is made from may have been read before a payment was recorded.
 */
export async function draftInvoice({ inv, fees, to, cc = '', subject, text }) {
  if (!to) throw new Error(`${inv.number}: no parent email on file. Add one to the family, then try again.`)
  const now = subject && text ? null : await db.invoices.get(inv.id)
  const tpl = emailTemplate(now ? { ...inv, paid: now.paid } : inv, fees)
  const blob = await invoicePdfBlob(inv, fees)
  const draft = await createDraft({
    to, cc, subject: subject || tpl.subject, text: text || tpl.text,
    attachment: { filename: invoiceFilename(inv), base64: await blobToBase64(blob) },
  })
  return { ...draft, to, cc, subject: subject || tpl.subject }
}

/** Notes the draft on the invoice's send log (the invoice stays unsent until the email goes out). */
export async function logDraft(inv, { to, cc, subject, id, messageId }) {
  const entry = { at: new Date().toISOString(), to, cc, subject, draft: true, draft_id: id, message_id: messageId }
  // Added to the log as it is now: a draft made from another page since this one loaded stays in it.
  const now = await db.invoices.get(inv.id)
  return db.invoices.patch(inv.id, { send_log: [...((now || inv).send_log || []), entry] })
}

export const lastDraft = (inv) => [...(inv?.send_log || [])].reverse().find((e) => e.draft) || null
