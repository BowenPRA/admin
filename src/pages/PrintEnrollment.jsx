import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Printer } from 'lucide-react'
import { db } from '../lib/db'
import { useData } from '../lib/DataContext'
import { useT, tFor } from '../lib/i18n'
import { longDate } from '../lib/printFormat'
import {
  STUDENT_FIELDS, PARENT_FIELDS, PERSON_FIELDS, SCHOOL_FIELDS, DOC_KINDS, BACKGROUND_QUESTIONS, HEALTH_QUESTIONS, CONSENT, ID_FIELDS,
  showValue, birthdayLine, yesNo, isYes, enrollmentError,
} from '../lib/enrollment'
import { usePrintLang } from '../components/print/Sheets'
import { Checkbox, Empty, Spinner } from '../components/ui'

// One enrollment form on paper: every answer the parent sent, then (office choice)
// the ID details, the signature and the pictures uploaded with the form. The browser's
// print window saves it as a PDF; the page title becomes the file name.

const isPicture = (f) => /\.(jpe?g|png|webp|gif)$/i.test(f?.name || f?.path || '')
const DASH = '—'
/** Dates with the year, as on a paper form; the rest as written. */
const show = (v, kind, lang) => (kind === 'date' && /^\d{4}-\d{2}-\d{2}/.test(String(v || '')) ? longDate(new Date(`${String(v).slice(0, 10)}T00:00:00`), lang) : showValue(v, kind, lang))

function Section({ title, children, split }) {
  return (
    <section className={`mt-[5mm] ${split ? '' : 'break-inside-avoid'}`}>
      <h2 className="mb-[1.5mm] break-after-avoid border-b border-slate-300 pb-[0.8mm] text-[8pt] font-bold uppercase tracking-wider text-pra-navy">{title}</h2>
      {children}
    </section>
  )
}

function Pair({ label, children, wide }) {
  return (
    <div className={`grid break-inside-avoid grid-cols-[34mm_1fr] gap-x-[2mm] py-[0.7mm] ${wide ? 'col-span-2' : ''}`}>
      <dt className="text-[8pt] leading-snug text-slate-500">{label}</dt>
      <dd className="min-w-0 whitespace-pre-wrap break-words text-[9.5pt] leading-snug text-slate-900">{children || <span className="text-slate-300">{DASH}</span>}</dd>
    </div>
  )
}

function Fields({ fields, value, lang }) {
  const i = lang === 'vi' ? 1 : 0
  return fields.map(([key, label, kind]) => <Pair key={key} label={label[i]}>{show(value?.[key], kind, lang)}</Pair>)
}

