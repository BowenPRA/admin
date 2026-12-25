import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { UserPlus, Users, ClipboardList, MoreHorizontal, BadgeCheck, Mail, Phone, Pencil, AlertTriangle, IdCard, FileSpreadsheet, Printer, Copy, FolderOpen, Footprints, SlidersHorizontal, X, ArrowDownAZ, ArrowUpAZ, List, LayoutGrid } from 'lucide-react'
import { db, isDuplicate } from '../lib/db'
import { exportStudentList } from '../lib/exportExcel'
import { useT } from '../lib/i18n'
import { useData } from '../lib/DataContext'
import { useAuth } from '../lib/AuthContext'
import { useToast } from '../lib/toast'
import { LEVELS, PROGRAMS } from '../lib/fees'
import { proposeFamilies, familyNameFor, looksVietnamese, emailsOf } from '../lib/families'
import { TRIAL_FROM_STAGES } from '../lib/leads'
import { normalizeCode, needsCodeUpdate, nextStudentCode } from '../lib/studentIds'
import { Card, Checkbox, Empty, Spinner, Segmented, SearchInput, PageHeader, Menu } from '../components/ui'
import StudentModal from '../components/students/StudentModal'
import FamilyModal from '../components/students/FamilyModal'
import DriveDocsModal from '../components/students/DriveDocsModal'
import Face from '../components/students/Face'
import ShortTerm from '../components/students/ShortTerm'
import { StudentFaces, StudentTable } from '../components/students/StudentRows'
import { blankStudent, blankFamily, contactsOf, familyMissingContact, isEnrolled, isPending, isPast, statusOf, familyStatus, changedFields } from '../lib/studentRecords'
import { finishingThisQuarter, currentQuarter } from '../lib/studentDates'
import { programInfo } from '../lib/program'
import { shortStayGroups, shortTitle } from '../lib/shortStay'
import { searchIndex, matchesSearch } from '../lib/studentSearch'
import { isTrial, trialOf, nextSchoolDay } from '../lib/trial'
import { flagDaysOf, useTrialTemplate } from '../lib/trialMail'
import { todayIso } from '../lib/attendanceSummary'
import { withOpenSteps, startedBy, parentEmails } from '../lib/onboarding'
import { emailIssues } from '../lib/emailCheck'
import { useOnboardingSources } from '../lib/useOnboardingSources'

const norm = (s) => (s || '').replace(/\s+/g, ' ').trim().toLowerCase()
const levelIndex = (l) => { const i = LEVELS.indexOf(l); return i < 0 ? 99 : i }
// Sorts S0007 before S0120, and BLE / missing IDs after the S numbers.
const codeKey = (c) => { const m = normalizeCode(c).match(/^([A-Z]+)(\d+)$/); return m ? `${m[1] === 'S' ? 0 : 1}${m[1]}${m[2].padStart(6, '0')}` : `9${c || ''}` }

// List or Faces, remembered on this computer.
const VIEW_KEY = 'pra-admin-students-view'
const savedView = () => { try { return localStorage.getItem(VIEW_KEY) === 'faces' ? 'faces' : 'list' } catch { return 'list' } }
const SHOWS = ['active', 'pending', 'short', 'past', 'all']
const SHOW_LABEL = { active: 'enrolled', pending: 'pending', short: 'stShort', past: 'past', all: 'all' }
const SORTS = [['level', 'stClass'], ['name', 'fullName'], ['code', 'studentCode'], ['age', 'age'], ['program', 'program'], ['family', 'family'], ['meals', 'mealsAtPra']]

