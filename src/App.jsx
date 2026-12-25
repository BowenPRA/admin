import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import Login from './pages/Login'
import {
  Home, Students, Invoices, InvoiceBuilder, InvoiceEditor, PrintInvoice, PrintReceipt, SettingsPage,
  Reports, ReportEditor, PrintReport, PrintBatch, Teachers, ReportSettings, UpperSecondary,
  Attendance, PrintAttendance, Ecas, PrintEca, PrintFees, PrintClassLists, PrintAdmissions, Schedule, Assessments,
  Photos, PhotoEvent, PhotoPost, Leads, Enrollments, Emails, WebsiteStats, Todos, Incidents, PrintIncident, Lessons, PrintEnrollment,
  Handbook, Newsletters, NewsletterEditor, EyQuestions, Signatures, TrialCalendar, Birthdays, StaffLog, PrintStaffLog, Cover, PrintCover, WeeklyMenu, Pickups,
} from './pages'
import PageError from './components/PageError'
import { DataProvider } from './lib/DataContext'
import { AuthProvider, useAuth } from './lib/AuthContext'
import { Spinner } from './components/ui'

function Guard({ children }) {
  const { loading, session } = useAuth()
  const location = useLocation()
  if (loading) return <Spinner />
  if (!session) return <Navigate to="/login" replace state={{ from: location }} />
  // For the print pages, which have no menu around them; Layout has its own, inside the menu.
  return <DataProvider><PageError where={location.pathname}>{children}</PageError></DataProvider>
}

// Invoices, receipts and fee settings are for office accounts only.
function Office({ children }) {
  const { isOffice } = useAuth()
  return isOffice ? children : <Navigate to="/" replace />
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/print/invoice/:id" element={<Guard><Office><PrintInvoice /></Office></Guard>} />
        <Route path="/print/receipt/:id" element={<Guard><Office><PrintReceipt /></Office></Guard>} />
        <Route path="/print/report/:id" element={<Guard><PrintReport /></Guard>} />
        <Route path="/print/reports" element={<Guard><PrintBatch /></Guard>} />
        <Route path="/print/attendance" element={<Guard><PrintAttendance /></Guard>} />
        <Route path="/print/class-lists" element={<Guard><PrintClassLists /></Guard>} />
        <Route path="/print/eca" element={<Guard><PrintEca /></Guard>} />
        <Route path="/print/fees" element={<Guard><Office><PrintFees /></Office></Guard>} />
        <Route path="/print/admissions" element={<Guard><Office><PrintAdmissions /></Office></Guard>} />
        <Route path="/print/incident/:id" element={<Guard><PrintIncident /></Guard>} />
        <Route path="/print/enrollment/:id" element={<Guard><Office><PrintEnrollment /></Office></Guard>} />
        <Route path="/print/staff-log" element={<Guard><Office><PrintStaffLog /></Office></Guard>} />
        <Route path="/print/cover" element={<Guard><PrintCover /></Guard>} />
        <Route element={<Guard><Layout /></Guard>}>
          <Route index element={<Home />} />
          <Route path="/invoices" element={<Office><Invoices /></Office>} />
          <Route path="/invoices/new" element={<Office><InvoiceBuilder /></Office>} />
          <Route path="/invoices/:id" element={<Office><InvoiceEditor /></Office>} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/reports/settings" element={<ReportSettings />} />
          <Route path="/reports/upper-secondary" element={<UpperSecondary />} />
          <Route path="/reports/:id" element={<ReportEditor />} />
          <Route path="/teachers" element={<Teachers />} />
          <Route path="/signatures" element={<Signatures />} />
          <Route path="/students" element={<Students />} />
          <Route path="/trials" element={<TrialCalendar />} />
          <Route path="/birthdays" element={<Birthdays />} />
          <Route path="/pickups" element={<Office><Pickups /></Office>} />
          <Route path="/staff" element={<Office><StaffLog /></Office>} />
          <Route path="/cover" element={<Cover />} />
          <Route path="/leads" element={<Office><Leads /></Office>} />
          <Route path="/enrollments" element={<Office><Enrollments /></Office>} />
          <Route path="/emails" element={<Office><Emails /></Office>} />
          <Route path="/todo" element={<Office><Todos /></Office>} />
          <Route path="/incidents" element={<Incidents />} />
          <Route path="/lessons" element={<Lessons />} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/eca" element={<Ecas />} />
          <Route path="/schedule" element={<Schedule />} />
          <Route path="/assessments" element={<Assessments />} />
          <Route path="/photos" element={<Office><Photos /></Office>} />
          <Route path="/photos/post/:id" element={<Office><PhotoPost /></Office>} />
          <Route path="/photos/:id" element={<Office><PhotoEvent /></Office>} />
          <Route path="/website" element={<Office><WebsiteStats /></Office>} />
          <Route path="/settings" element={<Office><SettingsPage /></Office>} />
          <Route path="/menu" element={<Office><WeeklyMenu /></Office>} />
          <Route path="/newsletter" element={<Newsletters />} />
          <Route path="/newsletter/questions" element={<EyQuestions />} />
          <Route path="/newsletter/:id" element={<NewsletterEditor />} />
          <Route path="/handbook" element={<Office><Handbook /></Office>} />
          <Route path="/handbook/:chapter" element={<Office><Handbook /></Office>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </AuthProvider>
  )
}
