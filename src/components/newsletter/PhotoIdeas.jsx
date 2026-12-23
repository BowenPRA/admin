// Claude's photo suggestions for an issue (23 December 2026; src/lib/newsletter/photoIdeas.js): the
// cover, each section and each new set as small pictures in their own shapes, with "Use these" and
// "Keep mine". Pressing a picture leaves that one out. Nothing is in the issue before that.

import { useEffect, useMemo, useState } from 'react'
import { Check, ImageOff, Images, Sparkles } from 'lucide-react'
import { fileKey, fileUrl } from '../../lib/eventPhotos'
import { photoAr } from '../../lib/newsletter/shape'
import { answered, fromAlbum, loadIdeaPhotos, openIdeas, roomIn, setPart, setPosition } from '../../lib/newsletter/photoIdeas'
import { Spinner } from '../ui'

const HEIGHT = 112 // of the small pictures, in px

export default function PhotoIdeas({ issue, parts, edit, setSetting, addPart, onJump, me, L, toast }) {
  const ideas = useMemo(() => openIdeas(issue), [issue])
  const [photos, setPhotos] = useState(null) // Map id -> { photo, event }
  const [out, setOut] = useState(() => new Set()) // "<idea>|<photo>" left out by hand
  const [busy, setBusy] = useState('')
  const key = ideas.map((x) => x.id).join()
  useEffect(() => {
    if (!key) return undefined
    let on = true
    loadIdeaPhotos(issue, ideas).then((m) => on && setPhotos(m)).catch((e) => { if (on) { setPhotos(new Map()); toast?.error(e.message || String(e)) } })
    return () => { on = false }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!ideas.length) return null

  const partOf = (x) => parts.find((p) => p.id === x.part)
  const chosen = (x) => x.photos.filter((p) => photos?.has(p.photo) && !out.has(`${x.id}|${p.photo}`))
  const fits = (x) => (x.kind === 'section' ? (partOf(x) ? chosen(x).slice(0, roomIn(partOf(x))) : []) : x.kind === 'cover' ? chosen(x).slice(0, 1) : chosen(x))
  const title = (x) => (x.kind === 'cover' ? L('Cover photo', 'Ảnh bìa')
    : x.kind === 'set' ? L(`New set of photos: ${x.heading?.en || ''}`, `Bộ ảnh mới: ${x.heading?.vi || x.heading?.en || ''}`)
      : partOf(x)?.data?.en?.heading || L('A section', 'Một mục'))
  const stamp = (kind) => ({ [kind]: true, by: me?.email || '', on: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z') })

  /** Puts these suggestions in the issue, one after the other; one that fails stays here and stops the rest. */
  const use = async (list) => {
    let saved = issue.settings.photo_ideas
    const total = list.reduce((n, x) => n + fits(x).length, 0)
    let n = 0, last = null
    let order = parts // with the sets added in this round, so a second set goes after the first
    try {
      for (const x of list) {
        setBusy(L(`Copying ${total} photo${total === 1 ? '' : 's'}: ${n} done…`, `Đang sao chép ${total} ảnh: xong ${n}…`))
        // The photos of one place together, in their order; nothing is added unless all of them came.
        const add = await Promise.all(fits(x).map((p) => {
          const { photo, event } = photos.get(p.photo)
          return fromAlbum(issue.id, photo, event, { by: me?.email || '', at: x.kind === 'section' ? p.at : '', focus: p.focus, alt: p.alt })
        }))
        n += add.length
        if (!add.length) continue
        if (x.kind === 'cover') setSetting('cover', add[0])
        else if (x.kind === 'section') { edit(x.part, add.map((p) => [['photos', `@${p.id}`], p]), { now: true }); last = x.part } else {
          const row = await addPart({ type: 'photos', position: setPosition(order, x.after), data: setPart(x, add), public: true })
          if (!row) return // the reason is on screen already
          last = row.id
          order = [...order, row]
        }
        saved = answered(saved, x.id, stamp('used'))
        setSetting('photo_ideas', saved)
      }
      if (list.length === 1 && last) onJump?.(last)
      else toast?.(L(`${n} photo${n === 1 ? '' : 's'} added. Look through the preview.`, `Đã thêm ${n} ảnh. Hãy xem lại bản xem trước.`))
    } catch (e) { toast?.error(e.message || String(e)) } finally { setBusy('') }
  }
  const keep = (x) => setSetting('photo_ideas', answered(issue.settings.photo_ideas, x.id, stamp('kept')))
  const usable = ideas.filter((x) => fits(x).length)

  return (
    <section id="photo-ideas" className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 text-sm text-slate-700">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Images size={18} className="flex-none text-indigo-600" />
        <div className="min-w-0 flex-1 basis-60"><b className="text-slate-800">{L('Claude suggests photos', 'Claude gợi ý ảnh')}</b>
          <div className="text-xs text-slate-500">{L('All are checked against the no-photo list. Press a photo to leave it out. Nothing is in the issue until you use it.', 'Tất cả đã được đối chiếu danh sách không chụp ảnh. Bấm vào ảnh để bỏ ra. Ảnh chỉ vào bản tin khi bạn chọn dùng.')}</div></div>
        {usable.length > 1 && !busy && photos && <button type="button" className="btn-primary !py-1.5 text-xs" onClick={() => use(usable)}><Check size={14} />{L('Use all of these', 'Dùng tất cả')}</button>}
      </div>
      {busy && <div className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-slate-600"><Sparkles size={15} className="animate-pulse text-indigo-600" />{busy}</div>}
      {!photos ? <Spinner /> : ideas.map((x) => {
        const part = x.kind === 'section' ? partOf(x) : null
        const gone = x.kind === 'section' && !part
        const over = part ? chosen(x).length - roomIn(part) : 0
        const n = fits(x).length
        return (
          <div key={x.id} className="rounded-xl border border-indigo-100 bg-white p-3">
            <div className="mb-2 flex flex-wrap items-baseline gap-x-2"><span className="label !mb-0">{title(x)}</span>
              {x.kind === 'cover' && issue.settings?.cover && <span className="text-xs text-amber-700">{L('replaces the cover there is now', 'thay cho ảnh bìa hiện tại')}</span>}
              {part && <button type="button" className="text-xs font-semibold text-pra-blue hover:underline" onClick={() => onJump?.(part.id)}>{L('Go to it', 'Xem')}</button>}</div>
            <div className="flex flex-wrap items-start gap-2.5">
              {x.photos.map((p) => {
                const got = photos.get(p.photo)
                const off = out.has(`${x.id}|${p.photo}`)
                if (!got) return <div key={p.photo} className="grid w-28 place-items-center rounded-lg border border-dashed border-slate-300 px-2 text-center text-[11px] text-slate-500" style={{ height: HEIGHT }}><span><ImageOff size={16} className="mx-auto mb-1" />{L('No longer checked or listed', 'Không còn được kiểm hoặc đã gỡ')}</span></div>
                const ar = photoAr({ w: got.photo.width, h: got.photo.height })
                return (
                  <button key={p.photo} type="button" disabled={!!busy} aria-pressed={!off} title={got.photo.caption || p.alt?.en || ''}
                    onClick={() => setOut((s) => { const k = `${x.id}|${p.photo}`, next = new Set(s); if (next.has(k)) next.delete(k); else next.add(k); return next })}
                    className={`block text-left ${off ? 'opacity-35 grayscale' : ''}`} style={{ width: Math.round(HEIGHT * ar) }}>
                    <span className="relative block overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200" style={{ height: HEIGHT }}>
                      <img src={fileUrl(fileKey(got.photo, got.photo.look, true))} alt={got.photo.caption || p.alt?.en || ''} className="h-full w-full object-cover" />
                      {!off && <span className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-pra-blue text-white"><Check size={12} /></span>}
                    </span>
                    {p.at && <span className="mt-1 block text-[11px] leading-tight text-slate-500">{L('beside', 'cạnh')} {p.at}</span>}
                  </button>
                )
              })}
            </div>
            {(x.why?.en || x.why?.vi) && <p className="mt-2 text-xs text-slate-500">{L(x.why?.en || x.why?.vi, x.why?.vi || x.why?.en)}</p>}
            {gone && <p className="mt-1 text-xs font-semibold text-amber-700">{L('That section is no longer in the issue.', 'Mục đó không còn trong số này.')}</p>}
            {over > 0 && <p className="mt-1 text-xs font-semibold text-amber-700">{L(`The section has photos already: there is room for ${roomIn(part)} of these.`, `Mục này đã có ảnh: chỉ còn chỗ cho ${roomIn(part)} ảnh.`)}</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className="btn-primary !py-1 text-xs" disabled={!!busy || !n} onClick={() => use([x])}><Check size={13} />{n === 1 ? L('Use this', 'Dùng ảnh này') : L('Use these', 'Dùng các ảnh này')}</button>
              <button type="button" className="btn-secondary !py-1 text-xs" disabled={!!busy} onClick={() => keep(x)}>{x.kind === 'set' ? L('Not this set', 'Không dùng bộ này') : L('Keep mine', 'Giữ như cũ')}</button>
            </div>
          </div>
        )
      })}
    </section>
  )
}
