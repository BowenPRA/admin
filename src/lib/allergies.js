// What the allergy box says, when it says something. Families often answer the question on the
// website form with "n/a" or "Không", and those children were shown with a red allergy mark.
// Only an answer that is nothing but one of these words counts as none: "No nuts", "None known,
// but mild asthma" and anything else this list does not know stay on screen as written.
const NONE = new Set(['na', 'none', 'no', 'nil', 'nope', 'nothing', 'no allergies', 'no allergy', 'none known', 'no known allergies', 'not applicable',
  'không', 'không có', 'không dị ứng', 'không có dị ứng', 'khong', 'khong co'])

/** The allergies as written, or '' when the family only said there are none. */
export function allergyText(value) {
  const text = String(value || '').trim()
  const plain = text.normalize('NFC').toLowerCase().replace(/[/\\.]/g, '').replace(/^[\s\-–—]+|[\s\-–—!]+$/g, '').replace(/\s+/g, ' ')
  return !plain || NONE.has(plain) ? '' : text
}
