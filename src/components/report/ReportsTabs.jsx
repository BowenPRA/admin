import { NavLink } from 'react-router-dom'

// The two parts of Reports: the progress reports, and Upper Secondary (comments and
// transcripts for the students on their own online courses, who get no report).
export default function ReportsTabs() {
  const tab = ({ isActive }) => `rounded-md px-3 py-1 transition-colors ${isActive ? 'bg-slate-800 text-white' : 'text-slate-600 hover:text-slate-900'}`
  return (
    <nav className="seg" aria-label="Reports">
      <NavLink to="/reports" end className={tab}>Progress reports</NavLink>
      <NavLink to="/reports/upper-secondary" className={tab}>Upper Secondary</NavLink>
    </nav>
  )
}