function PeopleTable({ people, lang }) {
  const i = lang === 'vi' ? 1 : 0
  if (!people?.length) return <p className="text-[9.5pt] text-slate-300">{DASH}</p>
  return (
    <table className="w-full border-collapse text-[9pt]">
      <thead>
        <tr>{PERSON_FIELDS.map(([k, label]) => <th key={k} className="border-b border-slate-200 py-[0.8mm] pr-[2mm] text-left text-[7.5pt] font-semibold text-slate-500">{label[i]}</th>)}</tr>
      </thead>
      <tbody>
        {people.map((p, n) => (
          <tr key={n} className="break-inside-avoid">
            {PERSON_FIELDS.map(([k, , kind]) => <td key={k} className="break-words border-b border-slate-100 py-[1mm] pr-[2mm] align-top text-slate-900">{show(p?.[k], kind, lang) || DASH}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function YesNoGrid({ questions, answers, lang }) {
  const i = lang === 'vi' ? 1 : 0
  return (
    <div className="grid grid-cols-2 gap-x-[8mm]">
      {questions.map(([key, label]) => (
        <div key={key} className="flex break-inside-avoid items-baseline justify-between gap-[3mm] border-b border-slate-100 py-[0.9mm] text-[9pt]">
          <span className="text-slate-700">{label[i]}</span>
          <span className={isYes(answers?.[key]) ? 'font-bold text-slate-900' : 'text-slate-600'}>{yesNo(answers?.[key], lang) || DASH}</span>
        </div>
      ))}
    </div>
  )
}

export default function PrintEnrollment() {
  const { id } = useParams()
  const { t } = useT()
  const { loading, students } = useData()
  const [params, setParams] = useSearchParams()
  const { lang, setLang, setParam } = usePrintLang(params, setParams)
  const T = useMemo(() => tFor(lang), [lang])
  const withIds = params.get('ids') !== '0'
  const withPictures = params.get('pics') === '1'
  const [state, setState] = useState(null)

  useEffect(() => {
    let on = true
    const load = async () => {
      const e = await db.enrollments.get(id)
      if (!e) return { e: null, error: '' }
      // ID details, documents and signature: office accounts get the row, anyone else gets nothing.
      // A failed read is an error, not a form printed without its signature.
      const priv = await db.enrollments.private(id)
      const urls = await db.enrollments.fileUrls((priv?.files || []).map((f) => f.path).filter(Boolean)).catch(() => ({}))
      return { e, priv, urls, error: '' }
    }
    load().then((s) => on && setState(s)).catch((err) => on && setState({ e: null, error: enrollmentError(err) }))
    return () => { on = false }
  }, [id])

  const e = state?.e
  const title = T('enPrintTitle')
  useEffect(() => { if (e) document.title = `${title} – ${e.student_name}` }, [e, title])

  if (loading || !state) return <Spinner />
  if (!e) return <div className="p-6"><Empty text={state.error || t('enNotFound')} /></div>

  const i = lang === 'vi' ? 1 : 0
  const d = e.data || {}
  const student = (students || []).find((s) => s.id === e.student_id)
  const priv = state.priv
  const ids = priv?.ids || {}
  const files = Array.isArray(priv?.files) ? priv.files : []
  const signature = String(priv?.signature || '')
  const consent = CONSENT[e.photo_consent]
  const received = e.submitted_at || e.created_at
  const receivedText = received ? longDate(new Date(received), lang) : ''
  const face = files.find((f) => f.kind === 'photo' && isPicture(f) && state.urls?.[f.path])
  const pictures = files.filter((f) => f !== face && isPicture(f) && state.urls?.[f.path])
  const kindOf = (f) => DOC_KINDS[f.kind]?.[i]

  return (
    <div className="min-h-screen bg-slate-200 print:bg-white">
      <style>{'@page { size: A4 portrait; margin: 12mm; }'}</style>
      <div className="no-print sticky top-0 z-10 border-b border-slate-300 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[210mm] flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2">
          <Link to={params.get('back') === 'student' && e.student_id ? `/students?student=${e.student_id}` : `/enrollments?form=${e.id}`} className="btn-secondary"><ArrowLeft size={16} /> {t('back')}</Link>
          <div className="seg" role="group" aria-label={t('printLanguage')}>
            <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>English</button>
            <button type="button" aria-pressed={lang === 'vi'} onClick={() => setLang('vi')}>Tiếng Việt</button>
          </div>
          {priv && <Checkbox checked={withIds} onChange={(v) => setParam('ids', v ? '' : '0')} label={t('enPrintIds')} />}
          {priv && pictures.length > 0 && <Checkbox checked={withPictures} onChange={(v) => setParam('pics', v ? '1' : '')} label={t('enPrintPictures', { n: pictures.length })} />}
          <div className="flex-1" />
          <span className="hidden text-xs text-slate-500 lg:inline">{t('enPrintHint')}</span>
          <button className="btn-primary" onClick={() => window.print()}><Printer size={16} /> {t('print')}</button>
        </div>
      </div>

      <article className="mx-auto my-6 w-[210mm] max-w-full bg-white p-[14mm] text-slate-900 shadow-lg print:my-0 print:w-auto print:p-0 print:shadow-none" style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}>
        <header className="flex items-start justify-between gap-8">
          <div className="min-w-0">
            <div className="text-[7.5pt] font-bold uppercase tracking-[0.18em] text-pra-blue">{T('enPrintOverline')}</div>
            <h1 className="mt-[1mm] text-[22pt] font-black uppercase leading-none tracking-tight text-pra-navy">{title}</h1>
            <div className="mt-[2.2mm] text-[9pt] text-slate-500">{[e.applying_for, receivedText && T('enReceivedOn', { date: receivedText })].filter(Boolean).join('  ·  ')}</div>
          </div>
          <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Palm River Academy" className="h-[14mm] flex-none" />
        </header>
        <div className="ps-rule mt-[4mm]" />

        <Section title={T('enSecStudent')}>
          <div className="flex items-start gap-[6mm]">
            <dl className="grid min-w-0 flex-1 grid-cols-2 gap-x-[6mm]">
              {STUDENT_FIELDS.map(([key, label, kind]) => (
                <Pair key={key} label={label[i]} wide={key === 'address'}>{key === 'dob' ? birthdayLine(d.student?.dob, lang) : show(d.student?.[key], kind, lang)}</Pair>
              ))}
              {student?.student_code && <Pair label={T('studentCode')}>{student.student_code}</Pair>}
              {student?.level && <Pair label={T('level')}>{student.level}</Pair>}
            </dl>
            {face && <img src={state.urls[face.path]} alt="" className="h-[36mm] w-[28mm] flex-none rounded-[1.5mm] border border-slate-200 object-cover" />}
          </div>
        </Section>

        <Section title={T('enSecParents')} split>
          {d.parents?.length ? (
            <div className="grid grid-cols-2 gap-x-[6mm] gap-y-[3mm]">
              {d.parents.map((p, n) => (
                <div key={n} className="break-inside-avoid">
                  <div className="mb-[0.5mm] text-[7.5pt] font-semibold text-slate-500">{T('enParentN', { n: n + 1 })}</div>
                  <dl>
                    <Fields fields={PARENT_FIELDS} value={p} lang={lang} />
                    {withIds && priv && <Fields fields={ID_FIELDS} value={(ids.parents || [])[n]} lang={lang} />}
                  </dl>
                </div>
              ))}
            </div>
          ) : <p className="text-[9.5pt] text-slate-300">{DASH}</p>}
        </Section>

        <Section title={T('enSecEmergency')}><PeopleTable people={d.emergency} lang={lang} /></Section>
        <Section title={T('enSecPickup')}><PeopleTable people={d.pickup} lang={lang} /></Section>

        <Section title={T('enSecEducation')}>
          <dl>
            <Pair label={T('enSchools')}>
              {d.schools?.length > 0 && d.schools.map((s, n) => (
                <span key={n} className="block">
                  <span className="font-semibold">{s.name || DASH}</span>
                  {SCHOOL_FIELDS.filter(([k]) => s[k]).map(([k, label]) => `  ·  ${label[i]}: ${s[k]}`).join('')}
                </span>
              ))}
            </Pair>
            {d.school_language && <Pair label={T('enSchoolLang')}>{d.school_language}</Pair>}
          </dl>
          <YesNoGrid questions={BACKGROUND_QUESTIONS} answers={d.background} lang={lang} />
          <dl className="mt-[1mm]"><Pair label={T('enExplain')}>{d.background?.explain}</Pair></dl>
        </Section>

        <Section title={T('enSecHealth')}>
          <YesNoGrid questions={HEALTH_QUESTIONS} answers={d.health} lang={lang} />
          <dl className="mt-[1mm]">
            <Pair label={T('enExplain')}>{d.health?.explain}</Pair>
            <Pair label={T('enAllergies')}>{d.health?.allergies && <span className="font-semibold">{d.health.allergies}</span>}</Pair>
          </dl>
        </Section>

        <Section title={T('enSecConsent')}>
          <dl>
            <Pair label={T('enSecConsent')}>{consent && <><span className="font-semibold">{lang === 'vi' ? consent.vi : consent.en}</span>{`  ·  ${consent.hint[i].split('. ')[0].replace(/\.$/, '')}.`}</>}</Pair>
            <Pair label={T('enTerms')}>{d.terms}</Pair>
          </dl>
        </Section>

        {withIds && priv && (
          <Section title={T('enPrintIdsTitle')}>
            <dl className="grid grid-cols-2 gap-x-[6mm]">
              <Pair label={T('enBirthPlace')}>{ids.student?.place_of_birth}</Pair>
              <Pair label={ID_FIELDS[0][1][i]}>{ids.student?.id_number}</Pair>
              <Pair label={T('enFiles')} wide>{files.length > 0 && files.map((f) => [kindOf(f), f.name || f.path].filter(Boolean).join(': ')).join('\n')}</Pair>
            </dl>
          </Section>
        )}

        {priv && (
          <section className="mt-[7mm] flex break-inside-avoid items-end gap-[10mm]">
            <div className="w-[80mm]">
              <div className="flex h-[24mm] items-end justify-center border-b border-slate-400 pb-[1mm]">
                {signature.startsWith('data:image/') && <img src={signature} alt="" className="max-h-full max-w-full object-contain" />}
              </div>
              <div className="mt-[1mm] text-[8pt] text-slate-500">{T('enPrintSigned')}{d.parents?.[0]?.name ? `: ${d.parents[0].name}` : ''}</div>
            </div>
            <div className="w-[45mm]">
              <div className="flex h-[24mm] items-end border-b border-slate-400 pb-[1mm] text-[9.5pt]">{receivedText}</div>
              <div className="mt-[1mm] text-[8pt] text-slate-500">{T('enPrintDate')}</div>
            </div>
          </section>
        )}

        <footer className="mt-[8mm] flex justify-between gap-4 border-t border-slate-200 pt-[1.6mm] text-[7pt] text-slate-500">
          <span>Palm River Academy English Center  ·  The Current  ·  {T('enPrintConfidential')}</span>
          <span>{T('printedOn', { date: longDate(new Date(), lang) })}</span>
        </footer>

        {withPictures && pictures.map((f) => (
          <figure key={f.path} className="mt-[8mm] break-inside-avoid break-before-page">
            <figcaption className="mb-[2mm] text-[8pt] font-bold uppercase tracking-wider text-pra-navy">{[e.student_name, kindOf(f), f.name].filter(Boolean).join('  ·  ')}</figcaption>
            <img src={state.urls[f.path]} alt={f.name || ''} className="max-h-[235mm] max-w-full rounded-[1.5mm] border border-slate-200 object-contain" />
          </figure>
        ))}
      </article>
    </div>
  )
}
