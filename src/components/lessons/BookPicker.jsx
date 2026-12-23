import { useEffect, useMemo, useState } from 'react'
import { BookOpen, Check, ChevronLeft, ChevronRight, Plus, X } from 'lucide-react'
import {
  KINDS, pageRange, pagesLabel, compactPages, pagesOf, partnerBook, pickerBooks, sectionOf, unitOf, unitOfSection, useL,
} from '../../lib/lessons'
import { pageUrl, pdfPage, preparePages } from '../../lib/lessonBooks'
import { Field, Modal } from '../ui'

const kindName = (book, lang) => (KINDS[book?.kind] || KINDS.other)[lang === 'vi' ? 1 : 0]
const WHOLE_UNIT = '__unit'

/**
 * Gets signed links for the pictures of these pages (one batch per book) and re-renders when
 * they arrive. `wanted` = [{ book, pages: [55, 56] }].
 */
function usePagePictures(wanted) {
  const [, setVer] = useState(0)
  const key = wanted.map((w) => `${w.book?.id}:${w.pages.join(',')}`).join('|')
  useEffect(() => {
    let alive = true
    for (const w of wanted) if (w.book) preparePages(w.book, w.pages).then((changed) => alive && changed && setVer((v) => v + 1))
    return () => { alive = false }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
}

/** One page: its picture, or a plain numbered tile while there is none. */
function PagePicture({ book, page, className = '' }) {
  const url = pageUrl(book, page)
  const [broken, setBroken] = useState('')
  if (url && broken !== url) return <img src={url} alt="" loading="lazy" onError={() => setBroken(url)} className={`h-full w-full object-contain ${className}`} />
  return <span className={`flex h-full w-full items-center justify-center text-3xl font-black text-slate-300 ${className}`}>{page}</span>
}

function PageTile({ book, page, ticked, onToggle, onOpen, small = false }) {
  const { L, lang } = useL()
  return (
    <div className="min-w-0">
      <div className={`relative overflow-hidden rounded-lg border bg-slate-50 transition ${ticked ? 'border-pra-blue ring-2 ring-pra-blue/70' : 'border-slate-200 opacity-50 grayscale'}`}>
        <button type="button" onClick={onOpen} className="block aspect-[3/4] w-full" title={L('See it large', 'Xem lớn')} aria-label={L(`Page ${page}, see it large`, `Trang ${page}, xem lớn`)}>
          <PagePicture book={book} page={page} />
        </button>
        {onToggle && (
          <button type="button" onClick={onToggle} aria-pressed={ticked} aria-label={ticked ? L(`Untick page ${page}`, `Bỏ chọn trang ${page}`) : L(`Tick page ${page}`, `Chọn trang ${page}`)}
            className={`absolute left-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full border-2 shadow-sm ${ticked ? 'border-pra-blue bg-pra-blue text-white' : 'border-slate-400 bg-white text-transparent'}`}>
            <Check size={15} strokeWidth={3} />
          </button>
        )}
      </div>
      <div className={`mt-1 text-center font-semibold tabular-nums ${small ? 'text-[11px]' : 'text-[13px]'} ${ticked ? 'text-slate-800' : 'text-slate-400'}`}>{pagesLabel(String(page), lang)}</div>
    </div>
  )
}

/** "One more page": a dashed tile at either end of a section's pages. */
function MoreTile({ page, onClick }) {
  const { L, lang } = useL()
  return (
    <div className="min-w-0">
      <button type="button" onClick={onClick}
        className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-slate-300 bg-white px-1 text-center text-[13px] font-semibold text-pra-blue hover:border-pra-blue hover:bg-sky-50">
        <Plus size={18} />{L('One more page', 'Thêm một trang')}
      </button>
      <div className="mt-1 text-center text-[13px] tabular-nums text-slate-400">{pagesLabel(String(page), lang)}</div>
    </div>
  )
}

/** A page large, with the pages either side and its tick. */
function PageViewer({ book, pages, page, ticked, onMove, onToggle, onClose }) {
  const { L, lang } = useL()
  const i = pages.indexOf(page)
  return (
    <Modal open wide onClose={onClose} title={`${book.title} · ${pagesLabel(String(page), lang)}`}
      footer={<>
        <button type="button" className="btn-secondary mr-auto" disabled={i <= 0} onClick={() => onMove(pages[i - 1])}><ChevronLeft size={15} /> {L('Page before', 'Trang trước')}</button>
        <button type="button" className="btn-secondary" disabled={i >= pages.length - 1} onClick={() => onMove(pages[i + 1])}>{L('Page after', 'Trang sau')} <ChevronRight size={15} /></button>
        {onToggle && <button type="button" className={ticked ? 'btn-secondary' : 'btn-primary'} onClick={onToggle}>{ticked ? L('Untick this page', 'Bỏ chọn trang này') : <><Check size={15} /> {L('Tick this page', 'Chọn trang này')}</>}</button>}
        <button type="button" className="btn-primary" onClick={onClose}>{L('Close', 'Đóng')}</button>
      </>}>
      <div className="mx-auto flex max-h-[70vh] w-full max-w-[720px] items-center justify-center overflow-hidden rounded-lg bg-slate-50 ring-1 ring-slate-200" style={{ aspectRatio: '3 / 4' }}>
        <PagePicture book={book} page={page} className="!text-7xl" />
      </div>
    </Modal>
  )
}

/** The heading of one book's pages: the book, the unit and section, how many pages are ticked. */
function PickHeading({ book, pick, onRemove }) {
  const { L, lang } = useL()
  const unit = unitOf(book, pick.unit)
  const sec = sectionOf(book, pick.unit, pick.section)
  const where = pick.section ? `${pick.section}${sec?.title ? ` ${sec.title}` : ''}` : [L(`Unit ${pick.unit}`, `Chương ${pick.unit}`), unit?.title].filter(Boolean).join(': ')
  return (
    <div className="flex items-start gap-2.5">
      <span className={`mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-lg ${book?.kind === 'learners_book' ? 'bg-cyan-100 text-cyan-800' : 'bg-sky-100 text-sky-700'}`}><BookOpen size={16} /></span>
      <div className="min-w-0 flex-1">
        <div className="text-[15px] font-semibold leading-snug text-slate-900">{where}</div>
        <div className="text-[13px] text-slate-500">{book?.title || pick.book_id}{pick.shown ? ` · ${pick.pages.length ? pagesLabel(compactPages(pick.pages), lang) : L('no pages ticked', 'chưa chọn trang nào')}` : ''}</div>
      </div>
      {onRemove && <button type="button" className="btn-ghost -mr-1 px-2 text-slate-500 hover:text-red-600" onClick={onRemove} aria-label={L('Take these pages off', 'Bỏ các trang này')} title={L('Take these pages off', 'Bỏ các trang này')}><X size={16} /></button>}
    </div>
  )
}

/**
 * The book pages a request is based on, to read: each book's ticked pages as small pictures.
 * `picks` = [{ book_id, unit, section, pages }] (bookPagesOf).
 */
export function PageStrip({ picks, sources }) {
  const { L } = useL()
  const [view, setView] = useState(null) // { i, page }
  const rows = picks.map((p) => ({ ...p, book: sources.find((b) => b.id === p.book_id) }))
  usePagePictures(rows.filter((p) => p.book).map((p) => ({ book: p.book, pages: p.pages })))
  const cur = view && rows[view.i]
  return (
    <div className="space-y-3">
      {rows.map((p, i) => (
        <div key={`${p.book_id}-${p.unit}-${p.section}-${i}`} className="space-y-2">
          <PickHeading book={p.book || { title: p.book_id }} pick={{ ...p, shown: p.pages.length ? [p.pages[0], p.pages[p.pages.length - 1]] : null }} />
          {p.book && p.pages.length > 0 && (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {p.pages.map((n) => <PageTile key={n} book={p.book} page={n} ticked small onOpen={() => setView({ i, page: n })} />)}
            </div>
          )}
          {!p.pages.length && <p className="text-[13px] text-slate-500">{L('No page numbers given.', 'Không ghi số trang.')}</p>}
        </div>
      ))}
      {cur && <PageViewer book={cur.book} pages={cur.pages} page={view.page} onMove={(page) => setView({ ...view, page })} onClose={() => setView(null)} />}
    </div>
  )
}

/** A new pick for a book's unit or section, with all its pages ticked. */
function newPick(book, unit, section) {
  const p = pagesOf(book, unit, section)
  const pages = p ? pageRange(p[0], p[1]) : []
  return { book_id: book.id, unit: String(unit), section: String(section || ''), pages, shown: pages.length ? [pages[0], pages[pages.length - 1]] : null }
}

/**
 * Book, then unit, then section; then the section's pages as pictures, all ticked. A lesson
 * takes one section (a new pick replaces it, unless "Add another section" was pressed); a game
 * adds each section, or a whole unit. `picks` are [{ book_id, unit, section, pages, shown }],
 * `shown` the first and last page on screen. `startBook`: the book to open on when nothing is picked.
 */
export default function BookPicker({ classKey, sources, kind, picks, onChange, starred = [], startBook = '' }) {
  const { L, lang } = useL()
  const books = useMemo(() => pickerBooks(classKey, sources), [classKey, sources])
  const [bookId, setBookId] = useState(() => picks[0]?.book_id || books.find((b) => b.id === startBook)?.id || books.find((b) => b.tier === 0)?.id || '')
  const [unitN, setUnitN] = useState(() => picks[0]?.unit || '')
  const [adding, setAdding] = useState(false)
  const [view, setView] = useState(null) // { i, page }
  const byId = (id) => sources.find((b) => b.id === id)
  const book = books.find((b) => b.id === bookId) || null
  const unit = unitOf(book, unitN)
  const game = kind === 'game'
  const replace = !game && !adding && picks.length > 0

  // A different class, or a book no longer offered: start the picker again.
  const [forClass, setForClass] = useState(classKey)
  if (forClass !== classKey) {
    setForClass(classKey)
    if (!books.some((b) => b.id === bookId)) { setBookId(books.find((b) => b.tier === 0)?.id || ''); setUnitN('') }
  }

  usePagePictures(picks.filter((p) => p.shown).map((p) => ({ book: byId(p.book_id), pages: pageRange(p.shown[0], p.shown[1]) })))

  const same = (a, b) => a.book_id === b.book_id && String(a.unit) === String(b.unit) && String(a.section) === String(b.section)
  const take = (pick) => {
    setAdding(false)
    if (replace) return onChange([pick])
    if (picks.some((p) => same(p, pick))) return
    onChange([...picks, pick])
  }
  const pickUnit = (n) => {
    setUnitN(n)
    const u = unitOf(book, n)
    // A unit with no sections is picked as it is.
    if (u && !(u.sections || []).length) take(newPick(book, n, ''))
  }
  const pickSection = (id) => { if (id) take(newPick(book, unitN, id === WHOLE_UNIT ? '' : id)) }
  const sectionValue = () => {
    const main = picks[0]
    if (game || adding || !main || main.book_id !== bookId || String(main.unit) !== String(unitN)) return ''
    return main.section || ''
  }
  const update = (i, fn) => onChange(picks.map((p, n) => (n === i ? fn(p) : p)))
  const toggle = (i, page) => update(i, (p) => ({ ...p, pages: p.pages.includes(page) ? p.pages.filter((x) => x !== page) : [...p.pages, page].sort((a, b) => a - b) }))
  const extend = (i, page) => update(i, (p) => ({ ...p, shown: [Math.min(p.shown[0], page), Math.max(p.shown[1], page)], pages: [...new Set([...p.pages, page])].sort((a, b) => a - b) }))
  const remove = (i) => onChange(picks.filter((_, n) => n !== i))
  const addPartner = (i, other) => {
    const p = picks[i]
    const u = p.section ? unitOfSection(other, p.section) : p.unit
    const pick = newPick(other, u, p.section)
    onChange([...picks.slice(0, i + 1), pick, ...picks.slice(i + 1)])
  }

  if (!books.length) {
    return <p className="rounded-lg bg-slate-50 px-3 py-2.5 text-sm text-slate-600 ring-1 ring-slate-100">{classKey ? L('There are no Workbooks or Learner\'s Books for this class yet. Use "No book for it?" below.', 'Lớp này chưa có Workbook hay Learner\'s Book. Thầy cô dùng mục "Không có sách?" bên dưới.') : L('Pick the class first.', 'Hãy chọn lớp trước.')}</p>
  }

  const groups = [
    [0, L('This class', 'Lớp này')],
    [1, L('Other books for this year', 'Sách khác cùng khối lớp')],
    [2, L('Nearby years', 'Các khối lớp gần')],
  ]
  const cur = view && picks[view.i]
  const curBook = cur && byId(cur.book_id)
  const unitPages = pagesOf(book, unitN, '')

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.2fr)]">
        <Field label={L('Book', 'Sách')}>
          <select className="input" value={bookId} onChange={(e) => { setBookId(e.target.value); setUnitN('') }}>
            <option value="">{L('Pick a book…', 'Chọn sách…')}</option>
            {groups.map(([tier, label]) => {
              const list = books.filter((b) => b.tier === tier)
              return list.length ? <optgroup key={tier} label={label}>{list.map((b) => <option key={b.id} value={b.id}>{starred.includes(b.id) ? '★ ' : ''}{b.title}</option>)}</optgroup> : null
            })}
          </select>
        </Field>
        <Field label={L('Unit', 'Chương')}>
          <select className="input" value={unitN} disabled={!book} onChange={(e) => pickUnit(e.target.value)}>
            <option value="">{L('Pick a unit…', 'Chọn chương…')}</option>
            {(book?.units || []).map((u) => <option key={u.n} value={String(u.n)}>{`${u.n}. ${u.title}`}</option>)}
          </select>
        </Field>
        <Field label={L('Section', 'Bài')}>
          <select className="input" value={sectionValue()} disabled={!unit || !(unit.sections || []).length} onChange={(e) => pickSection(e.target.value)}>
            <option value="">{unit && !(unit.sections || []).length ? L('No sections in this unit', 'Chương này không chia bài') : L('Pick a section…', 'Chọn bài…')}</option>
            {game && unit && (unit.sections || []).length > 0 && <option value={WHOLE_UNIT}>{[L('The whole unit', 'Cả chương'), unitPages && pagesLabel(`${unitPages[0]}-${unitPages[1]}`, lang)].filter(Boolean).join(' · ')}</option>}
            {(unit?.sections || []).map((q) => {
              const on = picks.some((p) => same(p, { book_id: bookId, unit: unitN, section: String(q.id) }))
              return <option key={q.id} value={String(q.id)}>{`${on && (game || adding) ? '✓ ' : ''}${q.id} ${q.title}`}</option>
            })}
          </select>
        </Field>
      </div>
      {game && picks.length > 0 && <p className="text-[13px] text-slate-500">{L('A game can use several sections: pick another section to add it, or "The whole unit".', 'Trò chơi có thể dùng nhiều bài: chọn thêm bài khác, hoặc "Cả chương".')}</p>}
      {adding && <p className="text-[13px] font-semibold text-pra-blue">{L('Pick the section to add.', 'Chọn bài cần thêm.')}</p>}

      {picks.map((p, i) => {
        const b = byId(p.book_id)
        if (!b) return null
        const shown = p.shown ? pageRange(p.shown[0], p.shown[1]) : []
        const before = p.shown && p.shown[0] > 1 ? p.shown[0] - 1 : 0
        const after = p.shown && (!b.pages || pdfPage(b, p.shown[1] + 1) <= b.pages) ? p.shown[1] + 1 : 0
        const partner = partnerBook(b, p.unit, p.section, sources)
        const hasPartner = partner && picks.some((x) => x.book_id === partner.id && (p.section ? String(x.section) === String(p.section) : String(x.unit) === String(p.unit)))
        return (
          <section key={`${p.book_id}-${p.unit}-${p.section}`} className="space-y-3 rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
            <PickHeading book={b} pick={p} onRemove={() => remove(i)} />
            {shown.length > 0 ? (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6">
                {before > 0 && <MoreTile page={before} onClick={() => extend(i, before)} />}
                {shown.map((n) => <PageTile key={n} book={b} page={n} ticked={p.pages.includes(n)} onToggle={() => toggle(i, n)} onOpen={() => setView({ i, page: n })} />)}
                {after > 0 && <MoreTile page={after} onClick={() => extend(i, after)} />}
              </div>
            ) : (
              <p className="text-[13px] text-slate-500">{L('This unit has no page numbers in the list yet. Say which pages in "What do you want?" below.', 'Chương này chưa có số trang trong danh sách. Thầy cô ghi số trang ở ô "Thầy cô muốn gì?" bên dưới.')}</p>
            )}
            {p.shown && !p.pages.length && <p className="text-sm font-semibold text-amber-700">{L('No pages ticked. Tick at least one, or take this book off.', 'Chưa chọn trang nào. Thầy cô chọn ít nhất một trang, hoặc bỏ sách này.')}</p>}
            {partner && !hasPartner && (
              <button type="button" className="btn-secondary w-full justify-center sm:w-auto" onClick={() => addPartner(i, partner)}>
                <Plus size={15} /> {p.section
                  ? L(`Add the ${kindName(partner, 'en')} pages for ${p.section}`, `Thêm các trang ${kindName(partner, 'vi')} của bài ${p.section}`)
                  : L(`Add the ${kindName(partner, 'en')} pages for Unit ${p.unit}`, `Thêm các trang ${kindName(partner, 'vi')} của chương ${p.unit}`)}
              </button>
            )}
          </section>
        )
      })}

      {!game && picks.length > 0 && !adding && (
        <button type="button" className="text-sm font-semibold text-pra-blue hover:underline" onClick={() => setAdding(true)}><Plus size={14} className="mr-1 inline" />{L('Add another section', 'Thêm bài khác')}</button>
      )}

      {cur && curBook && (
        <PageViewer book={curBook} pages={pageRange(cur.shown[0], cur.shown[1])} page={view.page} ticked={cur.pages.includes(view.page)}
          onMove={(page) => setView({ ...view, page })} onToggle={() => toggle(view.i, view.page)} onClose={() => setView(null)} />
      )}
    </div>
  )
}