export default function Students() {
  const { t, lang } = useT()
  const toast = useToast()
  const { loading, students, families, fees, calendar, teachers, refresh } = useData()
  const { isOffice, me } = useAuth()
  const canEdit = isOffice
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'families' ? 'families' : 'students'
  // The address keeps the tab, so a link or Back opens the same one: /students?show=short.
  const editParams = (changes) => {
    const next = Object.fromEntries([...params].filter(([k]) => !(k in changes)))
    for (const [k, v] of Object.entries(changes)) if (v) next[k] = v
    setParams(next, { replace: true })
  }
  const navigate = useNavigate()
  // Invoices, enrollment forms and leads, for the new-student checklist (office accounts).
  const sources = useOnboardingSources(canEdit)
  // How many days before a trial its email chip turns amber (Office > Emails > Trial day), as on Home.
  const flagDays = flagDaysOf(useTrialTemplate(canEdit))

  const [q, setQ] = useState('')
  // Home's "new students with steps to finish" opens this page as /students?steps=1: pending and enrolled together.
  const [steps, setSteps] = useState(() => params.get('steps') === '1')
  const show = SHOWS.includes(params.get('show')) ? params.get('show') : params.get('steps') === '1' ? 'all' : params.get('trial') === '1' ? 'pending' : 'active'
  const status = tab === 'families' && show === 'short' ? 'active' : show // families have no Short-term tab
  const setStatus = (v) => editParams({ show: v })
  const setTab = (v) => editParams({ tab: v === 'families' ? v : null, show: status === 'active' ? null : status })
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
  const [at, setAt] = useState(null) // { part, field } the student window opens at
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [view, setViewState] = useState(savedView)
  const setView = (v) => { setViewState(v); try { localStorage.setItem(VIEW_KEY, v) } catch { /* private window */ } }
  const [editingFam, setEditingFam] = useState(null)
  const [docsOpen, setDocsOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const rosterInput = useRef(null)

  // A link from another page (an enrollment form) opens one student: /students?student=<id>, with &part=reports (or family, dates, billing, documents) at that part.
  const wanted = params.get('student')
  const linked = useMemo(() => { const s = wanted ? students.find((x) => x.id === wanted) : null; return s ? { ...blankStudent(), ...s } : null }, [wanted, students])
  const shown = editing || linked
  const newFamily = useRef(null) // a family made for a student whose own save then failed: used again, not made twice
  const closeStudent = () => { newFamily.current = null; setEditing(null); setAt(null); if (wanted) editParams({ student: null, part: null }) }
  const openStudent = (s, where = null) => { setAt(where); setEditing({ ...blankStudent(), ...s }) }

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
  const toggleEnding = (on) => { setEnding(on); if (!on && params.get('ending')) editParams({ ending: null }) }
  // New students with steps still open on their checklist (lib/onboarding.js).
  const checklistCtx = useMemo(() => ({ students, families, invoices: sources.invoices, enrollments: sources.enrollments, leads: sources.leads, loaded: sources.loaded, teachers, schoolYear: fees?.schoolYear }),
    [students, families, sources.invoices, sources.enrollments, sources.leads, sources.loaded, teachers, fees?.schoolYear])
  const openSteps = useMemo(() => (canEdit ? new Map(withOpenSteps(students, checklistCtx).map((x) => [x.s.id, x.r.open])) : new Map()), [canEdit, students, checklistCtx])
  const toggleSteps = (on) => {
    setSteps(on)
    if (on) setStatus('all')
    else if (params.get('steps')) editParams({ steps: null, show: status })
  }
  const reloadAll = async () => { await refresh(); await sources.reload() }
  const toConvert = useMemo(() => students.filter(needsCodeUpdate), [students])
  const withoutId = useMemo(() => students.filter((s) => !isPast(s) && !s.student_code), [students])
  const mealsOpen = useMemo(() => students.filter((s) => !isPast(s) && s.meals == null).length, [students])
  const trialCount = useMemo(() => students.filter(isTrial).length, [students])
  // Trial students are Pending, so the filter opens the Pending tab.
  const toggleTrial = (on) => {
    setTrialOnly(on)
    if (on && !['all', 'pending', 'short'].includes(status)) setStatus('pending')
    else if (!on && params.get('trial')) editParams({ trial: null, show: status })
  }

  const today = todayIso()
  // Everyone on a short stay, now, coming and finished this quarter (lib/shortStay.js).
  const shortAll = useMemo(() => shortStayGroups(students, calendar, today), [students, calendar, today])
  const shortIds = useMemo(() => new Set(shortAll.flatMap((g) => g.items.map((x) => x.s.id))), [shortAll])
  const shortCount = shortAll.filter((g) => g.kind !== 'finished').reduce((n, g) => n + g.items.length, 0)

  // The 'past' tab is the 'inactive' status; the other two match it by name.
  const inStatus = (s) => status === 'all' || (status === 'short' ? shortIds.has(s.id) : statusOf(s) === (status === 'past' ? 'inactive' : status))
  const index = useMemo(() => new Map(students.map((s) => [s.id, searchIndex(s, famById[s.family_id], kidsByFamily[s.family_id])])), [students, famById, kidsByFamily])
  const found = useMemo(() => students.filter((s) => matchesSearch(index.get(s.id), q)), [students, index, q])
  const rows = useMemo(() => {
    const list = found
      .filter(inStatus)
      .filter((s) => !level || s.level === level)
      .filter((s) => !program || programOfRow(s) === program)
      .filter((s) => !noFamily || !s.family_id)
      .filter((s) => !ending || finishingIds.has(s.id))
      .filter((s) => !steps || openSteps.has(s.id))
      .filter((s) => !noMeals || s.meals == null)
      .filter((s) => !trialOnly || isTrial(s))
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
  }, [found, status, shortIds, level, program, noFamily, ending, finishingIds, steps, openSteps, noMeals, trialOnly, famById, sort, programs]) // eslint-disable-line react-hooks/exhaustive-deps

  // What was typed is looked for everywhere: the students found who are not in the list shown, by status.
  const elsewhere = useMemo(() => {
    if (!q.trim()) return { groups: [], filtered: 0 }
    const shown = new Set(rows.map((s) => s.id))
    const rest = found.filter((s) => !shown.has(s.id))
    const byName = (a, b) => (a.full_name || '').localeCompare(b.full_name || '')
    return {
      filtered: rest.filter(inStatus).length,
      groups: [['active', isEnrolled], ['pending', isPending], ['past', isPast]].map(([id, is]) => ({ id, rows: rest.filter(is).sort(byName) })).filter((g) => g.rows.length),
    }
  }, [q, found, rows]) // eslint-disable-line react-hooks/exhaustive-deps

  const famRows = useMemo(() => {
    return families
      .filter((f) => status === 'all' || familyStatus(kidsByFamily[f.id]) === status)
      .filter((f) => !missingContact || familyMissingContact(f, kidsByFamily[f.id]))
      .filter((f) => {
        const kids = kidsByFamily[f.id] || []
        const one = searchIndex({}, f, kids) // the family with its children's names and IDs
        return matchesSearch({ ...one, text: [one.text, ...kids.map((k) => index.get(k.id)?.text)].join(' ') }, q)
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [families, kidsByFamily, index, q, status, missingContact])

  // The filters that are on, as chips under the search box.
  const active = tab === 'families' ? [missingContact && ['contact', t('missingContact'), () => setMissingContact(false)]].filter(Boolean) : [
    level && ['level', level, () => setLevel('')],
    program && ['program', programName(program), () => setProgram('')],
    noFamily && ['family', t('withoutFamily'), () => setNoFamily(false)],
    ending && ['ending', t('endingFilter'), () => toggleEnding(false)],
    steps && ['steps', t('stepsFilter'), () => toggleSteps(false)],
    trialOnly && ['trial', t('trialFilter'), () => toggleTrial(false)],
    noMeals && ['meals', t('mealsFilter'), () => setNoMeals(false)],
  ].filter(Boolean)
  const clearFilters = () => {
    setLevel(''); setProgram(''); setNoFamily(false); setEnding(false); setSteps(false); setMissingContact(false); setNoMeals(false); setTrialOnly(false)
    editParams({ ending: null, steps: null, trial: null, show: status })
  }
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
    const label = [status === 'all' ? 'All students' : status === 'active' ? 'Enrolled' : status === 'pending' ? 'Pending' : status === 'short' ? 'Short-term' : 'Past', level, program && programName(program), ending && 'Finishing this quarter', trialOnly && 'Trial students'].filter(Boolean).join(' · ')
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

  const classListsTo = `/print/class-lists${level ? `?group=${encodeURIComponent(level)}` : ''}`

  const familyOptions = [
    { value: '', label: `— ${t('noFamily')} —` },
    { value: '__new', label: t('newFamilyOption') },
    ...[...families].sort((a, b) => a.name.localeCompare(b.name)).map((f) => ({ value: f.id, label: f.name })),
  ]
  const levelCounts = students.filter(inStatus).reduce((m, s) => { m[s.level] = (m[s.level] || 0) + 1; return m }, {})
  const quarter = currentQuarter(calendar, today)
  const quarterName = quarter ? (lang === 'vi' ? quarter.vi : quarter.en) : ''
  const rowIds = new Set(rows.map((s) => s.id))
  const shortGroups = shortAll.map((g) => ({ ...g, items: g.items.filter((x) => rowIds.has(x.s.id)) })).filter((g) => g.items.length)
  // The headings of the list: short stays by when they come, else the year groups while sorted by class.
  const groups = status === 'short' ? shortGroups.map((g) => ({ id: g.id, title: shortTitle(g, t, lang, quarterName), rows: g.items.map((x) => x.s) }))
    : sort.col === 'level' ? [...new Set(rows.map((s) => s.level))].map((l) => ({ id: l || 'none', title: l || '—', rows: rows.filter((s) => s.level === l) }))
      : rows.length ? [{ id: 'all', title: '', rows }] : []
  const elseGroups = elsewhere.groups.map((g) => ({ ...g, title: t(SHOW_LABEL[g.id]) }))
  const rowProps = {
    today, canEdit, busy, famById, familyOptions, programs, openSteps, flagDays,
    onOpen: openStudent, onFamily: (f) => setEditingFam({ ...blankFamily(), ...f }), onMeals: setMeals, onMove: assignFamily,
    onTrial: (s) => { setAt({ part: 'dates', field: 'trial_from' }); setEditing({ ...blankStudent(), ...s, trial_from: nextSchoolDay(), trial_to: nextSchoolDay() }) },
  }
  const drawRows = ({ list, showStatus }) => (view === 'faces' ? <StudentFaces groups={list} x={rowProps} showStatus={showStatus} /> : <StudentTable groups={list} sort={sort} onSort={onSort} x={rowProps} showStatus={showStatus} />)
  const tabCounts = { ...(tab === 'students' ? counts : famCounts), short: shortCount, all: (tab === 'students' ? students : families).length }

  return (<>
    <div className="space-y-5">
      <PageHeader title={tab === 'families' ? t('families') : t('students')}
        subtitle={`${t('studentsCount', { n: counts.active })} ${t('enrolled').toLowerCase()} · ${t('activeFamiliesCount', { n: famCounts.active })}`}>
        {!canEdit && <Link className="btn-secondary" to={classListsTo} title={t('classListsHint')}><Printer size={16} /> {t('classLists')}</Link>}
        {canEdit && (
          <Menu label={t('more')} icon={MoreHorizontal} items={[
            { label: t('classLists'), icon: Printer, onClick: () => navigate(classListsTo), hint: t('classListsHint') },
            tab === 'students' && { label: t('copyEmails'), icon: Copy, onClick: copyParentEmails, disabled: !rows.length, hint: t('copyEmailsHint') },
            { label: t('exportStudentList'), icon: FileSpreadsheet, onClick: exportList, disabled: busy || !rows.length, hint: t('exportStudentListHint', { n: rows.length }) },
            { label: t('docsSummary'), icon: FolderOpen, onClick: () => setDocsOpen(true), hint: t('docsSummaryHint') },
            { label: t('addFamily'), icon: Users, onClick: () => setEditingFam(blankFamily()) },
            { label: t('buildFamilies'), icon: Users, onClick: buildFamilies, disabled: busy, hint: lang === 'vi' ? 'Theo email / điện thoại phụ huynh chung' : 'Match siblings by shared parent email or phone' },
            { label: t('loadRoster'), icon: ClipboardList, onClick: () => rosterInput.current?.click(), disabled: busy, hint: lang === 'vi' ? 'Chọn private/roster.json để thêm học viên còn thiếu' : 'Pick private/roster.json to add anyone missing' },
          ]} />
        )}
        {canEdit && <input ref={rosterInput} type="file" accept=".json,application/json" className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) loadRoster(f) }} />}
        {canEdit && <button className="btn-secondary" title={t('addTrialStudentHint')} onClick={() => setEditing({ ...blankStudent(students), start_date: '', trial_from: nextSchoolDay(), trial_to: nextSchoolDay() })}><Footprints size={16} /> {t('addTrialStudent')}</button>}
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

      <div className="flex flex-wrap-reverse items-end gap-x-4 gap-y-3 border-b border-slate-200">
        <div className="-mb-px flex max-w-full overflow-x-auto" role="group" aria-label={t('status')}>
          {SHOWS.filter((v) => v !== 'short' || tab === 'students').map((v) => (
            <button key={v} type="button" aria-pressed={status === v} onClick={() => setStatus(v)}
              className={`flex-none whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1 text-sm font-semibold transition-colors focus-visible:rounded focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-pra-sky sm:px-4 ${status === v ? 'border-pra-blue text-pra-blue' : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'}`}>
              {t(SHOW_LABEL[v])} <span className={`ml-0.5 tabular-nums ${status === v ? '' : 'font-normal text-slate-400'}`}>{tabCounts[v]}</span>
            </button>
          ))}
        </div>
        <Segmented className="mb-2 ml-auto" value={tab} onChange={setTab} options={[{ value: 'students', label: t('students') }, { value: 'families', label: t('families') }]} />
      </div>

      <Card className="!p-0">
        <div className="space-y-3 border-b border-slate-100 p-3 sm:p-4">
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput value={q} onChange={setQ} aria-label={t(tab === 'students' ? 'stFind' : 'stFindFamily')} placeholder={t(tab === 'students' ? 'stFind' : 'stFindFamily')}
              className="min-w-0 flex-1 basis-full sm:basis-64 [&_input]:py-2.5 [&_input]:text-base" />
            <button type="button" className={`btn-secondary !py-2.5 ${filtersOpen ? '!bg-slate-100' : ''}`} aria-expanded={filtersOpen} onClick={() => setFiltersOpen((v) => !v)}>
              <SlidersHorizontal size={16} /> {t('stFilters')}{active.length ? ` · ${active.length}` : ''}
            </button>
            {tab === 'students' && (
              <div className="seg" role="group" aria-label={t('stView')}>
                {[['list', List, 'stList'], ['faces', LayoutGrid, 'stFaces']].map(([v, Icon, k]) => (
                  <button key={v} type="button" aria-pressed={view === v} className="inline-flex items-center gap-1.5 !py-1.5" onClick={() => setView(v)}><Icon size={15} /> {t(k)}</button>
                ))}
              </div>
            )}
          </div>

          {filtersOpen && (tab === 'families' ? <Checkbox checked={missingContact} onChange={setMissingContact} label={t('missingContact')} /> : (
            <div className="grid gap-x-6 gap-y-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-[12rem_14rem_1fr]">
              <label className="block"><span className="label">{t('yearGroup')}</span>
                <select className="input" value={level} onChange={(e) => setLevel(e.target.value)}>
                  <option value="">{t('allYearGroups')}</option>
                  {LEVELS.map((l) => <option key={l} value={l}>{l}{levelCounts[l] ? ` (${levelCounts[l]})` : ''}</option>)}
                </select>
              </label>
              <label className="block"><span className="label">{t('program')}</span>
                <select className="input" value={program} onChange={(e) => setProgram(e.target.value)}>
                  <option value="">{t('allPrograms')}</option>
                  {PROGRAMS.map((p) => <option key={p.id} value={p.id}>{lang === 'vi' ? p.vi : p.en}</option>)}
                </select>
              </label>
              <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-1 lg:row-span-2">
                {(trialCount > 0 || trialOnly) && <Checkbox checked={trialOnly} onChange={toggleTrial} label={`${t('trialFilter')} (${trialCount})`} />}
                {(finishing.students.length > 0 || ending) && <Checkbox checked={ending} onChange={toggleEnding} label={`${t('endingFilter')} (${finishing.students.length})`} />}
                {canEdit && (openSteps.size > 0 || steps) && <Checkbox checked={steps} onChange={toggleSteps} label={`${t('stepsFilter')} (${openSteps.size})`} />}
                {canEdit && (mealsOpen > 0 || noMeals) && <Checkbox checked={noMeals} onChange={setNoMeals} label={`${t('mealsFilter')} (${mealsOpen})`} />}
                {canEdit && <Checkbox checked={noFamily} onChange={setNoFamily} label={t('withoutFamily')} />}
              </div>
              {status !== 'short' && (
                <div className="lg:col-span-2">
                  <label className="label" htmlFor="students-sort">{t('stSortBy')}</label>
                  <div className="flex gap-1.5">
                    <select id="students-sort" className="input" value={sort.col} onChange={(e) => setSort((v) => ({ ...v, col: e.target.value }))}>
                      {SORTS.map(([v, k]) => <option key={v} value={v}>{t(k)}</option>)}
                    </select>
                    <button type="button" className="btn-secondary flex-none px-2.5" aria-label={t(sort.dir === 'asc' ? 'stSortUp' : 'stSortDown')} title={t(sort.dir === 'asc' ? 'stSortUp' : 'stSortDown')}
                      onClick={() => setSort((v) => ({ ...v, dir: v.dir === 'asc' ? 'desc' : 'asc' }))}>{sort.dir === 'asc' ? <ArrowDownAZ size={16} /> : <ArrowUpAZ size={16} />}</button>
                  </div>
                </div>
              )}
            </div>
          ))}

          {(active.length > 0 || q.trim()) && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {active.map(([id, label, off]) => (
                <button key={id} type="button" className="inline-flex items-center gap-1 rounded-full bg-sky-100 py-1 pl-3 pr-2 text-xs font-semibold text-pra-navy hover:bg-sky-200" aria-label={t('stRemoveFilter', { name: label })} onClick={off}>{label} <X size={13} /></button>
              ))}
              {active.length > 0 && <button type="button" className="text-xs font-semibold text-slate-500 hover:text-slate-800 hover:underline" onClick={clearFilters}>{t('clearFilters')}</button>}
              {(tab === 'families' || rows.length > 0) && <span className="ml-auto text-xs text-slate-500" role="status">{tab === 'students' ? t('studentsCount', { n: rows.length }) : t('familiesCount', { n: famRows.length })}</span>}
            </div>
          )}
        </div>

        {tab === 'students' ? (<>
          {rows.length > 0 && (status === 'short' && view === 'list'
            ? <ShortTerm groups={shortGroups} quarter={quarterName} ctx={checklistCtx} x={rowProps} />
            : drawRows({ list: groups, showStatus: status === 'all' }))}
          {rows.length > 0 && elseGroups.length > 0 && (
            <p className="border-t border-slate-100 px-4 py-3 text-sm text-slate-600">
              {t('stAlsoUnder', { list: '' })}
              {elsewhere.filtered > 0 && <button type="button" className="mr-2 font-semibold text-pra-blue hover:underline" onClick={clearFilters}>{t('stFoundFiltered', { n: elsewhere.filtered })}</button>}
              {!elsewhere.filtered && elseGroups.map((g) => <button key={g.id} type="button" className="mr-2 font-semibold text-pra-blue hover:underline" onClick={() => setStatus(g.id)}>{t('stFoundUnder', { n: g.rows.length, tab: g.title })}</button>)}
            </p>
          )}
          {rows.length === 0 && (elseGroups.length > 0 ? (<>
            <p className="px-4 py-3 text-sm font-semibold text-slate-700" role="status">
              {elsewhere.filtered > 0 ? <>{t('stFoundFiltered', { n: elsewhere.filtered })}. <button type="button" className="text-pra-blue hover:underline" onClick={clearFilters}>{t('clearFilters')}</button></>
                : t('stNotHere', { tab: t(SHOW_LABEL[status]), list: elseGroups.map((g) => t('stFoundUnder', { n: g.rows.length, tab: g.title })).join(', ') })}
            </p>
            {drawRows({ list: elseGroups })}
          </>) : q.trim() ? <div className="px-4 py-10 text-center"><p className="font-semibold text-slate-700">{t('stNobody', { q: q.trim() })}</p><p className="mt-1 text-sm text-slate-500">{t('stNobodyHint')}</p></div>
            : <div className="p-4"><Empty text={!students.length ? t('noData') : status === 'short' && !active.length ? t('stShortNone') : t('noMatches')} /></div>)}
        </>) : (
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
                        <button key={k.id} type="button" onClick={() => openStudent(k)}
                          className={`inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white py-0.5 pl-0.5 pr-2 text-xs hover:border-pra-blue ${isPast(k) ? 'opacity-50' : ''}`}>
                          <Face student={k} size={20} />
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
    </div>

    {/* Outside the block above: its spacing would push a window's backdrop down from the top of the screen. */}
      {shown && (
        <StudentModal key={shown.id || 'new'} value={shown} onClose={closeStudent} onSave={saveStudent} onDelete={removeStudent}
          students={students} families={families} schoolYear={fees?.schoolYear} calendar={calendar} canEdit={canEdit} t={t} lang={lang}
          checklist={canEdit ? { ctx: checklistCtx, me, onChanged: reloadAll } : null} onError={(m) => toast.error(m)} openAt={at || (wanted && params.get('part') ? { part: params.get('part') } : null)}
          onOpenStudent={openStudent} onEditFamily={(f) => setEditingFam({ ...blankFamily(), ...f })} />
      )}
      {docsOpen && <DriveDocsModal onClose={() => setDocsOpen(false)} onOpenStudent={(s) => { setDocsOpen(false); openStudent(s) }} />}
      {editingFam && (
        <FamilyModal key={editingFam.id || 'new-family'} value={editingFam} onClose={() => setEditingFam(null)} onSave={saveFamily} onDelete={removeFamily}
          kids={kidsByFamily[editingFam.id] || []} t={t} />
      )}
  </>)
}
