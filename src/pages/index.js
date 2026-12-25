import { lazyPage } from '../lib/lazyPage'

// Every page, each its own file (lib/lazyPage.js). The addresses are in App.jsx.
export const Home = lazyPage(() => import('./Home'))
export const Students = lazyPage(() => import('./Students'))
export const Invoices = lazyPage(() => import('./Invoices'))
export const InvoiceBuilder = lazyPage(() => import('./InvoiceBuilder'))
export const InvoiceEditor = lazyPage(() => import('./InvoiceEditor'))
export const PrintInvoice = lazyPage(() => import('./PrintInvoice'))
export const PrintReceipt = lazyPage(() => import('./PrintReceipt'))
export const SettingsPage = lazyPage(() => import('./Settings'))
export const Reports = lazyPage(() => import('./reports/Reports'))
export const ReportEditor = lazyPage(() => import('./reports/ReportEditor'))
export const PrintReport = lazyPage(() => import('./reports/PrintReport'))
export const PrintBatch = lazyPage(() => import('./reports/PrintBatch'))
export const Teachers = lazyPage(() => import('./reports/Teachers'))
export const ReportSettings = lazyPage(() => import('./reports/ReportSettings'))
export const UpperSecondary = lazyPage(() => import('./reports/UpperSecondary'))
export const Attendance = lazyPage(() => import('./Attendance'))
export const PrintAttendance = lazyPage(() => import('./PrintAttendance'))
export const Ecas = lazyPage(() => import('./Ecas'))
export const PrintEca = lazyPage(() => import('./PrintEca'))
export const PrintFees = lazyPage(() => import('./PrintFees'))
export const PrintClassLists = lazyPage(() => import('./PrintClassLists'))
export const PrintAdmissions = lazyPage(() => import('./PrintAdmissions'))
export const Schedule = lazyPage(() => import('./Schedule'))
export const Assessments = lazyPage(() => import('./Assessments'))
export const Photos = lazyPage(() => import('./photos/Photos'))
export const PhotoEvent = lazyPage(() => import('./photos/PhotoEvent'))
export const PhotoPost = lazyPage(() => import('./photos/PhotoPost'))
export const Leads = lazyPage(() => import('./Leads'))
export const Enrollments = lazyPage(() => import('./Enrollments'))
export const Emails = lazyPage(() => import('./Emails'))
export const WebsiteStats = lazyPage(() => import('./WebsiteStats'))
export const Todos = lazyPage(() => import('./Todos'))
export const Incidents = lazyPage(() => import('./Incidents'))
export const PrintIncident = lazyPage(() => import('./PrintIncident'))
export const Lessons = lazyPage(() => import('./Lessons'))
export const PrintEnrollment = lazyPage(() => import('./PrintEnrollment'))
export const Handbook = lazyPage(() => import('./Handbook'))
export const Newsletters = lazyPage(() => import('./newsletter/Newsletters'))
export const NewsletterEditor = lazyPage(() => import('./newsletter/NewsletterEditor'))
export const EyQuestions = lazyPage(() => import('./newsletter/EyQuestions'))
export const Signatures = lazyPage(() => import('./Signatures'))
export const TrialCalendar = lazyPage(() => import('./TrialCalendar'))
export const Birthdays = lazyPage(() => import('./Birthdays'))
export const StaffLog = lazyPage(() => import('./StaffLog'))
export const PrintStaffLog = lazyPage(() => import('./PrintStaffLog'))
export const Cover = lazyPage(() => import('./Cover'))
export const PrintCover = lazyPage(() => import('./PrintCover'))
export const WeeklyMenu = lazyPage(() => import('./WeeklyMenu'))
export const Pickups = lazyPage(() => import('./Pickups'))

// The pages in the side menu, by address.
const MENU = {
  '/': Home, '/students': Students, '/attendance': Attendance, '/trials': TrialCalendar, '/birthdays': Birthdays, '/pickups': Pickups, '/eca': Ecas, '/incidents': Incidents, '/todo': Todos,
  '/reports': Reports, '/schedule': Schedule, '/cover': Cover, '/assessments': Assessments, '/lessons': Lessons, '/newsletter': Newsletters,
  '/invoices': Invoices, '/leads': Leads, '/enrollments': Enrollments, '/emails': Emails, '/staff': StaffLog, '/photos': Photos, '/menu': WeeklyMenu, '/website': WebsiteStats,
  '/settings': SettingsPage, '/signatures': Signatures, '/teachers': Teachers, '/handbook': Handbook,
}
/** Starts fetching a menu page before it is opened. */
export const preloadPage = (path) => MENU[path]?.preload()
