import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, FileSignature } from 'lucide-react'
import { db } from '../../lib/db'
import { useT } from '../../lib/i18n'
import { groupForms } from '../../lib/enrollmentReview'
import { tidyName } from '../../lib/names'

/**
 * On the office's Home, only while a website form is waiting for a student record: how many, whose,
 * and a link into the review of the first family. `forms` when the page has read them already;
 * without it the card reads them itself, and shows nothing if they cannot be read.
 */
export default function HomeFormsCard({ forms: given }) {
  const { t } = useT()
  const [own, setOwn] = useState(null)
  const self = given === undefined
  useEffect(() => {
    if (!self) return
    let on = true
    db.enrollments.list().then((rows) => on && setOwn(rows)).catch(() => {})
    return () => { on = false }
  }, [self])
  const families = groupForms((self ? own : given) || []).filter((g) => g.stage === 'record')
  const kids = families.flatMap((g) => g.kids).filter((k) => k.stage === 'record')
  if (!kids.length) return null
  return (
    <Link to={`/enrollments?review=${families[0].key}`} className="card group flex flex-wrap items-center gap-x-4 gap-y-3 !border-amber-300 p-4 transition-colors hover:!border-pra-blue sm:px-5">
      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-amber-100 text-amber-700"><FileSignature size={20} /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold text-slate-800">{t(kids.length === 1 ? 'erHomeOne' : 'erHome', { n: kids.length })}</span>
        <span className="block text-sm text-slate-500">{kids.map((k) => tidyName(k.form.student_name)).join(', ')}</span>
      </span>
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-pra-blue">{t('erHomeGo')} <ArrowRight size={15} /></span>
    </Link>
  )
}
