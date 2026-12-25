import { useState } from 'react'
import { useT } from '../../lib/i18n'
import { db } from '../../lib/db'
import { useToast } from '../../lib/toast'
import { SOURCES } from '../../lib/pickups'
import { Checkbox, Field, Modal, Segmented, Select, TextInput } from '../ui'

const SOURCE_LABEL = { form: 'puFromForm', email: 'puFromEmail', office: 'puFromOffice' }

/**
 * Add a person, or change one. `value.id` is a row of adm_pickups; a person from the website form has
 * no id, and saving them makes the row that stands in for the form's answer (`form_name`).
 * `siblings` are offered when adding, so one nanny is typed once.
 */
export default function PickupModal({ student, value, siblings = [], onClose, onSaved }) {
  const { t } = useT()
  const toast = useToast()
  const isNew = !value.name
  const [p, setP] = useState({ name: '', relation: '', phone: '', rule: 'allowed', until: '', source: 'office', source_date: '', source_url: '', note: '', ...value })
  const [also, setAlso] = useState(() => new Set())
  const [busy, setBusy] = useState(false)
  const set = (k) => (v) => setP((cur) => ({ ...cur, [k]: v }))
  const name = student.nickname || student.full_name

  const write = async (rule) => {
    const row = {
      name: p.name.trim(), relation: (p.relation || '').trim(), phone: (p.phone || '').trim(), rule, until: p.until || null,
      source: p.source, source_date: p.source_date || null, source_url: (p.source_url || '').trim(), note: (p.note || '').trim(),
    }
    setBusy(true)
    try {
      if (value.id) await db.pickups.patch(value.id, row)
      else await db.pickups.add([student.id, ...also].map((id) => ({ ...row, student_id: id, form_name: value.name || null })))
      toast(t('puSaved'))
      await onSaved()
      onClose()
    } catch (e) { toast.error(e.message); setBusy(false) }
  }

  return (
    <Modal open onClose={onClose} title={t(isNew ? 'puAddFor' : 'puEditFor', { name })}
      footer={(<>
        {!isNew && <button type="button" className="btn-ghost mr-auto text-red-700" disabled={busy} onClick={() => { if (confirm(t('puRemoveAsk', { name: value.name }))) write('removed') }}>{t('puRemove')}</button>}
        <button type="button" className="btn-secondary" onClick={onClose}>{t('cancel')}</button>
        <button type="submit" form="pickup-form" className="btn-primary" disabled={busy || !p.name.trim()}>{t('save')}</button>
      </>)}>
      <form id="pickup-form" className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (p.name.trim() && !busy) write(p.rule === 'not_allowed' ? 'not_allowed' : 'allowed') }}>
        <Field label={t('puName')} className="sm:col-span-2"><TextInput value={p.name} onChange={set('name')} autoFocus required /></Field>
        <div className="sm:col-span-2">
          <span className="label">{t('puRule')}</span>
          <Segmented value={p.rule} onChange={set('rule')} options={[{ value: 'allowed', label: t('puMay') }, { value: 'not_allowed', label: t('puBanned') }]} />
        </div>
        <Field label={t('relation')}><TextInput value={p.relation} onChange={set('relation')} /></Field>
        <Field label={t('phone')}><TextInput value={p.phone} onChange={set('phone')} type="tel" /></Field>
        <Field label={t('puUntil')} className="sm:col-span-2"><TextInput value={p.until || ''} onChange={set('until')} type="date" /></Field>
        <Field label={t('puSource')}><Select value={p.source} onChange={set('source')} options={SOURCES.map((s) => ({ value: s, label: t(SOURCE_LABEL[s]) }))} /></Field>
        <Field label={t('puSourceDate')}><TextInput value={p.source_date || ''} onChange={set('source_date')} type="date" /></Field>
        <Field label={t('puSourceUrl')} className="sm:col-span-2"><TextInput value={p.source_url || ''} onChange={set('source_url')} type="url" /></Field>
        <Field label={t('puNote')} className="sm:col-span-2"><TextInput value={p.note || ''} onChange={set('note')} /></Field>
        {isNew && siblings.length > 0 && (
          <div className="flex flex-wrap items-center gap-4 text-sm sm:col-span-2">
            <span className="font-semibold text-slate-600">{t('puAlsoFor')}</span>
            {siblings.map((s) => <Checkbox key={s.id} label={s.nickname || s.full_name} checked={also.has(s.id)} onChange={(on) => setAlso((cur) => { const next = new Set(cur); if (on) next.add(s.id); else next.delete(s.id); return next })} />)}
          </div>
        )}
      </form>
    </Modal>
  )
}
