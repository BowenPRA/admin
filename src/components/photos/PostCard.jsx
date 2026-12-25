import { useState } from 'react'
import { ArrowDown, ArrowUp, CalendarClock, Check, Copy, Download, ExternalLink, Eye, ImagePlus, Lock, Send, Trash2, Undo2, X } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { useAuth } from '../../lib/AuthContext'
import { useToast } from '../../lib/toast'
import { Card, Chip, Field, NumberInput, Select, TextArea, TextInput } from '../ui'
import { FACEBOOK_PAGE, SHAPES, cropBox, fileKey, fileUrl, flagText, freshPhotos, postZip, saveBlob } from '../../lib/eventPhotos'
import { cancelScheduled, isScheduled } from '../../lib/facebook'
import { isLoose, photoRef } from '../../lib/posts'
import { isoDate } from '../../lib/money'
import FacebookPost from './FacebookPost'

const KIND = { recap: 'phPostRecap', spotlight: 'phPostSpotlight', thanks: 'phPostThanks', office: 'phPostOffice' }
const STATUS = { draft: ['phPostDraft', 'slate'], posted: ['phPostPosted', 'green'], dropped: ['phPostDropped', 'amber'] }

/** One of a post's results. Saved when the box is left: a save for every key could land in the wrong order. */
function Result({ label, value, onSave }) {
  const [v, setV] = useState(value ?? '')
  return <Field label={label}><NumberInput value={v} onChange={setV} onBlur={() => { if (v !== (value ?? '')) onSave(v) }} min={0} /></Field>
}

/** A thumbnail shown the way the post's shape will cut it. */
function Cut({ photo, shape }) {
  const src = fileUrl(fileKey(photo, photo.look, true))
  const [rw, rh] = (SHAPES[shape] ? shape : '4:5').split(':').map(Number)
  const box = cropBox(photo.width || 4, photo.height || 5, shape, photo.focus)
  const x = photo.width > box.w ? (box.x / (photo.width - box.w)) * 100 : 50
  const y = photo.height > box.h ? (box.y / (photo.height - box.h)) * 100 : 50
  return <div className="relative overflow-hidden rounded-lg bg-slate-100" style={{ aspectRatio: `${rw} / ${rh}` }}>{src && <img src={src} alt={photo.caption || ''} className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: `${x}% ${y}%` }} />}</div>
}

