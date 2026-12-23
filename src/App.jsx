import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import Login from './pages/Login'
import Home from './pages/Home'
import Students from './pages/Students'
import Invoices from './pages/Invoices'
import InvoiceBuilder from './pages/InvoiceBuilder'
import InvoiceEditor from './pages/InvoiceEditor'
import PrintInvoice from './pages/PrintInvoice'
import PrintReceipt from './pages/PrintReceipt'
import SettingsPage from './pages/Settings'
import Reports from './pages/reports/Reports'
import ReportEditor from './pages/reports/ReportEditor'
import PrintReport from './pages/reports/PrintReport'
import PrintBatch from './pages/reports/PrintBatch'
import Teachers from './pages/reports/Teachers'
import ReportSettings from './pages/reports/ReportSettings'
import UpperSecondary from './pages/reports/UpperSecondary'
import Attendance from './pages/Attendance'
import PrintAttendance from './pages/PrintAttendance'
import Ecas from './pages/Ecas'
import PrintEca from './pages/PrintEca'
import PrintFees from './pages/PrintFees'
import PrintClassLists from './pages/PrintClassLists'
import PrintAdmissions from './pages/PrintAdmissions'
import Schedule from './pages/Schedule'
import Assessments from './pages/Assessments'
import Photos from './pages/photos/Photos'
import Leads from './pages/Leads'
import Enrollments from './pages/Enrollments'
import Emails from './pages/Emails'
import WebsiteStats from './pages/WebsiteStats'
import Todos from './pages/Todos'
import Incidents from './pages/Incidents'
import Lessons from './pages/Lessons'
import PrintIncident from './pages/PrintIncident'
import PrintEnrollment from './pages/PrintEnrollment'
import PhotoEvent from './pages/photos/PhotoEvent'
import PhotoPost from './pages/photos/PhotoPost'
import Handbook from './pages/Handbook'
import Newsletters from './pages/newsletter/Newsletters'
import NewsletterEditor from './pages/newsletter/NewsletterEditor'
import EyQuestions from './pages/newsletter/EyQuestions'
import Signatures from './pages/Signatures'
import TrialCalendar from './pages/TrialCalendar'
import StaffLog from './pages/StaffLog'
import PrintStaffLog from './pages/PrintStaffLog'
import Cover from './pages/Cover'
import PrintCover from './pages/PrintCover'
import { DataProvider } from './lib/DataContext'
import { AuthProvider, useAuth } from './lib/AuthContext'
import { Spinner } from './components/ui'

function Guard({ children }) {
  const { loading, session } = useAuth()
  const location = useLocation()
  if (loading) return <Spinner />
  if (!session) return <Navigate to="/login" replace state={{ from: location }} />
  return <DataProvider>{children}</DataProvider>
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
