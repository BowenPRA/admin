import { useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, KeyRound, CalendarPlus, Eye, ShieldCheck, ChevronDown, ChevronUp } from 'lucide-react'
import { useData } from '../../lib/DataContext'
import { useAuth } from '../../lib/AuthContext'
import { useToast } from '../../lib/toast'
import { db, dbMode } from '../../lib/db'
import { createLogin, loginSays } from '../../lib/staffLogin'
import { LEVELS } from '../../lib/fees'
import { changedFields, isEnrolled } from '../../lib/studentRecords'
import { TEACHER_SCHEDULE, OFFICE_ACCOUNTS, ACCESS_ROLES, splitSubjectKey, hasLogin, isNoLogin, noLoginId } from '../../data/staff'
import { sameTeacher } from '../../lib/schedule'
import { scheduledHomeroom, templateForYearGroup, areasFor, writingFor } from '../../lib/report/utils'
import { Card, Field, TextInput, Select, Checkbox, Modal, Empty, Spinner, Chip, PageHeader, Avatar } from '../../components/ui'
import { WritingTags, WritingLegend } from '../../components/report/WritingTags'
import { useL } from '../../components/newsletter/bits'

// Inside a year-group pill: core areas (both) first, then comment areas, then description areas, then level-only ones (Movement).
const writingOrder = (settings, k, g) => { const w = writingFor(settings, k, g); return w.comment && w.description ? 0 : w.comment ? 1 : w.description ? 2 : 3 }

const blank = () => ({ email: '', name: '', title: 'Mr.', role: 'teacher', subjects: [], homeroom_groups: [], active: true })
const shortLevel = (g) => (g === 'Nursery' ? 'N' : g === 'Kindergarten' ? 'K' : g === 'Upper Secondary' ? 'US' : g === '*' ? 'All' : g.replace('Year ', 'Y'))
const levelIndex = (l) => { const i = LEVELS.indexOf(l); return i < 0 ? 99 : i }