// One draft post: its text, its photos in order, and what the office does with
// it: post it to the Page (or schedule it) from here, or copy the text and
// download the photos to post by hand.
// A post of an event names its photos by code and picks more from the event. A post that
// belongs to no one event (lib/posts.js, 8 December 2026) names them by id and picks them
// from any album with onChoosePhotos. onCheck marks a locked photo as checked from here.
// While a post waits on Facebook its text and photos are closed: changing them here would
// change only this record, and a photo "taken out" would still go out.
export default function PostCard({ event, post, photos, onPatch, onChanged, onOpenPhoto, onRelist, onCheck, onChoosePhotos, onDelete }) {
  const { t, lang } = useT()
  const L = (en, vi) => (lang === 'vi' ? vi : en)
  const toast = useToast()
  const { displayName } = useAuth()
  const [text, setText] = useState(post.caption || '')
  const [name, setName] = useState(post.title || '')
  const [busy, setBusy] = useState(false)
  const [sending, setSending] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  const loose = isLoose(post)
  const byCode = new Map(photos.map((p) => [photoRef(post, p), p]))
  const codes = post.photo_codes || []
  const used = codes.map((c) => byCode.get(c)).filter((p) => p && p.listed !== false)
  const goneCodes = codes.filter((c) => !used.some((p) => photoRef(post, p) === c))
  const gone = goneCodes.length
  const unchecked = used.filter((p) => !p.cleared).length
  const locked = unchecked > 0 || gone > 0 || !used.length
  const words = text.trim() ? text.trim().split(/\s+/).length : 0
  const spare = loose ? [] : photos.filter((p) => p.listed !== false && !codes.includes(p.code)).sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0))
  const [label, tone] = STATUS[post.status] || STATUS.draft
  const posted = post.status === 'posted'
  const fb = post.facebook?.post_id ? post.facebook : null
  const scheduled = isScheduled(post)

  const saveName = () => { if (name.trim() !== (post.title || '').trim()) onPatch({ title: name.trim() }) }
  const saveText = () => { if (text.trim() !== (post.caption || '').trim()) onPatch({ caption: text.trim() }) }
  const setCodes = (next) => onPatch({ photo_codes: next })
  const move = (i, by) => { const next = [...codes]; const [x] = next.splice(i, 1); next.splice(i + by, 0, x); setCodes(next) }
  const swapLine = (line) => {
    const [first, ...rest] = text.split('\n')
    const next = [line, ...rest].join('\n')
    setText(next)
    onPatch({ caption: next.trim(), other_first_lines: [...(post.other_first_lines || []).filter((l) => l !== line), first].filter(Boolean) })
  }
  const copy = async () => {
    saveText()
    try { await navigator.clipboard.writeText(text.trim()); toast(t('phCopied')) } catch { toast.error('The browser did not allow copying. Select the text and copy it by hand.') }
  }
  const download = async () => {
    setBusy(true)
    try {
      // For posting by hand, so nothing checks these photos again after this: ask the database, not the page.
      const now = await freshPhotos(used)
      if (now.length < used.length || now.some((p) => p.listed === false || !p.cleared)) throw new Error(L('A photo in this post has been unchecked, delisted or removed since this page was opened. Reload the page.', 'Một ảnh trong bài đã bị bỏ dấu kiểm, bị ẩn hoặc bị xóa sau khi trang này được mở. Hãy tải lại trang.'))
      const { blob, name } = await postZip(event || { slug: `facebook-post-${post.seq || 1}` }, { ...post, caption: text.trim() }, now)
      saveBlob(blob, name)
      toast(t('phDownloaded', { n: used.length }))
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }
  // The function posts the caption saved in the database, so the box is saved first, even when it
  // looks saved: the save made on leaving the box may still be on its way, or about to fail.
  // If this save fails nothing is sent: Facebook would get the older caption.
  const saveBeforeSend = async () => {
    if (!(await onPatch({ caption: text.trim() }))) throw new Error(t('fbCaptionNotSaved'))
  }
  const onSent = async (row) => {
    const { saved, save_error: saveError, ...fields } = row
    setSending(false)
    // On Facebook, but the function could not write the record: the browser writes it.
    // If that fails too, the card still shows what is true, so the post is not sent twice.
    if (saved || !(await onPatch(fields))) onChanged(fields)
    toast(fields.facebook?.scheduled_for ? t('fbScheduledToast', { date: when(fields.facebook.scheduled_for) }) : t('fbPostedToast'))
    if (saveError && !saved) console.warn('facebook-post could not save the record:', saveError)
  }
  const cancel = async () => {
    if (!window.confirm(t('fbCancelConfirm', { date: when(fb.scheduled_for) }))) return
    setCancelling(true)
    try {
      const { saved, save_error: saveError, ...fields } = await cancelScheduled(post)
      if (saved || !(await onPatch(fields))) onChanged(fields)
      if (saveError && !saved) console.warn('facebook-post could not save the record:', saveError)
      toast(t('fbCancelled'))
    } catch (e) { toast.error(e.message) } finally { setCancelling(false) }
  }
  const backToDraft = () => {
    if (fb && !window.confirm(t('fbBackToDraftConfirm'))) return
    onPatch({ status: 'draft', posted_at: null, posted_by: null, ...(post.facebook ? { facebook: null } : {}) })
  }
  const setResult = (key, value) => onPatch({ results: { ...(post.results || {}), [key]: value === '' ? null : value } })
  // A flagged photo is asked about by onCheck, which names the flag.
  const check = (p) => { if (flagText(p) || window.confirm(t('fpCheckConfirm', { title: p.title || p.code }))) onCheck(p) }

  return (
    <Card title={<>{post.title || t(KIND[post.kind] || 'phPostRecap')} {scheduled ? <Chip tone="sky">{t('fpScheduledFor', { date: when(fb.scheduled_for) })}</Chip> : <Chip tone={tone}>{t(label)}</Chip>}</>}
      subtitle={`${loose ? t('fpLoose') : t(KIND[post.kind] || 'phPostRecap')}${post.suggested_time ? ` · ${t('phPostTime')}: ${post.suggested_time}` : ''}`}
      actions={(
        <div className="flex flex-wrap justify-end gap-2">
          {!posted && <button className="btn-primary" disabled={locked || !text.trim()} title={locked ? t('fbLockedHint') : ''} onClick={() => setSending(true)}>{locked ? <Lock size={16} /> : <Send size={16} />} {t('fbButton')}</button>}
          <button className={posted ? 'btn-primary' : 'btn-secondary'} onClick={copy}><Copy size={16} /> {t('phCopy')}</button>
          <button className="btn-secondary" disabled={locked || busy} onClick={download}>{locked ? <Lock size={16} /> : <Download size={16} />} {busy ? t('phDownloading') : t('phDownload')}</button>
          <a className="btn-ghost" href={FACEBOOK_PAGE} target="_blank" rel="noreferrer"><ExternalLink size={16} /> {t('phOpenFacebook')}</a>
          <button className="btn-ghost text-red-600 hover:bg-red-50" onClick={onDelete}><Trash2 size={16} /> {t('phPostDelete')}</button>
        </div>
      )}>
      {scheduled && <p className="mb-3 flex items-start gap-2 rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-900"><CalendarClock size={15} className="mt-0.5 flex-none" /> {L('This post is waiting on Facebook, which has its own copy of the text and photos. To change them, press Cancel on Facebook, change them here, and schedule it again.', 'Bài này đang chờ đăng trên Facebook, và Facebook đã giữ bản riêng của nội dung và ảnh. Muốn sửa, hãy bấm Hủy trên Facebook, sửa ở đây rồi hẹn giờ lại.')}</p>}
      {unchecked > 0 && <p className="mb-3 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900"><Lock size={15} className="mt-0.5 flex-none" /> {t('phLocked', { n: unchecked })}</p>}
      {gone > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          <span className="flex-1">{t('phPostDelisted', { n: gone })}</span>
          <button className="btn-danger !py-1 text-xs" disabled={scheduled} onClick={() => setCodes(codes.filter((c) => !goneCodes.includes(c)))}><X size={14} /> {t('phTakeOutGone')}</button>
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="space-y-3 lg:col-span-2">
          <Field label={t('phPostName')}><TextInput value={name} onChange={setName} onBlur={saveName} maxLength={80} /></Field>
          <Field label={t('phPostCaption')} right={t('phPostWords', { n: words })}>
            <TextArea rows={10} value={text} onChange={setText} onBlur={saveText} readOnly={scheduled} />
          </Field>
          {!!post.other_first_lines?.length && (
            <div>
              <div className="label">{t('phOtherFirstLines')}</div>
              <ul className="space-y-1.5">
                {post.other_first_lines.map((line) => (
                  <li key={line} className="flex items-start gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-sm text-slate-700">
                    <span className="flex-1">{line}</span>
                    <button className="btn-ghost !px-2 !py-0.5 text-xs" disabled={scheduled} onClick={() => swapLine(line)}>{t('phUseLine')}</button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {post.notes && <div><div className="label">{t('phPostNotes')}</div><p className="rounded-lg bg-amber-50/70 px-3 py-2 text-sm text-slate-700">{post.notes}</p></div>}
        </div>
        <div className="space-y-3 lg:col-span-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="label !mb-0">{t('phPostPhotos')} ({used.length})</div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">{t('phPostShape')}</span>
              <div className="w-24"><Select value={post.shape || '4:5'} disabled={scheduled} onChange={(shape) => onPatch({ shape })} options={Object.keys(SHAPES).map((s) => ({ value: s, label: s }))} /></div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {codes.map((code, i) => {
              const p = byCode.get(code)
              // A photo delisted or removed since the post was drafted stays in its place,
              // marked, so it can be taken out or put back.
              const off = p?.listed === false
              return (
                <div key={code} className="space-y-1">
                  {p ? (
                    <button type="button" className={`relative block w-full rounded-lg ${off ? 'ring-2 ring-red-500 ring-offset-1' : ''}`} onClick={() => onOpenPhoto(p.id)} title={p.title}>
                      <Cut photo={p} shape={post.shape || '4:5'} />
                      {off && <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-slate-900/55"><span className="chip bg-red-600 text-white">{t('phDelisted')}</span></span>}
                      <span className="absolute left-1.5 top-1.5 chip bg-white/90 text-slate-700">{i === 0 ? t('phLeads') : i + 1}</span>
                    </button>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-1 rounded-lg bg-red-50 text-xs text-red-700 ring-2 ring-red-400 ring-offset-1" style={{ aspectRatio: (post.shape || '4:5').replace(':', ' / ') }}>
                      <b>{t('phRemovedPhoto')}</b>{!loose && <span className="font-mono">{code}</span>}
                    </div>
                  )}
                  {p && !p.cleared && !off && (onCheck
                    ? <button type="button" className="flex w-full items-center justify-center gap-1 rounded-md bg-amber-100 px-1.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-200" title={t('fbLockedHint')} onClick={() => check(p)}><Lock size={11} /> {t('phMarkChecked')}</button>
                    : <span className="flex items-center justify-center gap-1 rounded-md bg-amber-100 px-1.5 py-1 text-[11px] text-amber-800"><Lock size={11} /> {t('phNotChecked')}</span>)}
                  <div className="flex items-center justify-between">
                    <span className={`truncate text-[11px] ${p && !off ? 'text-slate-500' : 'font-semibold text-red-700'}`}>{p?.title || p?.code || (loose ? '' : code)}</span>
                    <span className="flex flex-none">
                      {off && onRelist && <button className="btn-ghost !p-1 text-slate-600" title={t('phRelist')} onClick={() => onRelist(p)}><Eye size={13} /></button>}
                      <button className="btn-ghost !p-1" disabled={i === 0 || scheduled} title={t('phMoveUp')} onClick={() => move(i, -1)}><ArrowUp size={13} /></button>
                      <button className="btn-ghost !p-1" disabled={i === codes.length - 1 || scheduled} title={t('phMoveDown')} onClick={() => move(i, 1)}><ArrowDown size={13} /></button>
                      <button className="btn-ghost !p-1" disabled={scheduled} title={t('phTakeOut')} onClick={() => setCodes(codes.filter((c) => c !== code))}><X size={13} /></button>
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
          {loose && onChoosePhotos && !scheduled && <button type="button" className={codes.length ? 'btn-secondary' : 'btn-primary'} onClick={onChoosePhotos}><ImagePlus size={16} /> {t('fpChoosePhotos')}</button>}
          {!!spare.length && !scheduled && (
            <div className="w-64">
              <Select value="" onChange={(code) => code && setCodes([...codes, code])}
                options={[{ value: '', label: t('phAddPhoto') }, ...spare.map((p) => ({ value: p.code, label: `${p.score} · ${p.title}${p.cleared ? '' : ' 🔒'}` }))]} />
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3">
            {scheduled
              ? <><span className="text-sm text-slate-600"><CalendarClock size={15} className="mr-1 inline text-pra-blue" />{t('fbScheduledBy', { name: fb.by || post.posted_by || '—', date: when(fb.scheduled_for) })}</span>
                <button className="btn-ghost text-xs text-red-600 hover:bg-red-50" disabled={cancelling} onClick={cancel}><X size={14} /> {cancelling ? t('fbCancelling') : t('fbCancel')}</button></>
              : posted
                ? <><span className="text-sm text-slate-600"><Check size={15} className="mr-1 inline text-green-600" />{t(fb ? 'fbPostedBy' : 'phPostedBy', { name: post.posted_by || '—', date: day(post.posted_at) })}</span>
                  {fb?.link && <a className="btn-ghost text-xs" href={fb.link} target="_blank" rel="noreferrer"><ExternalLink size={14} /> {t('fbView')}</a>}
                  <button className="btn-ghost text-xs" onClick={backToDraft}><Undo2 size={14} /> {t('phMarkDraft')}</button></>
                : <button className="btn-ghost text-sm" disabled={locked} title={t('phMarkPostedHint')} onClick={() => onPatch({ status: 'posted', posted_at: new Date().toISOString(), posted_by: displayName || '' })}><Check size={16} /> {t('phMarkPosted')}</button>}
          </div>
          {posted && (
            <div>
              <div className="label">{t('phResults')}</div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[['reach', 'phReach'], ['reactions', 'phReactions'], ['comments', 'phComments'], ['shares', 'phShares']].map(([k, l]) => (
                  <Result key={k} label={t(l)} value={post.results?.[k]} onSave={(v) => setResult(k, v)} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      {sending && <FacebookPost post={post} caption={text.trim()} photos={used} by={displayName || ''} onBeforeSend={saveBeforeSend} onPosted={onSent} onClose={() => setSending(false)} />}
    </Card>
  )
}

// The day in this computer's time. The saved time is in UTC, which before 7am in Vietnam is still yesterday.
const day = (iso) => (String(iso || '').length > 10 ? isoDate(new Date(iso)) : String(iso || ''))
const when = (iso) => new Date(iso).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
