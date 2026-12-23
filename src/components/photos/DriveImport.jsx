import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, FolderOpen, ImageDown } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { forgetGoogleToken, googleToken, SENDER } from '../../lib/gmail'
import { dbMode } from '../../lib/db'
import { Field, TextArea } from '../ui'
import { DRIVE_READ_SCOPE, DrivePhotoError, alreadyIn, bringIn, driveLinks, folderLink, hasFolderLink, listDrivePhotos } from '../../lib/drivePhotos'

// "Add photos" > "From Google Drive": lists the pictures behind a folder link or photo links
// that are not in the album yet, and copies the ticked ones in (lib/drivePhotos.js).
// Its buttons go in the window's footer (footerEl), shown only while this panel is the one open.
export default function DriveImport({ event, photos, active, footerEl, onBusy, onAdded, onClose, onFolder }) {
  const { t } = useT()
  const [text, setText] = useState(hasFolderLink(event) ? event.drive_folder : '')
  const [list, setList] = useState(null) // { folders, photos, videos, other, notPhotos, fresh, token }
  const [chosen, setChosen] = useState(() => new Set())
  const [busy, setBusyState] = useState('') // 'reading' | 'copying'
  const [progress, setProgress] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  // After Google says this account cannot open the link, the next try lets the person choose another account.
  const [anyAccount, setAnyAccount] = useState(false)
  const links = driveLinks(text)
  const setBusy = (b) => { setBusyState(b); onBusy(b === 'copying') }

  const reset = () => { setList(null); setChosen(new Set()); setProgress(null); setResult(null); setError('') }
  const say = (e) => {
    if (e instanceof DrivePhotoError) {
      if (e.code === 'no_access' || e.code === 'signin') { forgetGoogleToken(DRIVE_READ_SCOPE); setAnyAccount(true) }
      return t({ signin: 'dpErrSignin', no_access: 'dpErrAccess', drive_off: 'dpErrDriveOff' }[e.code] || 'dpErrOther', { detail: e.detail || e.message })
    }
    return e?.message || String(e)
  }

  // The Google window has to open straight from the click, so the token is asked for first.
  const read = async () => {
    reset()
    setBusy('reading')
    try {
      const token = await googleToken(DRIVE_READ_SCOPE, anyAccount ? '' : SENDER)
      const found = await listDrivePhotos(token, links)
      const isIn = alreadyIn(photos)
      const fresh = found.photos.filter((f) => !isIn(f))
      setList({ ...found, fresh, token })
      setChosen(new Set(fresh.map((f) => f.id)))
      setAnyAccount(false)
      // A folder read here becomes the album's folder, so the next time it is already filled in.
      const folder = found.folders[0] && folderLink(found.folders[0].id)
      if (folder && folder !== event.drive_folder && (links.length === 1 || !hasFolderLink(event))) onFolder(folder)
    } catch (e) { setError(say(e)) } finally { setBusy('') }
  }

  const go = async () => {
    setBusy('copying'); setError('')
    try {
      const files = list.fresh.filter((f) => chosen.has(f.id))
      const out = await bringIn({ token: list.token, event, files, step: setProgress })
      if (out.added.length) onAdded(out.added)
      if (out.stopped) {
        // Google's sign-in ended part way. What came in is in the album; opening the link again lists the rest.
        setList(null)
        setError([out.added.length ? t('dpDone', { n: out.added.length }) : '', say(out.stopped)].filter(Boolean).join(' '))
      } else setResult(out)
    } catch (e) { setError(say(e)) } finally { setBusy('') }
  }

  const toggle = (fid) => setChosen((s) => { const n = new Set(s); if (n.has(fid)) n.delete(fid); else n.add(fid); return n })
  const pct = progress?.total ? Math.round((progress.done / progress.total) * 100) : 0
  const mb = list ? Math.max(1, Math.round(list.fresh.filter((f) => chosen.has(f.id)).reduce((n, f) => n + f.size, 0) / 1e6)) : 0
  const oneFolder = list && list.folders.length === 1 && links.length === 1

  const footer = result ? (
    <button className="btn-primary" onClick={onClose}>{t('dpSeePhotos')}</button>
  ) : list?.fresh.length ? (
    <>
      <button className="btn-secondary" disabled={busy === 'copying'} onClick={onClose}>{t('cancel')}</button>
      <button className="btn-primary" disabled={!chosen.size || !!busy} onClick={go}><ImageDown size={16} /> {busy === 'copying' ? t('dpCopying') : t('dpBringN', { n: chosen.size })}</button>
    </>
  ) : <button className="btn-secondary" disabled={busy === 'copying'} onClick={onClose}>{t('close')}</button>

  return (
    <div className="space-y-4 text-sm text-slate-700">
      {active && footerEl && createPortal(footer, footerEl)}
      {!result && busy !== 'copying' && (
        <div className="flex flex-wrap items-end gap-2">
          <Field label={t('dpLinks')} className="min-w-[260px] flex-1" hint={text.trim() && !links.length ? '' : t('dpLinksHint')}>
            <TextArea rows={2} value={text} onChange={(v) => { setText(v); setList(null) }} placeholder="https://drive.google.com/drive/folders/…" />
            {text.trim() && !links.length && <span className="mt-1 block text-xs text-red-600">{t('dpLinksBad')}</span>}
          </Field>
          <button className="btn-primary mb-5" disabled={!links.length || !!busy} onClick={read}><FolderOpen size={16} /> {busy === 'reading' ? t('dpReading') : list ? t('dpReadAgain') : t('dpRead')}</button>
        </div>
      )}
      {!list && !result && !error && busy !== 'reading' && <p className="text-xs text-slate-500">{t('dpFirstTime')}</p>}

      {list && !result && busy !== 'copying' && (
        <>
          <ul className="space-y-1">
            <li>{oneFolder ? t('dpFound', { n: list.photos.length, folder: list.folders[0].name }) : t('dpFoundMany', { n: list.photos.length })}</li>
            {list.photos.length > list.fresh.length && <li className="text-slate-500">{t('dpAlready', { n: list.photos.length - list.fresh.length })}</li>}
            {list.videos > 0 && <li className="text-slate-500">{t('dpVideos', { n: list.videos })}</li>}
            {list.notPhotos.length > 0 && <li className="text-slate-500">{t('dpNotPhotos', { names: list.notPhotos.join(', ') })}</li>}
          </ul>
          {!!list.fresh.length && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-auto font-semibold">{t('dpChosen', { n: chosen.size, m: list.fresh.length, mb })}</span>
                <button className="btn-ghost !py-1 text-xs" onClick={() => setChosen(new Set(list.fresh.map((f) => f.id)))}>{t('dpAll')}</button>
                <button className="btn-ghost !py-1 text-xs" onClick={() => setChosen(new Set())}>{t('dpNone')}</button>
              </div>
              <div className="grid max-h-[50vh] grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-5">
                {list.fresh.map((f) => {
                  const on = chosen.has(f.id)
                  return (
                    <button key={f.id} type="button" aria-pressed={on} title={[f.path, f.name].filter(Boolean).join(' / ')} onClick={() => toggle(f.id)}
                      className={`relative aspect-square overflow-hidden rounded-lg border-2 bg-slate-100 text-left ${on ? 'border-pra-blue' : 'border-transparent opacity-50'}`}>
                      {f.thumb && <img src={f.thumb} alt="" loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} />}
                      <span className="absolute inset-x-0 bottom-0 truncate bg-white/80 px-1 text-[10px] text-slate-600">{f.name}</span>
                      <span className={`absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full ${on ? 'bg-pra-blue text-white' : 'bg-white/80 text-transparent'}`}><Check size={13} /></span>
                    </button>
                  )
                })}
              </div>
              <p className="text-xs text-slate-500">{t('dpChooseHint')}</p>
            </>
          )}
          {!list.fresh.length && <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">{list.photos.length ? t('dpNothingNew') : oneFolder ? t('dpEmptyFolder') : t('dpEmptyLinks')}</p>}
          {dbMode === 'local' && <p className="text-xs text-amber-700">{t('dpOffline')}</p>}
        </>
      )}

      {busy === 'copying' && progress && (
        <div>
          <div className="mb-1 flex justify-between text-xs text-slate-600"><span>{t('dpProgress', { done: progress.done, total: progress.total })}</span><span>{pct}%</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-pra-blue transition-all" style={{ width: `${pct}%` }} /></div>
          <p className="mt-2 text-xs text-slate-500">{t('dpKeepOpen')}</p>
        </div>
      )}

      {result && (
        <div className="space-y-2">
          <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-green-800">{t('dpDone', { n: result.added.length })}{result.already > 0 && ` ${t('apAlready', { n: result.already })}`}</p>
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