// Head teacher only: which teacher edits which learning area in which year group.
export default function Teachers() {
  const { teachers, students, reportSettings: settings, schedule, loading, refresh, unread } = useData()
  const { isHead, refreshMe, me, setViewAs } = useAuth()
  const toast = useToast()
  const [editing, setEditing] = useState(null)
  const [opened, setOpened] = useState(null) // the teacher in the window as it was when it opened
  const openTeacher = (row) => { setOpened(row); setEditing(row) }
  const askClose = () => { if (JSON.stringify(editing) === JSON.stringify(opened) || confirm('What you changed here is not saved. Close without saving?')) setEditing(null) }
  const [busy, setBusy] = useState(false)
  const [showAccess, setShowAccess] = useState(false)

  const subjects = useMemo(() => settings?.subjects || [], [settings])
  const subjName = (k) => (subjects.find((s) => s.key === k) || { name: k }).name
  const activeTeachers = useMemo(() => teachers.filter((t) => t.active !== false).sort((a, b) => (a.role === 'head' ? 0 : 1) - (b.role === 'head' ? 0 : 1) || a.name.localeCompare(b.name)), [teachers])
  // A schedule entry's row on this page: the same sign-in email or, for a teacher with no login, the same name.
  const rowOf = (s) => teachers.find((t) => (t.email || '').toLowerCase() === s.email || (isNoLogin(s) && isNoLogin(t) && sameTeacher(t.name, s.name)))
  const missingFromSchedule = TEACHER_SCHEDULE.filter((s) => !rowOf(s))

  // Classes on the 2026-27 schedule that a listed teacher does not have yet (e.g. the Primary areas added later).
  const newClasses = TEACHER_SCHEDULE.map((s) => {
    const row = rowOf(s)
    return row ? { row, add: s.subjects.filter((k) => !(row.subjects || []).includes(k)) } : null
  }).filter((x) => x?.add.length)

  // year group -> subject key -> [teacher names]; only year groups with enrolled students.
  const coverage = useMemo(() => {
    const groups = [...new Set(students.filter(isEnrolled).map((s) => s.level).filter(Boolean))].sort((a, b) => levelIndex(a) - levelIndex(b))
    return groups.map((g) => {
      const cells = Object.fromEntries(subjects.map((s) => [s.key, activeTeachers.filter((t) => (t.subjects || []).includes(`${s.key}:${g}`)).map((t) => t.name)]))
      // Areas this year group's reports contain (from its template); the rest are left plain, not flagged.
      const template = templateForYearGroup(settings, g)
      const onReport = new Set(template ? areasFor(settings, template, g) : subjects.map((s) => s.key))
      // The homeroom teacher is the one on the Schedule; flag when their Teachers row cannot write the homeroom parts.
      const homeroom = scheduledHomeroom(schedule, g)
      const row = homeroom && activeTeachers.find((t) => sameTeacher(t.name, homeroom))
      const canWrite = !!row && ['*', g].some((x) => (row.homeroom_groups || []).includes(x))
      return { group: g, count: students.filter((s) => isEnrolled(s) && s.level === g).length, cells, onReport, homeroom, linked: !!row, canWrite }
    })
  }, [students, subjects, activeTeachers, schedule, settings])

  // Year groups whose homeroom teacher on the Schedule cannot write the homeroom parts yet.
  const homeroomGaps = useMemo(() => {
    const byRow = new Map()
    const groups = [...new Set((schedule?.classes || []).flatMap((c) => c.yearGroups || []))]
    for (const g of groups) {
      const name = scheduledHomeroom(schedule, g)
      const row = name && activeTeachers.find((t) => sameTeacher(t.name, name))
      if (!row || ['*', g].some((x) => (row.homeroom_groups || []).includes(x))) continue
      if (!byRow.has(row.id)) byRow.set(row.id, { row, add: [] })
      byRow.get(row.id).add.push(g)
    }
    return [...byRow.values()]
  }, [schedule, activeTeachers])

  if (!isHead) return <Empty text="Only the head teacher can manage teachers." />
  if (loading || !settings) return <Spinner />

  // A teacher with no login gets a stand-in for the email ("no-login:chien"), unique on this page and kept once given.
  const noLoginEmail = (t) => {
    const before = teachers.find((x) => x.id === t.id)
    if (t.id && isNoLogin(before)) return before.email
    const taken = new Set(teachers.filter((x) => x.id !== t.id).map((x) => (x.email || '').toLowerCase()))
    const base = noLoginId(t.name)
    let id = base
    for (let n = 2; taken.has(id); n++) id = `${base}-${n}`
    return id
  }
  const save = async (t) => {
    setBusy(true)
    try {
      const noLogin = isNoLogin(t)
      const row = { ...t, email: noLogin ? noLoginEmail(t) : t.email.trim().toLowerCase(), role: noLogin ? 'teacher' : t.role, subjects: [...new Set(t.subjects)].sort() }
      // Only what was changed here: a class another head added meanwhile stays.
      const changed = t.id ? changedFields(row, { ...opened, subjects: [...new Set(opened?.subjects || [])].sort() }) : row
      if (!t.id) await db.teachers.save(row)
      else if (Object.keys(changed).length) await db.teachers.patch(t.id, changed)
      await refresh(); await refreshMe(); setEditing(null)
      toast(`Saved ${t.name}`)
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }
  const remove = async (t) => {
    if (!confirm(`Remove ${t.name} from the teacher list? Their login (if any) stays but loses all report editing rights.`)) return
    try { await db.teachers.remove(t.id); await refresh(); setEditing(null); toast(`Removed ${t.name}`) } catch (e) { toast.error(e.message) }
  }
  const addSchedule = async () => {
    if (!confirm(`Add ${missingFromSchedule.map((s) => s.name).join(', ')} with their 2026-2027 classes?`)) return
    setBusy(true)
    try { await db.teachers.saveMany(missingFromSchedule.map((s) => ({ ...blank(), ...s }))); await refresh(); await refreshMe(); toast(`Added ${missingFromSchedule.length} ${missingFromSchedule.length === 1 ? 'teacher' : 'teachers'}`) }
    catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const addNewClasses = async () => {
    const lines = newClasses.map(({ row, add }) => `${row.name}: ${add.map((k) => { const [s, g] = splitSubjectKey(k); return `${subjName(s)} (${shortLevel(g || '')})` }).join(', ')}`)
    if (!confirm(`Add these classes from the 2026-27 schedule?\n\n${lines.join('\n')}`)) return
    setBusy(true)
    try { const now = await db.teachers.list(); for (const { row, add } of newClasses) await db.teachers.patch(row.id, { subjects: [...new Set([...((now.find((x) => x.id === row.id) || row).subjects || []), ...add])].sort() }); await refresh(); await refreshMe(); toast('Classes added') }
    catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const addHomerooms = async () => {
    const lines = homeroomGaps.map(({ row, add }) => `${row.name}: ${add.join(', ')}`)
    if (!confirm(`Let these homeroom teachers from the Schedule write the homeroom parts of their reports?\n\n${lines.join('\n')}`)) return
    setBusy(true)
    try { const now = await db.teachers.list(); for (const { row, add } of homeroomGaps) await db.teachers.patch(row.id, { homeroom_groups: [...new Set([...((now.find((x) => x.id === row.id) || row).homeroom_groups || []), ...add])] }); await refresh(); await refreshMe(); toast('Homeroom access added') }
    catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Teachers & classes" subtitle="Link each teacher to the learning areas and year groups they teach. They can edit only those parts of progress reports.">
        {!unread.includes('teachers') && missingFromSchedule.length > 0 && <button className="btn-secondary" disabled={busy} onClick={addSchedule}><CalendarPlus size={16} /> Add {missingFromSchedule.length} from 2026-27 schedule</button>}
        {newClasses.length > 0 && <button className="btn-secondary" disabled={busy} onClick={addNewClasses} title="Classes on the schedule that these teachers are not linked to yet"><CalendarPlus size={16} /> Add {newClasses.reduce((n, x) => n + x.add.length, 0)} new {newClasses.reduce((n, x) => n + x.add.length, 0) === 1 ? 'class' : 'classes'} from the schedule</button>}
        {homeroomGaps.length > 0 && <button className="btn-secondary" disabled={busy} onClick={addHomerooms} title="Homeroom teachers on the Schedule who cannot write the homeroom parts of those reports yet"><CalendarPlus size={16} /> Add {homeroomGaps.reduce((n, x) => n + x.add.length, 0)} {homeroomGaps.reduce((n, x) => n + x.add.length, 0) === 1 ? 'homeroom' : 'homerooms'} from the schedule</button>}
        <button className="btn-green" onClick={() => openTeacher(blank())}><Plus size={16} /> Add teacher</button>
      </PageHeader>

      <Card className="!p-0">
        <button type="button" className="flex w-full items-center gap-3 px-5 py-3 text-left" onClick={() => setShowAccess((v) => !v)}>
          <ShieldCheck size={18} className="flex-none text-pra-navy" />
          <span className="flex-1 text-sm"><span className="font-bold text-slate-800">Access levels.</span> <span className="text-slate-500">You are signed in as <b>{ACCESS_ROLES[me?.access]?.label}</b>. Office roles are set on the Supabase account; classes are set here.</span></span>
          {showAccess ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
        </button>
        {showAccess && (
          <div className="grid gap-4 border-t border-slate-100 px-5 py-4 md:grid-cols-2">
            <div className="space-y-2">
              {['super_admin', 'head', 'admin', 'teacher'].map((k) => (
                <div key={k} className="flex gap-3 text-sm">
                  <span className="w-28 flex-none"><Chip tone={ACCESS_ROLES[k].tone}>{ACCESS_ROLES[k].label}</Chip></span>
                  <span className="text-slate-600">{ACCESS_ROLES[k].summary}</span>
                </div>
              ))}
            </div>
            <div>
              <div className="label">Office accounts</div>
              <ul className="space-y-1 text-sm">
                {OFFICE_ACCOUNTS.map((a) => (
                  <li key={a.email} className="flex items-center gap-2"><span className="w-16 font-semibold text-slate-700">{a.name}</span><span className="flex-1 truncate font-mono text-xs text-slate-500">{a.email}</span><Chip tone={ACCESS_ROLES[a.access].tone}>{ACCESS_ROLES[a.access].label}</Chip></li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-slate-400">Created and kept in sync by <code>scripts/create-staff-accounts.mjs</code>.</p>
            </div>
          </div>
        )}
      </Card>

      {unread.includes('teachers') ? <Empty text="The teachers could not be loaded. Check the internet connection. "><button className="font-semibold text-pra-blue" onClick={refresh}>Try again →</button></Empty> : !teachers.length ? <Empty text="No teachers yet. " >{missingFromSchedule.length > 0 && <button className="font-semibold text-pra-blue" onClick={addSchedule}>Add the 2026-27 teachers →</button>}</Empty> : (
        <Card className="!p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/60"><tr><th className="th pl-5">Teacher</th><th className="th"><span className="flex flex-wrap items-center gap-x-3">Teaches <WritingLegend className="font-normal normal-case tracking-normal" /></span></th><th className="th">Homeroom</th><th className="th" /></tr></thead>
            <tbody>
              {[...activeTeachers, ...teachers.filter((t) => t.active === false)].map((t) => {
                const byGroup = {}
                ;(t.subjects || []).forEach((k) => { const [s, g] = splitSubjectKey(k); (byGroup[g || 'any'] ||= []).push(s) })
                return (
                  <tr key={t.id} className={`border-t border-slate-100 align-top hover:bg-slate-50/60 ${t.active === false ? 'opacity-50' : ''}`}>
                    <td className="td pl-5">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={t.name} size={32} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 whitespace-nowrap font-semibold text-slate-800">{t.title} {t.name}{t.role === 'head' && <Chip tone="navy">Head</Chip>}</div>
                          {hasLogin(t)
                            ? <div className="truncate font-mono text-xs text-slate-500">{t.email}</div>
                            : <div className="text-xs text-slate-500" title="Named on reports for the classes ticked here. Nobody signs in as this teacher: a head teacher writes these parts.">No login · a head teacher writes these parts</div>}
                        </div>
                      </div>
                    </td>
                    <td className="td">
                      {t.role === 'head' && <div className="mb-1 text-xs font-semibold text-green-700">Can edit every report</div>}
                      <div className="flex flex-wrap gap-1">
                        {Object.entries(byGroup).sort((a, b) => levelIndex(a[0]) - levelIndex(b[0])).map(([g, subs]) => (
                          <span key={g} className="inline-flex items-center overflow-hidden rounded-full border border-sky-200 text-xs">
                            <span className="bg-sky-100 px-2 py-0.5 font-bold text-sky-800">{g === 'any' ? 'Any year' : shortLevel(g)}</span>
                            <span className="flex flex-wrap items-center gap-x-2 px-2 py-0.5 text-slate-700">
                              {[...subs].sort((a, b) => writingOrder(settings, a, g) - writingOrder(settings, b, g)).map((k) => (
                                <span key={k} className="inline-flex items-center gap-0.5 whitespace-nowrap">{subjName(k)} <WritingTags settings={settings} subjectKey={k} yearGroup={g} compact size={11} /></span>
                              ))}
                            </span>
                          </span>
                        ))}
                        {!(t.subjects || []).length && t.role !== 'head' && <span className="text-xs text-slate-400">No learning areas</span>}
                      </div>
                    </td>
                    <td className="td whitespace-nowrap">{(t.homeroom_groups || []).length ? <span className="text-xs font-semibold text-amber-800">{t.homeroom_groups.map((g) => (g === '*' ? 'All' : g)).join(', ')}</span> : <span className="text-xs text-slate-300">—</span>}</td>
                    <td className="td whitespace-nowrap pr-4 text-right">
                      {dbMode === 'local' && hasLogin(t) && <button className="btn-ghost px-2" title={`Preview the app as ${t.name}`} onClick={() => setViewAs(t.email)}><Eye size={16} /></button>}
                      <button className="btn-ghost px-2" aria-label={`Edit ${t.name}`} onClick={() => openTeacher({ ...blank(), ...t })}><Pencil size={16} /></button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Card>
      )}

      {coverage.length > 0 && (
        <Card title="Who teaches what" subtitle={<>Year groups with enrolled students. Homeroom teachers come from the Schedule. Amber cells are on that year group's reports but have no teacher linked yet, so only the head teacher can write that part. Grey names are linked to an area those reports do not have. <WritingLegend className="mt-0.5" /></>} className="!p-0 [&>div:first-child]:px-5 [&>div:first-child]:pt-4">
          <div className="overflow-x-auto pb-2">
            <table className="w-full text-xs">
              <thead><tr className="border-b border-slate-100">
                <th className="th pl-5">Year group</th>
                <th className="th">Homeroom</th>
                {/* Long names ("Intensive English in Presentation & Play") wrap rather than widen the grid. */}
                {subjects.map((s) => <th key={s.key} className="th min-w-[5.5rem] max-w-[9rem] align-bottom">{s.name}<span className="block"><WritingTags settings={settings} subjectKey={s.key} compact /></span></th>)}
              </tr></thead>
              <tbody>
                {coverage.map((row) => (
                  <tr key={row.group} className="border-t border-slate-100">
                    <td className="td whitespace-nowrap pl-5 font-semibold text-slate-700">{row.group} <span className="font-normal text-slate-400">· {row.count}</span></td>
                    <td className={`td whitespace-nowrap ${row.canWrite ? 'text-slate-700' : 'bg-amber-50/70 text-amber-600'}`}>
                      {row.homeroom || '—'}
                      {row.homeroom && !row.canWrite && <span className="text-amber-700/70"> · {row.linked ? 'no homeroom access' : 'not on this page'}</span>}
                    </td>
                    {subjects.map((s) => {
                      const names = row.cells[s.key]
                      if (!row.onReport.has(s.key)) return <td key={s.key} className="td whitespace-nowrap text-slate-300">{names.join(', ')}</td>
                      return <td key={s.key} className={`td whitespace-nowrap ${names.length ? 'text-slate-700' : 'bg-amber-50/70 text-amber-500'}`}>{names.join(', ') || '—'}</td>
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {editing && (
        <Modal open onClose={askClose} title={editing.id ? `${editing.title} ${editing.name}` : 'Add teacher'} subtitle={isNoLogin(editing) ? 'No login' : editing.email} wide
          footer={(<>
            {editing.id && <button type="button" className="btn-ghost mr-auto text-red-600 hover:bg-red-50" onClick={() => remove(editing)}><Trash2 size={16} /> Remove</button>}
            <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
            <button type="submit" form="teacher-form" className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save teacher'}</button>
          </>)}>
          <TeacherForm value={editing} onChange={setEditing} settings={settings} students={students} onSave={() => save(editing)} />
        </Modal>
      )}
    </div>
  )
}

function TeacherForm({ value: t, onChange, settings, students, onSave }) {
  const set = (k) => (v) => onChange({ ...t, [k]: v })
  const { L } = useL()
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState('')
  const [signupBusy, setSignupBusy] = useState(false)
  const [allGroups, setAllGroups] = useState(false)
  const has = (k) => (t.subjects || []).includes(k)
  const toggleKey = (k) => onChange({ ...t, subjects: has(k) ? t.subjects.filter((x) => x !== k) : [...(t.subjects || []), k] })
  const toggleHomeroom = (g) => onChange({ ...t, homeroom_groups: (t.homeroom_groups || []).includes(g) ? t.homeroom_groups.filter((x) => x !== g) : [...(t.homeroom_groups || []), g] })

  // Year groups with enrolled students first; the rest on request.
  const enrolled = new Set(students.filter(isEnrolled).map((s) => s.level))
  const assigned = new Set((t.subjects || []).map((k) => splitSubjectKey(k)[1]).concat(t.homeroom_groups || []))
  const groups = LEVELS.filter((g) => allGroups || enrolled.has(g) || assigned.has(g))
  const legacyKeys = (t.subjects || []).filter((k) => !k.includes(':'))
  // No login: named on reports, but nobody signs in as them (Mr. Chiến). The email becomes a stand-in when saved.
  const noLogin = isNoLogin(t)
  const setNoLogin = (on) => onChange({ ...t, email: on ? noLoginId(t.name) : '', role: on ? 'teacher' : t.role })

  const makeLogin = async () => {
    if (!t.email.includes('@') || pw.length < 6) { setMsg(L('Enter the email above and a temporary password of at least 6 characters.', 'Hãy nhập email ở trên và mật khẩu tạm có ít nhất 6 ký tự.')); return }
    setSignupBusy(true); setMsg('')
    let out
    try { out = await createLogin({ email: t.email, password: pw, name: t.name }) } catch (e) { out = { result: 'failed', error: e.message } }
    setMsg(loginSays(out, t, L))
    if (['made', 'confirm', 'exists'].includes(out.result)) setPw('')
    setSignupBusy(false)
  }

  return (
    <form id="teacher-form" onSubmit={(e) => { e.preventDefault(); onSave() }} className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-6">
        <Field label="Title"><Select value={t.title} onChange={set('title')} options={['Mr.', 'Ms.', 'Mrs.', 'Dr.', ''].map((x) => ({ value: x, label: x || '—' }))} /></Field>
        <Field label="Name" className="sm:col-span-2"><TextInput value={t.name} onChange={set('name')} required placeholder="Alex" /></Field>
        {noLogin ? (
          <Field label="Sign-in email" className="sm:col-span-3">
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-600">No login. A head teacher writes these parts.</div>
          </Field>
        ) : <Field label="Sign-in email" className="sm:col-span-3"><TextInput type="email" value={t.email} onChange={set('email')} required placeholder="name@pra.edu.vn" /></Field>}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        {!noLogin && <Checkbox checked={t.role === 'head'} onChange={(on) => set('role')(on ? 'head' : 'teacher')} label="Head teacher (can edit every report)" />}
        <Checkbox checked={t.active !== false} onChange={set('active')} label="Active" />
        <Checkbox checked={noLogin} onChange={setNoLogin} label="No login (named on reports only)" />
      </div>
      {noLogin && <p className="-mt-3 text-xs text-slate-500">For a teacher who does not use The Current. Their name prints on reports for the classes ticked below, and a head teacher writes those comments for them. Nobody can sign in as this teacher.</p>}

      <>
        <div>
          <div className="mb-1 flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="label !mb-0">Learning areas they teach</div>
              <p className="text-xs text-slate-500">
                {t.role === 'head'
                  ? 'Head teachers can edit every report anyway. Tick the classes they actually teach so they are named as the teacher on new reports and appear in "Who teaches what".'
                  : noLogin
                    ? 'Tick each learning area in each year group they teach. They are named as the teacher on those parts of the reports.'
                    : 'Tick each learning area in each year group. Only those sections of a report open for editing.'}
              </p>
            </div>
            <Checkbox checked={allGroups} onChange={setAllGroups} label="Show every year group" className="text-xs" />
          </div>
          {legacyKeys.length > 0 && <p className="mb-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Old assignments without a year group ({legacyKeys.join(', ')}) no longer grant access. Tick the year groups below, then save.</p>}
          <WritingLegend className="mb-1.5" />
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-xs">
              <thead className="bg-slate-50"><tr>
                <th className="th pl-3">Learning area</th>
                {groups.map((g) => <th key={g} className="th !pr-1 text-center" title={g}>{shortLevel(g)}</th>)}
              </tr></thead>
              <tbody>
                {settings.subjects.map((s) => (
                  <tr key={s.key} className="border-t border-slate-100">
                    <td className="whitespace-nowrap py-1.5 pl-3 pr-3 font-semibold text-slate-700">{s.name} <WritingTags settings={settings} subjectKey={s.key} compact className="ml-1" /></td>
                    {groups.map((g) => {
                      const k = `${s.key}:${g}`
                      return (
                        <td key={g} className="px-0.5 py-1 text-center">
                          <button type="button" onClick={() => toggleKey(k)} aria-pressed={has(k)} title={`${s.name}, ${g}`}
                            className={`h-7 w-8 rounded-md text-[11px] font-bold transition-colors ${has(k) ? 'bg-sky-500 text-white shadow-sm' : 'bg-slate-100 text-slate-300 hover:bg-sky-100 hover:text-sky-600'}`}>
                            {has(k) ? '✓' : shortLevel(g)}
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                ))}
                <tr className="border-t-2 border-slate-200 bg-amber-50/40">
                  <td className="whitespace-nowrap py-1.5 pl-3 pr-3 font-semibold text-amber-900">Homeroom <span className="font-normal text-amber-700/70">· overview, skills, note</span></td>
                  {groups.map((g) => {
                    const on = (t.homeroom_groups || []).includes(g)
                    return (
                      <td key={g} className="px-0.5 py-1 text-center">
                        <button type="button" onClick={() => toggleHomeroom(g)} aria-pressed={on} title={`Homeroom ${g}`}
                          className={`h-7 w-8 rounded-md text-[11px] font-bold transition-colors ${on ? 'bg-amber-500 text-white shadow-sm' : 'bg-slate-100 text-slate-300 hover:bg-amber-100 hover:text-amber-700'}`}>
                          {on ? '✓' : shortLevel(g)}
                        </button>
                      </td>
                    )
                  })}
                </tr>
              </tbody>
            </table>
          </div>
          <div className="mt-2"><Checkbox checked={(t.homeroom_groups || []).includes('*')} onChange={() => toggleHomeroom('*')} label="Homeroom for all year groups" className="text-xs" /></div>
        </div>
      </>

      {!noLogin && <details className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <summary className="flex cursor-pointer items-center gap-2 text-sm font-bold text-slate-700"><KeyRound size={16} /> Create a login for this teacher</summary>
        <p className="mb-2 mt-2 text-xs text-slate-500">{L('For a teacher who has no login yet. Save the teacher first. Give them the temporary password in person.', 'Dành cho giáo viên chưa có tài khoản. Hãy lưu giáo viên trước (Save teacher). Đưa mật khẩu tạm trực tiếp cho giáo viên.')} {dbMode === 'local' && 'Not available in offline mode.'}</p>
        <div className="flex flex-wrap items-end gap-2">
          <Field label="Temporary password" className="min-w-[220px]"><TextInput type="text" value={pw} onChange={setPw} autoComplete="new-password" placeholder="at least 6 characters" /></Field>
          <button type="button" className="btn-secondary" disabled={signupBusy || dbMode === 'local'} onClick={makeLogin}>Create login</button>
        </div>
        {msg && <p className="mt-2 text-xs text-slate-700">{msg}</p>}
      </details>}
    </form>
  )
}
