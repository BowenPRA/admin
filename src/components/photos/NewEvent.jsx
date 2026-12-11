import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarPlus } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { useAuth } from '../../lib/AuthContext'
import { Field, Modal, TextArea, TextInput } from '../ui'
import { createEvent, folderIdFromLink } from '../../lib/drivePhotos'
import { photoError } from '../../lib/eventPhotos'

const today = () => new Date().toISOString().slice(0, 10)

// "New event…": an event made here in the tab, from any office computer. Its photos come
// later, from the Drive folder named here or from this computer (Add photos on the event page).
export default function NewEvent() {
  const { t } = useT()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="btn-secondary" onClick={() => setOpen(true)}><CalendarPlus size={16} /> {t('dpNew')}</button>
      <NewEventModal open={open} onClose={() => setOpen(false)} onCreated={(ev) => nav(`/photos/${ev.id}`)} />
    </>
  )
}

/** The New event window on its own, for Add photos on the Photos page, which goes on to the new album. */
export function NewEventModal({ open, onClose, onCreated }) {
  const { t } = useT()
  const { displayName } = useAuth()
  const blank = { name: '', date: today(), time: '', forWhom: '', description: '', folder: '' }
  const [form, setForm] = useState(blank)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }))
  const badLink = form.folder.trim() && !folderIdFromLink(form.folder)
  const ready = form.name.trim() && /^\d{4}-\d\d-\d\d$/.test(form.date) && !badLink

  const close = () => { if (saving) return; onClose(); setForm(blank); setError('') }
  const save = async () => {
    setSaving(true); setError('')
    try {
      const ev = await createEvent({ ...form, by: displayName })
      onClose(); setForm(blank)
      onCreated(ev)
    } catch (e) { setError(photoError(e).message) } finally { setSaving(false) }
  }

  return (
    <>
      <Modal open={open} onClose={close} title={t('dpNewTitle')} subtitle={t('dpNewSub')}
        footer={<><button className="btn-secondary" disabled={saving} onClick={close}>{t('cancel')}</button><button className="btn-primary" disabled={!ready || saving} onClick={save}>{saving ? t('dpCreating') : t('dpCreate')}</button></>}>
        <div className="space-y-4">
          <Field label={t('dpName')}><TextInput value={form.name} onChange={set('name')} placeholder={t('dpNamePh')} autoFocus /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('dpDate')}><input type="date" className="input" value={form.date} onChange={(e) => set('date')(e.target.value)} /></Field>
            <Field label={t('dpTime')} right={t('dpOptional')}><TextInput value={form.time} onChange={set('time')} placeholder={t('dpTimePh')} /></Field>
          </div>
          <Field label={t('dpFor')} right={t('dpOptional')}><TextInput value={form.forWhom} onChange={set('forWhom')} placeholder={t('dpForPh')} /></Field>
          <Field label={t('dpWhat')} right={t('dpOptional')} hint={t('dpWhatHint')}><TextArea rows={4} value={form.description} onChange={set('description')} /></Field>
          <Field label={t('dpFolder')} right={t('dpOptional')} hint={badLink ? '' : t('dpFolderHint')}>
            <TextInput value={form.folder} onChange={set('folder')} placeholder="https://drive.google.com/drive/folders/…" />
            {badLink && <span className="mt-1 block text-xs text-red-600">{t('dpFolderBad')}</span>}
          </Field>
          {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        </div>
      </Modal>
    </>
  )
}
