import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Hourglass, Palette, Sparkles, X } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { useAuth } from '../../lib/AuthContext'
import { useToast } from '../../lib/toast'
import { Field, Modal, TextArea } from '../ui'
import { askClaude, askLooks, cancelAsk, claudeState, looksAsked, needsLooks } from '../../lib/photoRoutine'
import { photoError } from '../../lib/eventPhotos'

const when = (iso, lang) => (iso ? new Date(iso).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '')

// The bar on an event's Photos view: ask Claude to choose and write, see that it is waiting
// or working, and what its last run did (lib/photoRoutine.js).
export default function AskClaude({ event, photos, onEvent }) {
  const { t, lang } = useT()
  const toast = useToast()
  const { displayName } = useAuth()
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const state = claudeState(event)
  const c = event.notes?.claude || {}
  const listed = photos.filter((p) => p.listed !== false)
  const unchecked = listed.filter((p) => !p.cleared).length
  if (!photos.length) return null

  const send = async () => {
    setBusy(true)
    try { onEvent(await askClaude(event, { note, by: displayName })); setOpen(false); setNote(''); toast(t('clAsked')) } catch (e) { toast.error(photoError(e).message) } finally { setBusy(false) }
  }
  const cancel = async () => {
    setBusy(true)
    try { onEvent(await cancelAsk(event)) } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const tone = state === 'asked' || state === 'working' ? 'border-sky-200 bg-sky-50/60' : state === 'done' && unchecked ? 'border-green-200 bg-green-50/60' : ''
  return (
    <>
      <div className={`card flex flex-wrap items-center gap-2 p-3 ${tone}`}>
        <div className="mr-auto min-w-0">
          {state === 'asked' && <>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-700"><Hourglass size={15} className="text-sky-600" />{t('clWaiting')}</p>
            <p className="text-xs text-slate-600">{t('clWaitingText', { who: c.asked_by || '', when: when(c.asked_on, lang) })}</p>
          </>}
          {state === 'working' && <>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-700"><Sparkles size={15} className="text-sky-600" />{t('clWorking')}</p>
            <p className="text-xs text-slate-600">{t('clWorkingText')}</p>
          </>}
          {state === 'done' && <>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-700"><CheckCircle2 size={15} className="text-green-600" />{unchecked ? t('clReady') : t('clDone')}</p>
            <p className="text-xs text-slate-600">{[t('clDoneText', { when: when(c.done_on, lang), kept: c.kept ?? listed.length, out: c.left_out ?? 0 }), unchecked ? t('clReadyText', { n: unchecked }) : ''].filter(Boolean).join(' ')}</p>
          </>}
          {state === 'failed' && <>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-red-700"><AlertTriangle size={15} />{t('clFailed')}</p>
            <p className="text-xs text-slate-600">{t('clFailedText', { error: c.error || '' })}</p>
          </>}
          {!state && <>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-700"><Sparkles size={15} className="text-pra-blue" />{t('clAskTitle')}</p>
            <p className="text-xs text-slate-600">{t('clAskText')}</p>
          </>}
        </div>
        {state === 'asked' && <button type="button" className="btn-ghost !py-1.5 text-xs" disabled={busy} onClick={cancel}><X size={14} /> {t('clCancel')}</button>}
        {(state === '' || state === 'done' || state === 'failed') && <button type="button" className={`${state ? 'btn-secondary' : 'btn-primary'} !py-1.5 text-xs`} onClick={() => setOpen(true)}><Sparkles size={14} /> {state ? t('clAskAgain') : t('clAsk')}</button>}
      </div>
      <Modal open={open} onClose={() => !busy && setOpen(false)} title={t('clAskTitle')} subtitle={event.name}
        footer={<><button className="btn-secondary" disabled={busy} onClick={() => setOpen(false)}>{t('cancel')}</button><button className="btn-primary" disabled={busy} onClick={send}><Sparkles size={16} /> {t('clAsk')}</button></>}>
        <div className="space-y-3 text-sm text-slate-700">
          <p>{t('clExplain', { n: listed.length })}</p>
          <ul className="list-disc space-y-1 pl-5 text-slate-600">
            <li>{t('clExplain1')}</li>
            <li>{t('clExplain2')}</li>
            <li>{t('clExplain3')}</li>
          </ul>
          {state === 'done' && <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-900">{t('clAgainWarn')}</p>}
          <Field label={t('clNote')} right={t('dpOptional')} hint={t('clNoteHint')}><TextArea rows={3} value={note} onChange={setNote} /></Field>
        </div>
      </Modal>
    </>
  )
}

// Under the bar: photos still as taken, with no looks A, B, C (brought in from Drive or this
// computer). Adding photos asks the routine for their looks; this says so, or asks again.
export function LooksNote({ event, photos, onEvent }) {
  const { t } = useT()
  const toast = useToast()
  const { displayName } = useAuth()
  const [busy, setBusy] = useState(false)
  const missing = needsLooks(event, photos)
  if (!missing.length || ['asked', 'working'].includes(claudeState(event))) return null
  const ask = async () => {
    setBusy(true)
    try { onEvent(await askLooks(event, displayName)); toast(t('lkAsked')) } catch (e) { toast.error(photoError(e).message) } finally { setBusy(false) }
  }
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
      <Palette size={15} className="flex-none text-slate-400" />
      <span className="mr-auto min-w-0">{looksAsked(event) ? t('lkWaiting', { n: missing.length }) : t('lkMissing', { n: missing.length })}</span>
      {!looksAsked(event) && <button type="button" className="btn-secondary !py-1 text-xs" disabled={busy} onClick={ask}><Palette size={14} /> {t('lkAsk')}</button>}
    </div>
  )
}
