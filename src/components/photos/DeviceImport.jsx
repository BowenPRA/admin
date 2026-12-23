import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ImagePlus, UploadCloud } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { dbMode } from '../../lib/db'
import { addFromDevice, isPictureFile, sameFileIn } from '../../lib/addPhotos'

const keyOf = (f) => `${String(f.name || '').toLowerCase()}|${f.size}`
const isHeic = (f) => /hei[cf]/i.test(f.type || '') || /\.hei[cf]$/i.test(f.name || '')
const byTimeAndName = (a, b) => (a.file.lastModified || 0) - (b.file.lastModified || 0) || a.name.localeCompare(b.name, undefined, { numeric: true })

/** A chosen file, shown from memory; the link goes when the picture leaves the screen. iPhone HEIC files cannot be shown here. */
function Preview({ file, label }) {
  const img = useRef(null)
  const heic = isHeic(file)
  useEffect(() => {
    if (heic || !img.current) return
    const url = URL.createObjectURL(file)
    img.current.style.display = ''
    img.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [file, heic])
  return heic
    ? <span className="absolute inset-0 flex items-center justify-center text-[11px] font-semibold text-slate-400">{label}</span>
    : <img ref={img} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} />
}

// "Add photos" > "From this device": files chosen with the button (on a phone, the photo
// library) or dragged onto the page, added to the album as 2000-pixel JPEGs (lib/addPhotos.js).
// Its buttons go in the window's footer (footerEl), shown only while this panel is the one open.
export default function DeviceImport({ event, photos, active, footerEl, incoming, onBusy, onAdded, onClose }) {
  const { t } = useT()
  const input = useRef(null)
  const [picked, setPicked] = useState([]) // { key, file, name, size }
  const [chosen, setChosen] = useState(() => new Set())
  const [left, setLeft] = useState({ already: 0, notPictures: 0 })
  const [progress, setProgress] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const isIn = useMemo(() => sameFileIn(photos), [photos])

  const addFiles = (files) => {
    const had = picked
    const seen = new Set(had.map((p) => p.key))
    const fresh = []
    let already = 0
    let notPictures = 0
    for (const file of files) {
      if (!isPictureFile(file)) { notPictures++; continue }
      const key = keyOf(file)
      if (seen.has(key)) continue
      seen.add(key)
      if (isIn(file)) { already++; continue }
      fresh.push({ key, file, name: file.name, size: file.size })
    }
    fresh.sort(byTimeAndName)
    setResult(null); setError('')
    setPicked([...had, ...fresh])
    setChosen((c) => new Set([...c, ...fresh.map((p) => p.key)]))
    setLeft((l) => ({ already: l.already + already, notPictures: l.notPictures + notPictures }))
  }
  // Files dropped on the page while the window is open, or the ones that opened it.
  const [seen, setSeen] = useState(0)
  if (incoming?.n && incoming.n !== seen) { setSeen(incoming.n); addFiles(incoming.files || []) }

  const onPick = (e) => { addFiles([...(e.target.files || [])]); e.target.value = '' }
  const toggle = (key) => setChosen((s) => { const n = new Set(s); if (n.has(key)) n.delete(key); else n.add(key); return n })
  const go = async () => {
    setBusy(true); onBusy(true); setError('')
    try {
      const files = picked.filter((p) => chosen.has(p.key)).map((p) => p.file)
      const out = await addFromDevice({ event, files, step: setProgress })
      setResult(out)
      if (out.added.length) onAdded(out.added)
      setPicked([]); setChosen(new Set()); setLeft({ already: 0, notPictures: 0 })
    } catch (e) { setError(e?.message || String(e)) } finally { setBusy(false); onBusy(false) }
  }

  const n = picked.filter((p) => chosen.has(p.key)).length
  const mb = Math.max(1, Math.round(picked.filter((p) => chosen.has(p.key)).reduce((s, p) => s + p.size, 0) / 1e6))
  const pct = progress?.total ? Math.round((progress.done / progress.total) * 100) : 0

  const footer = result && !picked.length ? (
    <>
      <button className="btn-secondary" onClick={() => input.current?.click()}><ImagePlus size={16} /> {t('apMore')}</button>
      <button className="btn-primary" onClick={onClose}>{t('dpSeePhotos')}</button>
    </>
  ) : picked.length ? (
    <>
      <button className="btn-secondary" disabled={busy} onClick={onClose}>{t('cancel')}</button>
      <button className="btn-primary" disabled={!n || busy} onClick={go}><UploadCloud size={16} /> {busy ? t('apAdding') : t('apAddN', { n })}</button>
    </>
  ) : <button className="btn-secondary" disabled={busy} onClick={onClose}>{t('close')}</button>

  return (
    <div className="space-y-4 text-sm text-slate-700">
      <input ref={input} type="file" multiple accept="image/*,.heic,.heif" className="hidden" onChange={onPick} />
      {active && footerEl && createPortal(footer, footerEl)}

      {!picked.length && !busy && !result && (
        <div className="flex flex-col items-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/60 px-4 py-10 text-center">
          <UploadCloud size={36} className="text-slate-400" />
          <p className="font-semibold text-slate-600">{t('apDrop')}</p>
          <button type="button" className="btn-primary" onClick={() => input.current?.click()}><ImagePlus size={16} /> {t('apChoose')}</button>
          <p className="max-w-md text-xs text-slate-500">{t('apChooseHint')}</p>
        </div>
      )}

      {(left.already > 0 || left.notPictures > 0) && !busy && (
        <ul className="space-y-0.5 text-slate-500">
          {left.already > 0 && <li>{t('apAlready', { n: left.already })}</li>}
          {left.notPictures > 0 && <li>{t('apNotPictures', { n: left.notPictures })}</li>}
        </ul>
      )}

      {!!picked.length && !busy && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-auto font-semibold">{t('dpChosen', { n, m: picked.length, mb })}</span>
            <button className="btn-ghost !py-1 text-xs" onClick={() => setChosen(new Set(picked.map((p) => p.key)))}>{t('dpAll')}</button>
            <button className="btn-ghost !py-1 text-xs" onClick={() => setChosen(new Set())}>{t('dpNone')}</button>
            <button className="btn-secondary !py-1 text-xs" onClick={() => input.current?.click()}><ImagePlus size={14} /> {t('apMore')}</button>
          </div>
          <div className="grid max-h-[50vh] grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-5">
            {picked.map((p) => {
              const on = chosen.has(p.key)
              return (
                <button key={p.key} type="button" aria-pressed={on} title={p.name} onClick={() => toggle(p.key)}
                  className={`relative aspect-square overflow-hidden rounded-lg border-2 bg-slate-100 text-left ${on ? 'border-pra-blue' : 'border-transparent opacity-50'}`}>
                  <Preview file={p.file} label={t('apHeic')} />
                  <span className="absolute inset-x-0 bottom-0 truncate bg-white/80 px-1 text-[10px] text-slate-600">{p.name}</span>
                  <span className={`absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full ${on ? 'bg-pra-blue text-white' : 'bg-white/80 text-transparent'}`}><Check size={13} /></span>
                </button>
              )
            })}
          </div>
          <p className="text-xs text-slate-500">{t('dpChooseHint')}</p>
          {dbMode === 'local' && <p className="text-xs text-amber-700">{t('dpOffline')}</p>}
        </>
      )}

      {busy && progress && (
        <div>
          <div className="mb-1 flex justify-between text-xs text-slate-600"><span>{t('apProgress', { done: progress.done, total: progress.total })}</span><span>{pct}%</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-pra-blue transition-all" style={{ width: `${pct}%` }} /></div>
          <p className="mt-2 text-xs text-slate-500">{t('dpKeepOpen')}</p>
        </div>
      )}

      {result && !picked.length && (
        <div className="space-y-2">
          <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-green-800">{t('apDone', { n: result.added.length })}{result.already > 0 && ` ${t('apAlready', { n: result.already })}`}</p>
          {!!result.failed.length && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-900">
              <p className="font-semibold">{t('dpFailed', { n: result.failed.length })}</p>
              <ul className="mt-1 list-disc pl-5 text-xs">{result.failed.map((f) => <li key={f.name}>{f.name}: {f.why}</li>)}</ul>
            </div>
          )}
          <p className="text-xs text-slate-500">{t('dpNext')}</p>
        </div>
      )}
      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-700">{error}</p>}
    </div>
  )
}
