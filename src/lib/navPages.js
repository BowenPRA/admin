// The pages of the menu, in the groups the menu shows them in (drawn by components/Layout.jsx).
//
// Grouped by what somebody is doing (25 December 2026): the pages everyone opens every day stand at the
// top with no heading; Day to day is what you look up while the children are here; Teaching is what
// teachers write and prepare; Admissions follows a new family from the first question to the trial day;
// Office is money, staff and the app's own emails; Outreach is what families and the public see; Setup is
// at the foot. A page keeps its name and its address whichever group it is in.
//
// `who` says who sees a page (Layout's `can`); without it, everyone signed in. A group with no page you
// can see is left out. A page two kinds of people look for in different places is listed once for each
// (`office` and `teacher` never both hold).
import {
  Home, Users, CalendarCheck, ListTodo, CalendarDays, Shuffle, DoorOpen, Cake, Shapes, ShieldAlert, Footprints, ClipboardList, Presentation,
  FileCheck, Newspaper, Sprout, FileSignature, FileText, UserCheck, Mail, Images, Utensils, ChartColumn, Settings, GraduationCap, Signature, BookMarked,
} from 'lucide-react'

// Trial days and new students' first days, for everyone on staff (pages/TrialCalendar.jsx).
const TRIALS = { to: '/trials', icon: Footprints, label: 'tcNav' }

export const NAV = [
  { id: 'main', pages: [
    { to: '/', icon: Home, label: 'homeNav', end: true },
    { to: '/students', icon: Users, label: 'students' },
    { to: '/attendance', icon: CalendarCheck, label: 'attendance' },
    { to: '/todo', icon: ListTodo, label: 'todoNav', who: 'office' },
  ] },
  { id: 'day', label: 'navDay', pages: [
    { to: '/schedule', icon: CalendarDays, label: 'schedule' },
    // Cover for an absent teacher: everyone on staff sees it; the office and the head make it (pages/Cover.jsx).
    { to: '/cover', icon: Shuffle, label: 'coverNav', who: 'staff' },
    // Who may collect each student, and who must not (pages/Pickups.jsx).
    { to: '/pickups', icon: DoorOpen, label: 'puNav', who: 'office' },
    // ECAs: the office, and teachers who run an ECA this term.
    { to: '/eca', icon: Shapes, label: 'ecaNav', who: 'eca' },
    { ...TRIALS, who: 'teacher' },
    // Upcoming birthdays, for everyone on staff (pages/Birthdays.jsx).
    { to: '/birthdays', icon: Cake, label: 'bdNav' },
    // Incident reports: everyone on staff for students; the office also for staff. Off the menu until
    // supabase/updates-2026-11-03-incidents.sql has run: then change `off` to 'staff'.
    { to: '/incidents', icon: ShieldAlert, label: 'incNav', who: 'off' },
  ] },
  { id: 'teaching', label: 'navTeaching', pages: [
    { to: '/reports', icon: ClipboardList, label: 'reportsNav' },
    // Lesson requests: only the Lessons pilot for now (LESSONS_PILOT in lib/lessons.js).
    { to: '/lessons', icon: Presentation, label: 'lessonsNav', who: 'lessons' },
    { to: '/assessments', icon: FileCheck, label: 'asNav' },
    // Teachers write their class corner here; the office has the Newsletter under Outreach.
    { to: '/newsletter', icon: Newspaper, label: 'nlNav', who: 'teacher' },
  ] },
  { id: 'admissions', label: 'navAdmissions', pages: [
    { to: '/leads', icon: Sprout, label: 'leadsNav', who: 'office' },
    { to: '/enrollments', icon: FileSignature, label: 'enrollNav', who: 'office' },
    { ...TRIALS, who: 'office' },
  ] },
  { id: 'office', label: 'navOffice', pages: [
    { to: '/invoices', icon: FileText, label: 'invoices', who: 'office' },
    // The staff log: who is in or away each day, Ms. Hien's timesheet (pages/StaffLog.jsx).
    { to: '/staff', icon: UserCheck, label: 'staffNav', who: 'office' },
    // What The Current emails by itself: the outbox, the thank-you wording, the office alerts.
    { to: '/emails', icon: Mail, label: 'emailsNav', who: 'office' },
  ] },
  { id: 'outreach', label: 'navOutreach', pages: [
    { to: '/newsletter', icon: Newspaper, label: 'nlNav', who: 'office' },
    // The week's lunch menu: Claude reads the kitchen's PDF, the office sends it (pages/WeeklyMenu.jsx).
    { to: '/menu', icon: Utensils, label: 'menuNav', who: 'office' },
    { to: '/photos', icon: Images, label: 'photos', who: 'office' },
    // Visitors to pra.edu.vn, from Cloudflare Web Analytics (supabase/functions/web-stats).
    { to: '/website', icon: ChartColumn, label: 'webNav', who: 'office' },
  ] },
  { id: 'setup', label: 'navSetup', foot: true, pages: [
    { to: '/settings', icon: Settings, label: 'settings', who: 'office' },
    { to: '/teachers', icon: GraduationCap, label: 'teachers', who: 'head' },
    // Everyone's signatures for office accounts and head teachers; a teacher signs their own.
    { to: '/signatures', icon: Signature, label: 'sigNav', who: 'staff' },
    { to: '/handbook', icon: BookMarked, label: 'handbookNav', who: 'office' },
  ] },
]

/** The groups and pages somebody sees: `can` says yes or no for each `who`. */
export const navFor = (can) => NAV.map((s) => ({ ...s, pages: s.pages.filter((p) => can[p.who || 'all']) })).filter((s) => s.pages.length)

export const under = (pathname, to) => (to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`))

/** A group folds from its heading. A group of one page has nothing to gain, so it stays as it is. */
export const canFold = (s) => !!s.label && s.pages.length > 1

/** Whether a group is folded: as chosen on this device, and until then only an office account's Setup is. */
export const isFolded = (s, chosen = {}) => canFold(s) && (chosen[s.id] ?? (!!s.foot && s.pages.length > 2))

/** The rows a group shows: all of them, or, folded, only the page you are on. */
export const rowsOf = (s, chosen, pathname) => (isFolded(s, chosen) ? s.pages.filter((p) => under(pathname, p.to)) : s.pages)
