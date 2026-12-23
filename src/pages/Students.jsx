import { useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { UserPlus, Users, ClipboardList, ChevronUp, ChevronDown, MoreHorizontal, BadgeCheck, Mail, Phone, Pencil, AlertTriangle, IdCard, FileSpreadsheet, Printer, Copy, Utensils, FolderOpen, Footprints } from 'lucide-react'
import { db, isDuplicate } from '../lib/db'
import { exportStudentList } from '../lib/exportExcel'
import { useT } from '../lib/i18n'
import { useData } from '../lib/DataContext'
import { useAuth } from '../lib/AuthContext'
import { useToast } from '../lib/toast'
import { LEVELS, PROGRAMS } from '../lib/fees'
import { photoSrc } from '../lib/report/photo'
import { proposeFamilies, familyNameFor, looksVietnamese, emailsOf } from '../lib/families'
import { foldName } from '../lib/names'
import { TRIAL_FROM_STAGES } from '../lib/leads'
import { normalizeCode, needsCodeUpdate, nextStudentCode } from '../lib/studentIds'
import { Card, Checkbox, Empty, Spinner, Avatar, Segmented, SearchInput, PageHeader, Menu } from '../components/ui'
import StudentModal from '../components/students/StudentModal'
import FamilyModal from '../components/students/FamilyModal'
import DriveDocsModal from '../components/students/DriveDocsModal'
import { blankStudent, ageOf, blankFamily, contactsOf, familyMissingContact, isEnrolled, isPending, isPast, statusOf, familyStatus, partialFrom, endDateOf, startsLater, changedFields } from '../lib/studentRecords'
import { finishingThisQuarter, dayText } from '../lib/studentDates'
import { programInfo, programReason } from '../lib/program'
import { isTrial, trialOf, trialLine, trialShort, nextSchoolDay, trialNote, trialMailState } from '../lib/trial'
import { flagDaysOf, useTrialTemplate } from '../lib/trialMail'
import { TrialMailChip } from '../components/students/TrialEmail'
import { todayIso } from '../lib/attendanceSummary'
import { withOpenSteps, startedBy, parentEmails } from '../lib/onboarding'
import { emailIssues } from '../lib/emailCheck'
import { useOnboardingSources } from '../lib/useOnboardingSources'

const norm = (s) => (s || '').replace(/\s+/g, ' ').trim().toLowerCase()
// For the search box: "tran" finds Trần.
const fold = (s) => foldName(norm(s))
const levelIndex = (l) => { const i = LEVELS.indexOf(l); return i < 0 ? 99 : i }
// Sorts S0007 before S0120, and BLE / missing IDs after the S numbers.
const codeKey = (c) => { const m = normalizeCode(c).match(/^([A-Z]+)(\d+)$/); return m ? `${m[1] === 'S' ? 0 : 1}${m[1]}${m[2].padStart(6, '0')}` : `9${c || ''}` }

// Meals at PRA on the list: Yes / No, marked with one click; amber while nobody has answered.
function MealsMark({ value, onChange, disabled, t }) {
  const known = value === true || value === false
  if (!onChange) {
    return known ? <span className={`chip ${value ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-600'}`}>{value && <Utensils size={11} className="mr-0.5" />}{t(value ? 'mealsYes' : 'mealsNo')}</span>
      : <span className="text-xs text-slate-300">—</span>
  }
  const option = (v) => {
    const on = value === v
    const tone = on ? (v ? 'bg-green-600 text-white' : 'bg-slate-500 text-white') : 'bg-white text-slate-400 hover:bg-slate-50 hover:text-slate-700'
    return (
      <button type="button" disabled={disabled} aria-pressed={on} onClick={() => !on && onChange(v)}
        className={`inline-flex items-center gap-0.5 px-2 py-0.5 text-xs font-semibold transition-colors disabled:opacity-60 ${tone}`}>
        {v && <Utensils size={11} />}{t(v ? 'mealsYes' : 'mealsNo')}
      </button>
    )
  }
  return (
    <span className={`inline-flex overflow-hidden rounded-full border ${known ? 'border-slate-200' : 'border-amber-300'}`} title={known ? t('mealsAtPra') : t('mealsUnknown')}>
      {option(true)}{option(false)}
    </span>
  )
}

function SortTh({ col, sort, onSort, children, className = '' }) {
  const active = sort.col === col
  return (
    <th className={`th ${className}`} aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className="group inline-flex items-center gap-0.5 uppercase hover:text-slate-800" onClick={() => onSort(col)}>
        {children}
        {active ? (sort.dir === 'asc' ? <ChevronUp size={13} /> : <ChevronDown size={13} />) : <ChevronUp size={13} className="opacity-0 group-hover:opacity-40" />}
      </button>
    </th>
  )
}

export default function Students() {
  const { t, lang } = useT()
  const toast = useToast()
  const { loading, students, families, fees, calendar, teachers, refresh } = useData()
  const { isOffice, me } = useAuth()
  const canEdit = isOffice
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'families' ? 'families' : 'students'
  const setTab = (v) => setParams(v === 'families' ? { tab: v } : {}, { replace: true })
  // Invoices, enrollment forms and leads, for the new-student checklist (office accounts).
  const sources = useOnboardingSources(canEdit)
  // How many days before a trial its email chip turns amber (Office > Emails > Trial day), as on Home.
  const flagDays = flagDaysOf(useTrialTemplate(canEdit))

  const [q, setQ] = useState('')
  // Home's "new students with steps to finish" opens this page as /students?steps=1: pending and enrolled together.
  const [steps, setSteps] = useState(() => params.get('steps') === '1')
  const [status, setStatus] = useState(() => (params.get('steps') === '1' ? 'all' : params.get('trial') === '1' ? 'pending' : 'active'))
  const [level, setLevel] = useState('')
  const [program, setProgram] = useState('')
  const [noFamily, setNoFamily] = useState(false)
  // Home's "finishing this quarter" opens this page as /students?ending=1.
  const [ending, setEnding] = useState(() => params.get('ending') === '1')
  const [missingContact, setMissingContact] = useState(false)
  // Students still to be answered for meals at PRA (blank until someone says), with Yes/No on each row.
  const [noMeals, setNoMeals] = useState(false)
  // Trial students (lib/trial.js); Home's trial card opens this page as /students?trial=1.
  const [trialOnly, setTrialOnly] = useState(() => params.get('trial') === '1')
  const [sort, setSort] = useState({ col: 'level', dir: 'asc' })
  const [editing, setEditing] = useState(null)
  const [focusTrial, setFocusTrial] = useState(false) // opened with Make trial: the window scrolls to the trial days
  const [editingFam, setEditingFam] = useState(null)
  const [docsOpen, setDocsOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const rosterInput = useRef(null)

  // A link from another page (an enrollment form) opens one student: /students?student=<id>.
  const wanted = params.get('student')
  const linked = useMemo(() => { const s = wanted ? students.find((x) => x.id === wanted) : null; return s ? { ...blankStudent(), ...s } : null }, [wanted, students])
  const shown = editing || linked
  const newFamily = useRef(null) // a family made for a student whose own save then failed: used again, not made twice
  const closeStudent = () => { newFamily.current = null; setEditing(null); setFocusTrial(false); if (wanted) setParams({}, { replace: true }) }

  const famById = useMemo(() => Object.fromEntries(families.map((f) => [f.id, f])), [families])
  const kidsByFamily = useMemo(() => {
    const m = {}
    students.forEach((s) => { if (s.family_id) (m[s.family_id] ||= []).push(s) })
    return m
  }, [students])
  // Yes first, then No, then not answered: the order the Meals column sorts in.
  const mealsRank = (s) => (s.meals === true ? 0 : s.meals === false ? 1 : 2)
  const programName = (id) => { const p = PROGRAMS.find((x) => x.id === id); return p ? (lang === 'vi' ? p.vi : p.en).replace(/ Program$| Pathway$/, '') : id }
  // Regular or Global as the dates give it (lib/program.js): the column, the filter and the sort use it.
  const programs = useMemo(() => new Map(students.map((s) => [s.id, programInfo(s, calendar)])), [students, calendar])
  const programOfRow = (s) => programs.get(s.id)?.program || s.program

  const counts = useMemo(() => ({
    active: students.filter(isEnrolled).length,
    pending: students.filter(isPending).length,
    past: students.filter(isPast).length,
  }), [students])
  const famCounts = useMemo(() => {
    const c = { active: 0, pending: 0, past: 0 }
    families.forEach((f) => { c[familyStatus(kidsByFamily[f.id])]++ })
    return c
  }, [families, kidsByFamily])
  // Enrolled students expected to finish by the end of this quarter (lib/studentDates.js).
  const finishing = useMemo(() => finishingThisQuarter(students, calendar), [students, calendar])
  const finishingIds = useMemo(() => new Set(finishing.students.map((s) => s.id)), [finishing])
  const toggleEnding = (on) => { setEnding(on); if (!on && params.get('ending')) setParams(Object.fromEntries([...params].filter(([k]) => k !== 'ending')), { replace: true }) }
  // New students with steps still open on their checklist (lib/onboarding.js).
  const checklistCtx = useMemo(() => ({ students, families, invoices: sources.invoices, enrollments: sources.enrollments, leads: sources.leads, loaded: sources.loaded, teachers, schoolYear: fees?.schoolYear }),
    [students, families, sources.invoices, sources.enrollments, sources.leads, sources.loaded, teachers, fees?.schoolYear])
  const openSteps = useMemo(() => (canEdit ? new Map(withOpenSteps(students, checklistCtx).map((x) => [x.s.id, x.r.open])) : new Map()), [canEdit, students, checklistCtx])
  const toggleSteps = (on) => {
    setSteps(on)
    if (on) setStatus('all')
    if (!on && params.get('steps')) setParams(Object.fromEntries([...params].filter(([k]) => k !== 'steps')), { replace: true })
  }
  const reloadAll = async () => { await refresh(); await sources.reload() }
  const toConvert = useMemo(() => students.filter(needsCodeUpdate), [students])
  const withoutId = useMemo(() => students.filter((s) => !isPast(s) && !s.student_code), [students])
  const mealsOpen = useMemo(() => students.filter((s) => !isPast(s) && s.meals == null).length, [students])
  const trialCount = useMemo(() => students.filter(isTrial).length, [students])
  // Trial students are Pending, so the filter opens the Pending tab.
  const toggleTrial = (on) => {
    setTrialOnly(on)
    if (on && status !== 'all') setStatus('pending')
    if (!on && params.get('trial')) setParams(Object.fromEntries([...params].filter(([k]) => k !== 'trial')), { replace: true })
  }

  // The 'past' tab is the 'inactive' status; the other two match it by name.
  const inStatus = (s) => status === 'all' || statusOf(s) === (status === 'past' ? 'inactive' : status)
  const rows = useMemo(() => {
    const needle = fold(q)
    const list = students
      .filter(inStatus)
      .filter((s) => !level || s.level === level)
      .filter((s) => !program || programOfRow(s) === program)
      .filter((s) => !noFamily || !s.family_id)
      .filter((s) => !ending || finishingIds.has(s.id))
      .filter((s) => !steps || openSteps.has(s.id))
      .filter((s) => !noMeals || s.meals == null)
      .filter((s) => !trialOnly || isTrial(s))
      .filter((s) => !needle || fold(`${s.full_name} ${s.nickname} ${famById[s.family_id]?.name || ''} ${s.level} ${s.student_code} ${normalizeCode(s.student_code)} ${s.class_group}`).includes(needle))
    const dir = sort.dir === 'asc' ? 1 : -1
    const byName = (a, b) => (a.full_name || '').localeCompare(b.full_name || '')
    const cmp = {
      code: (a, b) => codeKey(a.student_code).localeCompare(codeKey(b.student_code)),
      name: byName,
      level: (a, b) => levelIndex(a.level) - levelIndex(b.level) || byName(a, b),
      age: (a, b) => (b.dob || '9999').localeCompare(a.dob || '9999'),
      program: (a, b) => (programOfRow(a) || '').localeCompare(programOfRow(b) || '') || byName(a, b),
      family: (a, b) => (famById[a.family_id]?.name || '~').localeCompare(famById[b.family_id]?.name || '~') || byName(a, b),
      meals: (a, b) => mealsRank(a) - mealsRank(b) || byName(a, b),
    }[sort.col] || byName
    return [...list].sort((a, b) => cmp(a, b) * dir)
  }, [students, q, status, level, program, noFamily, ending, finishingIds, steps, openSteps, noMeals, trialOnly, famById, sort, programs]) // eslint-disable-line react-hooks/exhaustive-deps

  const famRows = useMemo(() => {
    const needle = fold(q)
    return families
      .filter((f) => status === 'all' || familyStatus(kidsByFamily[f.id]) === status)
      .filter((f) => !missingContact || familyMissingContact(f, kidsByFamily[f.id]))
      .filter((f) => !needle || fold(`${f.name} ${f.email} ${f.phone} ${(kidsByFamily[f.id] || []).map((k) => `${k.full_name} ${k.nickname} ${k.student_code}`).join(' ')} ${contactsOf(f, kidsByFamily[f.id]).map((c) => c.name).join(' ')}`).includes(needle))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [families, kidsByFamily, q, status, missingContact])

  const filtersOn = !!(q || level || program || noFamily || ending || steps || missingContact || noMeals || trialOnly)
  const clearFilters = () => { setQ(''); setLevel(''); setProgram(''); setNoFamily(false); toggleEnding(false); toggleSteps(false); setMissingContact(false); setNoMeals(false); toggleTrial(false) }
  const onSort = (col) => setSort((s) => (s.col === col ? { col, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { col, dir: 'asc' }))

  const run = async (fn) => {
    setBusy(true)
    try { await fn() } catch (e) { toast.error(e.message || String(e)) } finally { setBusy(false) }
  }

  // ---- students ----
  // Changes to a student are written field by field. This page's copy of the list can be hours
  // old, and saving a whole row from it would undo what a colleague changed in the meantime.
  const patchStudents = async (changes) => { for (const [id, fields] of changes) await db.students.patch(id, fields) }

  // `opened` is the row as it was when the window opened: only what was changed since is written (changedFields).
  const saveStudent = async (s, opened) => {
    try {
      let familyId = s.family_id || null
      if (familyId === '__new') {
        newFamily.current ||= (await db.families.save({ name: familyNameFor([s]), email: emailsOf(s).join(', '), phone: s.parent_phone || '', language: looksVietnamese([s]) ? 'vi' : 'en', notes: '', contacts: [] })).id
        familyId = newFamily.current
      }
      const row = { ...s, family_id: familyId, dob: s.dob || null }
      const orig = s.id ? opened || students.find((x) => x.id === s.id) : null
      // A student added here starts the new-student checklist (lib/onboarding.js).
      if (!orig && !row.onboarding) row.onboarding = startedBy(me?.email)
      if (!orig) await db.students.save(row)
      else { const fields = changedFields(row, orig); if (Object.keys(fields).length) await db.students.patch(orig.id, fields) }
      // The lead follows the student: when this save makes them enrolled, the family on the Leads
      // list becomes Enrolled too. Only then: a later save of an enrolled student leaves the lead
      // as the office set it. The lead is read here, not taken from the page's list, which may not
      // have loaded yet. The student is saved either way; a lead that could not be read or changed
      // is said. A lead that no longer exists needs nothing.
      const becameActive = statusOf(row) === 'active' && (!orig || statusOf(orig) !== 'active')
      // And when this save books trial days on a Pending student (lib/trial.js), a lead still at
      // an earlier stage becomes Trial (TRIAL_FROM_STAGES). A lead at Trial, Enrolled or Lost is
      // left as it is (Bowen, 24 Nov 2026: the lead says Trial while the child is trialling).
      const trialBooked = !becameActive && isTrial(row) && trialOf(row).from !== (orig && isTrial(orig) ? trialOf(orig).from : '')
      let lead = null
      let leadError = null
      if ((becameActive || trialBooked) && row.lead_id) {
        try {
          lead = await db.leads.get(row.lead_id)
          if (lead && becameActive && (lead.stage !== 'enrolled' || lead.archived)) await db.leads.patch(lead.id, { stage: 'enrolled', archived: false, updated_by: me?.email || null })
          if (lead && trialBooked && TRIAL_FROM_STAGES.includes(lead.stage)) await db.leads.patch(lead.id, { stage: 'trial', archived: false, updated_by: me?.email || null })
        } catch (e) { leadError = e }
      }
      newFamily.current = null
      await refresh()
      if (canEdit) sources.reload()
      closeStudent()
      toast(t('studentSaved', { name: s.nickname || s.full_name }))
      if (leadError) {
        const error = leadError.message || String(leadError)
        const key = trialBooked ? ['leadTrialFailed', 'leadTrialUnread'] : ['leadEnrolledFailed', 'leadEnrolledUnread']
        toast.error(lead ? t(key[0], { name: lead.family, error }) : t(key[1], { name: s.nickname || s.full_name, error }))
      }
    } catch (e) {
      // A colleague's new student took this ID first: with the list read again the form says whose it is, and Next free ID gives a free one.
      if (isDuplicate(e)) { await refresh(); toast.error(`${s.student_code || 'ID'}: ${t('idTaken', { name: lang === 'vi' ? 'học viên khác' : 'another student' })}`); return }
      toast.error(/trial_note/.test(e.message || '') ? t('trialNoteSetup') : /trial_(from|to)/.test(e.message || '') ? t('trialSetup') :/partial_from/.test(e.message || '') ? t('partialDaySetup') : /end_date/.test(e.message || '') ? t('endDateSetup') : /'meals'/.test(e.message || '') ? t('mealsSetup') : e.message)
    }
  }
  const removeStudent = async (s) => {
    if (!confirm(t('confirmDeleteStudent', { name: s.full_name }))) return
    await run(async () => { await db.students.remove(s.id); await refresh(); closeStudent(); toast(t('deletedName', { name: s.full_name })) })
  }
  const setMeals = (s, meals) => run(async () => {
    try { await db.students.patch(s.id, { meals }) } catch (e) { throw /'meals'/.test(e.message || '') ? new Error(t('mealsSetup')) : e }
    await refresh()
  })
  const assignFamily = (s, familyId) => run(async () => {
    let fid = familyId || null
    if (familyId === '__new') {
      const fam = await db.families.save({ name: familyNameFor([s]), email: emailsOf(s).join(', '), phone: s.parent_phone || '', language: looksVietnamese([s]) ? 'vi' : 'en', notes: '', contacts: [] })
      fid = fam.id
    }
    await db.students.patch(s.id, { family_id: fid })
    await refresh()
  })
  const convertCodes = () => run(async () => {
    // Skips a student whose new ID another student already has (shown as a duplicate in the form).
    const taken = new Set(students.map((s) => s.student_code))
    const rows = toConvert.map((s) => ({ ...s, student_code: normalizeCode(s.student_code) })).filter((s) => !taken.has(s.student_code))
    await patchStudents(rows.map((s) => [s.id, { student_code: s.student_code }]))
    await refresh()
    toast(t('idsConverted', { n: rows.length }))
  })
  const assignMissingIds = () => run(async () => {
    const pool = [...students]
    const rows = [...withoutId].sort((a, b) => levelIndex(a.level) - levelIndex(b.level) || a.full_name.localeCompare(b.full_name)).map((s) => {
      const row = { ...s, student_code: nextStudentCode(pool) }
      pool.push(row)
      return row
    })
    await patchStudents(rows.map((s) => [s.id, { student_code: s.student_code }]))
    await refresh()
    toast(t('idsAssigned', { n: rows.length }))
  })
  // Adds students from the office roster file that are not here yet (matched by
  // student ID, then by full name) and fills in blank details. The file is
  // private/roster.json on the office computer (scripts/build_roster.py writes it
  // from the student workbook). It is read in this browser only: children's
  // details never become part of the public site.
  const loadRoster = async (file) => {
    let roster
    try {
      roster = JSON.parse(await file.text())
      if (!Array.isArray(roster) || !roster.length || !roster.every((r) => r && typeof r.full_name === 'string' && r.full_name.trim())) throw new Error()
    } catch { toast.error(t('rosterFileBad')); return }
    const out = [], changes = []
    let added = 0, updated = 0
    for (const r of roster) {
      const code = normalizeCode(r.student_code)
      const existing = students.find((s) => (code && normalizeCode(s.student_code) === code) || norm(s.full_name) === norm(r.full_name))
      // The roster is the office's list of students already in class, so these
      // come in active rather than pending.
      if (!existing) { out.push({ ...blankStudent(), ...r, student_code: code, is_new: false, q4_full: false, status: 'active' }); added++; continue }
      const patch = {}
      // Not `active`: a Pending or Past student in the file would come back as Enrolled.
      for (const [k, v] of Object.entries(r)) if (v && !existing[k] && k !== 'active') patch[k] = k === 'student_code' ? code : v
      // An earlier roster had these two a column out: emails under address, the address under phone.
      if ((existing.address || '').includes('@')) patch.address = r.address
      const bare = (v) => norm(v).replace(/[^\p{L}\p{N}]+/gu, '')
      if (existing.parent_phone && bare(existing.parent_phone) === bare(r.address)) patch.parent_phone = r.parent_phone
      if (Object.keys(patch).length) { changes.push([existing.id, patch]); updated++ }
    }
    if (!out.length && !changes.length) { toast.info(t('rosterUpToDate')); return }
    if (!confirm(t('rosterConfirm', { added, updated }))) return
    run(async () => { await db.students.saveMany(out); await patchStudents(changes); await refresh(); toast(t('rosterDone', { added, updated })) })
  }
  const buildFamilies = () => {
    const { create, attach } = proposeFamilies(students, families)
    if (!create.length && !attach.length) { toast.info(t('buildFamiliesNone')); return }
    const lines = [...create.map((c) => `• ${c.name} (${c.language.toUpperCase()}): ${c.names.join(', ')}`), ...attach.map((a) => `• → ${a.familyName}: ${a.names.join(', ')}`)]
    if (!confirm(`${t('buildFamiliesConfirm')}\n\n${lines.join('\n')}`)) return
    run(async () => {
      const updates = []
      for (const c of create) {
        const fam = await db.families.save({ name: c.name, email: c.email, phone: c.phone, language: c.language, notes: '', contacts: [] })
        c.studentIds.forEach((id) => updates.push([id, { family_id: fam.id }]))
      }
      attach.forEach((a) => a.studentIds.forEach((id) => updates.push([id, { family_id: a.familyId }])))
      await patchStudents(updates)
      await refresh()
      toast(t('familiesBuilt'))
    })
  }

  // The students listed right now (status tab, filters, search and sort) as an Excel file.
  const exportList = () => run(async () => {
    const label = [status === 'all' ? 'All students' : status === 'active' ? 'Enrolled' : status === 'pending' ? 'Pending' : 'Past', level, program && programName(program), ending && 'Finishing this quarter', trialOnly && 'Trial students'].filter(Boolean).join(' · ')
    await exportStudentList({ list: rows, students, families, label, schoolYear: fees?.schoolYear, calendar })
    toast(t('exportStudentListDone', { n: rows.length }))
  })

  // The parent addresses of the students listed now, for a class email or a mailing list, taken
  // from the records rather than from memory. Past students are left out unless the Past tab is open.
  const copyParentEmails = async () => {
    const kids = rows.filter((s) => status === 'past' || !isPast(s))
    const list = [...new Set(kids.flatMap((s) => parentEmails(s, famById[s.family_id], students)))]
    if (!list.length) { toast.info(t('copyEmailsNone')); return }
    const text = list.join(', ')
    try { await navigator.clipboard.writeText(text) } catch {
      const area = Object.assign(document.createElement('textarea'), { value: text })
      area.style.position = 'fixed'; area.style.opacity = '0'
      document.body.appendChild(area); area.select()
      try { document.execCommand('copy') } finally { area.remove() }
    }
    const slips = emailIssues(text).slips
    toast(t('copyEmailsDone', { n: list.length, kids: kids.length }))
    // A likely slip, named so someone can look: not an error, the addresses were copied as they are.
    if (slips.length) toast.info(t('copyEmailsSlips', { list: slips.map((x) => `${x.email} → ${x.suggestion}`).join(', ') }))
  }

  // ---- families ----
  const saveFamily = async (f) => {
    try {
      // As for a student: only what was changed in the window (`editingFam` is the family as it opened).
      if (!f.id) await db.families.save(f)
      else { const fields = changedFields(f, editingFam); if (Object.keys(fields).length) await db.families.patch(f.id, fields) }
      await refresh(); setEditingFam(null); toast(t('familySaved', { name: f.name }))
    } catch (e) { toast.error(e.message) }
  }
  const removeFamily = async (f) => {
    if (!confirm(t('confirmDeleteFamily', { name: f.name }))) return
    await run(async () => {
      const kids = kidsByFamily[f.id] || []
      await patchStudents(kids.map((k) => [k.id, { family_id: null }]))
      await db.families.remove(f.id); await refresh(); setEditingFam(null); toast(t('deletedName', { name: f.name }))
    })
  }

  if (loading) return <Spinner />

  const familyOptions = [
    { value: '', label: `— ${t('noFamily')} —` },
    { value: '__new', label: t('newFamilyOption') },
    ...[...families].sort((a, b) => a.name.localeCompare(b.name)).map((f) => ({ value: f.id, label: f.name })),
  ]
  const levelCounts = students.filter(inStatus).reduce((m, s) => { m[s.level] = (m[s.level] || 0) + 1; return m }, {})
  const grouped = sort.col === 'level'
  const today = todayIso()

  return (
    <div className="space-y-5">
      <PageHeader title={tab === 'families' ? t('families') : t('students')}
        subtitle={`${t('studentsCount', { n: counts.active })} ${t('enrolled').toLowerCase()} · ${t('activeFamiliesCount', { n: famCounts.active })}`}>
        <Link className="btn-secondary" to={`/print/class-lists${level ? `?group=${encodeURIComponent(level)}` : ''}`} title={t('classListsHint')}><Printer size={16} /> {t('classLists')}</Link>
        {canEdit && (
          <Menu label={t('more')} icon={MoreHorizontal} items={[
            { label: t('loadRoster'), icon: ClipboardList, onClick: () => rosterInput.current?.click(), disabled: busy, hint: lang === 'vi' ? 'Chọn private/roster.json để thêm học viên còn thiếu' : 'Pick private/roster.json to add anyone missing' },
            { label: t('buildFamilies'), icon: Users, onClick: buildFamilies, disabled: busy, hint: lang === 'vi' ? 'Theo email / điện thoại phụ huynh chung' : 'Match siblings by shared parent email or phone' },
            { label: t('addFamily'), icon: Users, onClick: () => setEditingFam(blankFamily()) },
            { label: t('exportStudentList'), icon: FileSpreadsheet, onClick: exportList, disabled: busy || !rows.length, hint: t('exportStudentListHint', { n: rows.length }) },
            { label: t('docsSummary'), icon: FolderOpen, onClick: () => setDocsOpen(true), hint: t('docsSummaryHint') },
          ]} />
        )}
        {canEdit && <input ref={rosterInput} type="file" accept=".json,application/json" className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) loadRoster(f) }} />}
        {canEdit && <button className="btn-secondary" title={t('addTrialStudentHint')} onClick={() => setEditing({ ...blankStudent(students), trial_from: nextSchoolDay(), trial_to: nextSchoolDay() })}><Footprints size={16} /> {t('addTrialStudent')}</button>}
        {canEdit && <button className="btn-primary" onClick={() => setEditing(blankStudent(students))}><UserPlus size={16} /> {t('addStudent')}</button>}
      </PageHeader>

      {canEdit && toConvert.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
          <IdCard size={18} className="flex-none text-sky-600" />
          <span className="flex-1">{t('convertIdsText', { n: toConvert.length })}</span>
          <button className="btn-primary !py-1.5" disabled={busy} onClick={convertCodes}>{t('convertIds')}</button>
        </div>
      )}
      {canEdit && toConvert.length === 0 && withoutId.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle size={18} className="flex-none text-amber-600" />
          <span className="flex-1">{t('missingIdsText', { n: withoutId.length })} <span className="text-amber-700">{withoutId.slice(0, 4).map((s) => s.nickname || s.full_name).join(', ')}{withoutId.length > 4 ? '…' : ''}</span></span>
          <button className="btn-secondary !py-1.5" disabled={busy} onClick={assignMissingIds}>{t('assignIds')}</button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Segmented value={tab} onChange={setTab} options={[{ value: 'students', label: t('students') }, { value: 'families', label: t('families') }]} />
        <span className="mx-1 hidden h-6 w-px bg-slate-200 sm:block" />
        <Segmented value={status} onChange={setStatus} options={[
          { value: 'active', label: `${t('enrolled')} · ${(tab === 'students' ? counts : famCounts).active}` },
          { value: 'pending', label: `${t('pending')} · ${(tab === 'students' ? counts : famCounts).pending}` },
          { value: 'past', label: `${t('past')} · ${(tab === 'students' ? counts : famCounts).past}` },
          { value: 'all', label: t('all') },
        ]} />
      </div>

      <Card className="!p-0">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-3">
          <SearchInput value={q} onChange={setQ} placeholder={tab === 'students' ? (lang === 'vi' ? 'Tên, mã, gia đình…' : 'Name, ID, family…') : t('search')} className="w-full sm:w-64" />
          {tab === 'students' ? (<>
            <select className="input w-auto" value={level} onChange={(e) => setLevel(e.target.value)} aria-label={t('yearGroup')}>
              <option value="">{t('allYearGroups')}</option>
              {LEVELS.map((l) => <option key={l} value={l}>{l}{levelCounts[l] ? ` (${levelCounts[l]})` : ''}</option>)}
            </select>
            <select className="input w-auto" value={program} onChange={(e) => setProgram(e.target.value)} aria-label={t('program')}>
              <option value="">{t('allPrograms')}</option>
              {PROGRAMS.map((p) => <option key={p.id} value={p.id}>{lang === 'vi' ? p.vi : p.en}</option>)}
            </select>
            {canEdit && <Checkbox checked={noFamily} onChange={setNoFamily} label={t('withoutFamily')} className="px-1" />}
            {(finishing.students.length > 0 || ending) && <Checkbox checked={ending} onChange={toggleEnding} label={`${t('endingFilter')} (${finishing.students.length})`} className="px-1" />}
            {canEdit && (openSteps.size > 0 || steps) && <Checkbox checked={steps} onChange={toggleSteps} label={`${t('stepsFilter')} (${openSteps.size})`} className="px-1" />}
            {(trialCount > 0 || trialOnly) && <Checkbox checked={trialOnly} onChange={toggleTrial} label={`${t('trialFilter')} (${trialCount})`} className="px-1" />}
            {canEdit && (mealsOpen > 0 || noMeals) && <Checkbox checked={noMeals} onChange={setNoMeals} label={`${t('mealsFilter')} (${mealsOpen})`} className="px-1" />}
          </>) : (
            <Checkbox checked={missingContact} onChange={setMissingContact} label={t('missingContact')} className="px-1" />
          )}
          {filtersOn && <button className="btn-ghost text-xs" onClick={clearFilters}>{t('clearFilters')}</button>}
          <span className="ml-auto flex items-center gap-2 text-xs text-slate-400">
            {tab === 'students' && canEdit && rows.length > 0 && (
              <button type="button" className="btn-ghost px-2 py-1 text-xs text-pra-blue" onClick={copyParentEmails} title={t('copyEmailsHint')}><Copy size={13} /> {t('copyEmails')}</button>
            )}
            {tab === 'students' ? t('studentsCount', { n: rows.length }) : t('familiesCount', { n: famRows.length })}
          </span>
        </div>

        {tab === 'students' ? (
          rows.length === 0 ? <div className="p-4"><Empty text={students.length ? t('noMatches') : t('noData')} /></div> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/60">
                  <tr>
                    <SortTh col="code" sort={sort} onSort={onSort} className="pl-4">ID</SortTh>
                    <SortTh col="name" sort={sort} onSort={onSort}>{t('student')}</SortTh>
                    <SortTh col="level" sort={sort} onSort={onSort}>{t('yearGroup')}</SortTh>
                    <SortTh col="meals" sort={sort} onSort={onSort}>{t('mealsCol')}</SortTh>
                    <SortTh col="age" sort={sort} onSort={onSort} className="hidden md:table-cell">{t('age')}</SortTh>
                    <SortTh col="program" sort={sort} onSort={onSort} className="hidden md:table-cell">{t('program')}</SortTh>
                    <SortTh col="family" sort={sort} onSort={onSort} className="hidden lg:table-cell">{t('family')}</SortTh>
                    <th className="th hidden sm:table-cell" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((s, i) => {
                    const age = ageOf(s.dob)
                    const header = grouped && (i === 0 || rows[i - 1].level !== s.level)
                    const code = s.student_code
                    return [
                      header && (
                        <tr key={`h-${s.level}`} className="bg-slate-50/80">
                          <td colSpan={8} className="px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-pra-navy">{s.level || '—'} <span className="font-semibold text-slate-400">· {rows.filter((r) => r.level === s.level).length}</span></td>
                        </tr>
                      ),
                      <tr key={s.id} onClick={() => setEditing({ ...blankStudent(), ...s })}
                        className={`cursor-pointer border-t border-slate-100 transition-colors hover:bg-sky-50/50 ${isPast(s) ? 'text-slate-400' : ''}`}>
                        <td className="td pl-4">
                          {code ? <span className={`code ${needsCodeUpdate(s) ? '!bg-sky-50 !text-sky-700' : ''}`} title={needsCodeUpdate(s) ? `→ ${normalizeCode(code)}` : undefined}>{code}</span>
                            : <span className="text-xs text-amber-600">{t('noId')}</span>}
                        </td>
                        <td className="td">
                          <div className="flex items-center gap-2.5">
                            <Avatar src={photoSrc(s.photo)} name={s.full_name} size={32} className={isPast(s) ? 'opacity-60' : ''} />
                            <div className="min-w-0">
                              <div className={`truncate font-semibold ${isPast(s) ? '' : 'text-slate-800'}`}>{s.full_name}</div>
                              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                                {s.nickname && <span>“{s.nickname}”</span>}
                                {s.allergies && <span className="rounded bg-red-50 px-1 text-[10px] font-semibold text-red-700" title={s.allergies}>{lang === 'vi' ? 'dị ứng' : 'allergy'}</span>}
                                {partialFrom(s) && <span className="rounded bg-amber-50 px-1 text-[10px] font-semibold text-amber-700" title={t('partialDay')}>{t('fromTime', { time: partialFrom(s) })}</span>}
                                {isTrial(s) && <span className="whitespace-nowrap rounded bg-teal-50 px-1 text-[10px] font-semibold text-teal-800" title={`${t('trialRow')}: ${trialLine(trialOf(s), lang)}${trialNote(s) ? ` · ${trialNote(s)}` : ''}`}>{t('trialChip', { dates: trialShort(trialOf(s), lang) })}</span>}
                                {finishingIds.has(s.id) && <span className="rounded bg-sky-50 px-1 text-[10px] font-semibold text-sky-800" title={t('endDate')}>{t(endDateOf(s) < today ? 'endedOnShort' : 'endsOnShort', { date: dayText(endDateOf(s), lang) })}</span>}
                                <span className="md:hidden">{age != null ? `${age}y` : ''}</span>
                              </div>
                              {startsLater(s, today) && (
                                <div className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-amber-700"><AlertTriangle size={12} className="flex-none" />{t('startsLaterShort', { date: dayText(String(s.start_date).slice(0, 10), lang) })}</div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="td whitespace-nowrap">{s.level}{s.class_group && s.class_group !== s.level && <div className="text-xs text-slate-400">{s.class_group}</div>}</td>
                        <td className="td whitespace-nowrap" onClick={(e) => canEdit && e.stopPropagation()}>
                          <MealsMark value={s.meals} onChange={canEdit ? (v) => setMeals(s, v) : null} disabled={busy} t={t} />
                        </td>
                        <td className="td hidden text-slate-500 md:table-cell">{age ?? '—'}</td>
                        <td className="td hidden whitespace-nowrap text-slate-600 md:table-cell" title={programs.get(s.id)?.fromDates ? `${lang === 'vi' ? 'Theo ngày học' : 'From the dates'}: ${programReason(programs.get(s.id), lang)}` : undefined}>{programName(programOfRow(s))}</td>
                        <td className="td hidden min-w-[190px] lg:table-cell" onClick={(e) => canEdit && e.stopPropagation()}>
                          {canEdit ? (
                            <select className={`input !py-1 text-xs ${s.family_id ? '' : '!border-amber-300 text-amber-700'}`} value={s.family_id || ''} disabled={busy} onChange={(e) => assignFamily(s, e.target.value)} aria-label={t('family')}>
                              {familyOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                            </select>
                          ) : <span className="text-slate-600">{famById[s.family_id]?.name || '—'}</span>}
                        </td>
                        <td className="td hidden whitespace-nowrap pr-4 text-right text-xs sm:table-cell">
                          {openSteps.has(s.id) && <span className="chip mr-1 bg-sky-100 text-sky-800" title={t('obTitle')}>{t(openSteps.get(s.id) === 1 ? 'stepsOpenOne' : 'stepsOpen', { n: openSteps.get(s.id) })}</span>}
                          {canEdit && (() => { const m = trialMailState(s, { today, flagDays }); return m && !m.sent ? <TrialMailChip m={m} className="mr-1" /> : null })()}
                          {isPending(s) && <span className="chip mr-1 bg-amber-100 text-amber-700">{t('pending').toLowerCase()}</span>}
                          {canEdit && isPending(s) && !isTrial(s) && (
                            <button type="button" className="chip mr-1 gap-1 bg-teal-50 text-teal-800 ring-1 ring-teal-200 hover:bg-teal-100" title={t('makeTrialHint')}
                              onClick={(e) => { e.stopPropagation(); setFocusTrial(true); setEditing({ ...blankStudent(), ...s, trial_from: nextSchoolDay(), trial_to: nextSchoolDay() }) }}>
                              <Footprints size={11} /> {t('makeTrial')}
                            </button>
                          )}
                          {s.is_new && <span className="chip mr-1 bg-green-100 text-green-800">{lang === 'vi' ? 'mới' : 'new'}</span>}
                          {s.legacy && <span className="chip mr-1 bg-purple-100 text-purple-800">legacy</span>}
                          {s.q4_full && <span className="chip bg-slate-100 text-slate-600" title={t('q4Full')}>Q4</span>}
                        </td>
                      </tr>,
                    ]
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : (
          famRows.length === 0 ? <div className="p-4"><Empty text={families.length ? t('noMatches') : t('noData')} /></div> : (
            <ul className="divide-y divide-slate-100">
              {famRows.map((f) => {
                const kids = [...(kidsByFamily[f.id] || [])].sort((a, b) => levelIndex(a.level) - levelIndex(b.level))
                const contacts = contactsOf(f, kids)
                const missing = familyMissingContact(f, kids)
                return (
                  <li key={f.id} className="grid gap-3 px-4 py-3 hover:bg-slate-50/60 md:grid-cols-[1.1fr_1.4fr_1.6fr_auto]">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 font-semibold text-slate-800">{f.name}<span className="code uppercase">{f.language || 'en'}</span></div>
                      {missing && <div className="mt-0.5 flex items-center gap-1 text-xs text-amber-600"><AlertTriangle size={12} /> {t('missingContact')}</div>}
                      {f.notes && <div className="mt-0.5 truncate text-xs text-slate-400" title={f.notes}>{f.notes}</div>}
                    </div>
                    <div className="flex flex-wrap content-start gap-1.5">
                      {kids.length ? kids.map((k) => (
                        <button key={k.id} type="button" onClick={() => setEditing({ ...blankStudent(), ...k })}
                          className={`inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white py-0.5 pl-0.5 pr-2 text-xs hover:border-pra-blue ${isPast(k) ? 'opacity-50' : ''}`}>
                          <Avatar src={photoSrc(k.photo)} name={k.full_name} size={20} />
                          <span className="font-semibold text-slate-700">{k.nickname || k.full_name.split(' ')[0]}</span>
                          <span className="text-slate-400">{k.level?.replace('Year ', 'Y')}</span>
                        </button>
                      )) : <span className="text-xs text-slate-400">—</span>}
                    </div>
                    <div className="space-y-0.5 text-xs text-slate-600">
                      {contacts.slice(0, 3).map((c, i) => (
                        <div key={i} className="flex flex-wrap items-center gap-x-3">
                          {(c.name || c.relation) && <span className="font-semibold text-slate-700">{c.name}{c.relation ? <span className="font-normal text-slate-400"> · {c.relation}</span> : ''}</span>}
                          {c.email && <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1 hover:text-pra-blue"><Mail size={11} />{c.email}</a>}
                          {c.phone && <span className="inline-flex items-center gap-1"><Phone size={11} />{c.phone}</span>}
                        </div>
                      ))}
                      {contacts.length > 3 && <div className="text-slate-400">+{contacts.length - 3}</div>}
                    </div>
                    {canEdit && (
                      <div className="flex items-start gap-1 md:justify-end">
                        <button className="btn-ghost px-2 text-xs text-pra-blue" onClick={() => setEditing({ ...blankStudent(students), family_id: f.id, parents_email: f.email || '', parent_phone: f.phone || '' })}><UserPlus size={15} /> <span className="hidden xl:inline">{t('addChild')}</span></button>
                        <button className="btn-ghost px-2" onClick={() => setEditingFam({ ...blankFamily(), ...f })} aria-label={t('edit')}><Pencil size={15} /></button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )
        )}
      </Card>

      {!canEdit && <p className="flex items-center gap-1.5 text-xs text-slate-400"><BadgeCheck size={14} /> {t('viewOnly')}</p>}

      {shown && (
        <StudentModal key={shown.id || 'new'} value={shown} onClose={closeStudent} onSave={saveStudent} onDelete={removeStudent}
          students={students} families={families} schoolYear={fees?.schoolYear} calendar={calendar} canEdit={canEdit} t={t} lang={lang}
          checklist={canEdit ? { ctx: checklistCtx, me, onChanged: reloadAll } : null} onError={(m) => toast.error(m)} focusTrial={focusTrial} />
      )}
      {docsOpen && <DriveDocsModal onClose={() => setDocsOpen(false)} onOpenStudent={(s) => { setDocsOpen(false); setEditing({ ...blankStudent(), ...s }) }} />}
      {editingFam && (
        <FamilyModal key={editingFam.id || 'new-family'} value={editingFam} onClose={() => setEditingFam(null)} onSave={saveFamily} onDelete={removeFamily}
          kids={kidsByFamily[editingFam.id] || []} t={t} />
      )}
    </div>
  )
}
