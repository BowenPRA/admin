import { useState } from 'react'
import { useToast } from '../../lib/toast'
import { Link } from 'react-router-dom'
import { Plus, Trash2, ArrowUp, ArrowDown, Save, RotateCcw, ArrowLeft } from 'lucide-react'
import { useData } from '../../lib/DataContext'
import { useAuth } from '../../lib/AuthContext'
import { db } from '../../lib/db'
import { DEFAULT_REPORT_SETTINGS, TIERS, PERIODS } from '../../lib/report/defaults'
import { TITLE_FIELDS, GLOBAL_TITLE_FIELDS, reportStrings, reportTitle } from '../../lib/report/strings'
import { LEVELS as YEAR_GROUPS, PROGRAMS } from '../../lib/fees'
import { ICONS } from '../../components/report/icons'
import { Card, Field, TextInput, TextArea, Select, Checkbox, Empty, Spinner } from '../../components/ui'
import { useLeaveGuard } from '../../lib/useLeaveGuard'

const clone = (x) => JSON.parse(JSON.stringify(x))
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
const PROGRAM_NAMES = Object.fromEntries(PROGRAMS.map((p) => [p.id, p.en]))

export default function ReportSettings() {
  const { reportSettings, loading } = useData()
  const { isHead } = useAuth()
  if (!isHead) return <Empty text="Only the head teacher can change report settings." />
  if (loading || !reportSettings) return <Spinner />
  return <SettingsForm initial={reportSettings} />
}

function SettingsForm({ initial }) {
  const toast = useToast()
  const { refresh } = useData()
  const [s, setS] = useState(() => clone(initial))
  const [kept, setKept] = useState(() => JSON.stringify(initial)) // as saved, to know what is not
  useLeaveGuard(JSON.stringify(s) !== kept, 'Some report settings are not saved. Leave this page and lose them?')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  const set = (path, v) => setS((cur) => { const n = clone(cur); let o = n; const ks = path.split('.'); for (const k of ks.slice(0, -1)) o = o[k]; o[ks.at(-1)] = v; return n })
  const arr = (path) => path.split('.').reduce((o, k) => o[k], s)
  const move = (path, i, d) => { const a = clone(arr(path)); const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; set(path, a) }
  const del = (path, i) => set(path, arr(path).filter((_, j) => j !== i))
  const add = (path, item) => set(path, [...arr(path), item])
  const save = async () => {
    setBusy(true)
    try { await db.setReportSettings(s); setKept(JSON.stringify(s)); await refresh(); setMsg('Saved.'); setTimeout(() => setMsg(''), 3000) } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }
  const reset = () => { if (confirm('Reset every report setting to the built-in defaults? Nothing is saved until you press Save.')) setS(clone(DEFAULT_REPORT_SETTINGS)) }
  const iconOpts = Object.keys(ICONS).map((k) => ({ value: k, label: k }))

  return (
    <div className="space-y-5">
      <div className="sticky top-[var(--header-h,0px)] z-30 -mx-4 flex items-center gap-2 border-b border-slate-200 bg-[#f5f7fa]/95 px-4 py-2 backdrop-blur">
        <Link to="/reports" className="btn-ghost"><ArrowLeft size={16} /></Link>
        <h1 className="mr-auto text-2xl font-black text-slate-800">Report settings</h1>
        {msg && <span className="text-sm font-semibold text-green-700">{msg}</span>}
        <button className="btn-secondary" onClick={reset}><RotateCcw size={16} /> Defaults</button>
        <button className="btn-primary" onClick={save} disabled={busy}><Save size={16} /> Save</button>
      </div>

      <Card title="Wording" subtitle="Printed on every report.">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Document title"><TextInput value={s.org.docTitle} onChange={(v) => set('org.docTitle', v)} /></Field>
          <Field label="Document title (Vietnamese)"><TextInput value={s.org.docTitle_vi} onChange={(v) => set('org.docTitle_vi', v)} /></Field>
          <Field label="Tagline (motto)" hint="Not printed on the report since 23 October 2026."><TextInput value={s.org.tagline} onChange={(v) => set('org.tagline', v)} /></Field>
          <Field label="Footer line (legal name)"><TextInput value={s.org.legalLine} onChange={(v) => set('org.legalLine', v)} /></Field>
          <Field label="Closing message" className="sm:col-span-2" hint="Prints at the left of the footer. {nickname} is replaced by the student's legal first name. Leave blank to print none."><TextInput value={s.org.closing} onChange={(v) => set('org.closing', v)} /></Field>
          <Field label="Closing message (Vietnamese report)" className="sm:col-span-2"><TextInput value={s.org.closing_vi || ''} onChange={(v) => set('org.closing_vi', v)} /></Field>
        </div>
      </Card>

      <Card title="Year and reporting periods" subtitle="Reports are grouped by period. Dates decide which period is selected by default: a period stays selected until its reports go out, even once the next one has started.">
        <Field label="Academic year" className="mb-3 max-w-xs"><TextInput value={s.schoolYear} onChange={(v) => set('schoolYear', v)} /></Field>
        <div className="space-y-2">
          {s.periods.map((p, i) => (
            <div key={i} className="grid items-end gap-2 sm:grid-cols-[60px_1fr_1fr_1fr_1fr_auto]">
              <Field label="#"><TextInput value={p.index} onChange={(v) => set(`periods.${i}.index`, Number(v) || i + 1)} /></Field>
              <Field label="Label"><TextInput value={p.label} onChange={(v) => set(`periods.${i}.label`, v)} /></Field>
              <Field label="Start"><TextInput type="date" value={p.start} onChange={(v) => set(`periods.${i}.start`, v)} /></Field>
              <Field label="End"><TextInput type="date" value={p.end} onChange={(v) => set(`periods.${i}.end`, v)} /></Field>
              <Field label="Reports go out"><TextInput type="date" value={p.reports || PERIODS.find((x) => Number(x.index) === Number(p.index))?.reports || ''} onChange={(v) => set(`periods.${i}.reports`, v)} /></Field>
              <button className="btn-ghost" onClick={() => del('periods', i)}><Trash2 size={16} /></button>
            </div>
          ))}
          <button className="btn-secondary text-xs" onClick={() => add('periods', { index: s.periods.length + 1, label: `Quarter ${s.periods.length + 1}`, start: '', end: '' })}><Plus size={14} /> Add period</button>
        </div>
      </Card>

      <Card title="Progress levels" subtitle="The scale used for every learning area and learner skill, listed from first steps to the top, in the order the key prints. The value is how a level is saved on reports, so do not change it once reports use it.">
        <div className="space-y-3">
          {s.levels.map((l, i) => (
            <div key={i} className="grid gap-2 rounded-xl border border-slate-200 p-3 sm:grid-cols-[50px_60px_1fr_1fr_90px]">
              <Field label="Value"><TextInput value={l.value} onChange={(v) => set(`levels.${i}.value`, Number(v))} /></Field>
              <Field label="Code"><TextInput value={l.code} onChange={(v) => set(`levels.${i}.code`, v.slice(0, 2))} /></Field>
              <Field label="Name"><TextInput value={l.name} onChange={(v) => set(`levels.${i}.name`, v)} /></Field>
              <Field label="Vietnamese"><TextInput value={l.name_vi} onChange={(v) => set(`levels.${i}.name_vi`, v)} /></Field>
              <Field label="Colour"><input type="color" className="input h-[38px] p-1" value={l.color} onChange={(e) => set(`levels.${i}.color`, e.target.value)} /></Field>
              <Field label="For teachers (a few words)" className="sm:col-span-2" hint="Shown when a teacher picks a level."><TextInput value={l.short || ''} onChange={(v) => set(`levels.${i}.short`, v)} /></Field>
              <Field label="For teachers (Vietnamese)" className="sm:col-span-3"><TextInput value={l.short_vi || ''} onChange={(v) => set(`levels.${i}.short_vi`, v)} /></Field>
              <Field label="Description" className="sm:col-span-5" hint="Printed under the name in the level key on every report. About 55 characters fits on two lines; longer ones make the key taller."><TextArea rows={2} value={l.desc} onChange={(v) => set(`levels.${i}.desc`, v)} /></Field>
              <Field label="Description (Vietnamese)" className="sm:col-span-5" hint="Printed in the key on Vietnamese reports."><TextArea rows={2} value={l.desc_vi} onChange={(v) => set(`levels.${i}.desc_vi`, v)} /></Field>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Learning areas" subtitle="The tier decides what teachers write and how it prints: academic (level, review score, individual comment and course description), specialist (level and individual comment) or vocational (level and a course description shared by the year group, an individual comment where ticked, or a level only where the area has a fixed description). The key gives teachers their permissions, so avoid renaming keys once reports exist.">
        <div className="space-y-3">
          {s.subjects.map((sub, i) => (
            <div key={i} className="grid gap-2 rounded-xl border border-slate-200 p-3 sm:grid-cols-[1fr_1fr_1fr_130px_120px_auto]">
              <Field label="Name"><TextInput value={sub.name} onChange={(v) => set(`subjects.${i}.name`, v)} /></Field>
              <Field label="Vietnamese"><TextInput value={sub.name_vi} onChange={(v) => set(`subjects.${i}.name_vi`, v)} /></Field>
              <Field label="Key"><TextInput value={sub.key} onChange={(v) => set(`subjects.${i}.key`, slug(v))} /></Field>
              <Field label="Tier"><Select value={sub.kind} onChange={(v) => set(`subjects.${i}.kind`, v)} options={TIERS.map((t) => ({ value: t.key, label: `${t.short} (${{ academic: 'comment + description', specialist: 'comment', vocational: 'description' }[t.key]})` }))} /></Field>
              <Field label="Icon"><Select value={sub.icon} onChange={(v) => set(`subjects.${i}.icon`, v)} options={iconOpts} /></Field>
              <div className="flex items-end gap-1 pb-1">
                <button className="btn-ghost px-2" onClick={() => move('subjects', i, -1)}><ArrowUp size={14} /></button>
                <button className="btn-ghost px-2" onClick={() => move('subjects', i, 1)}><ArrowDown size={14} /></button>
                <button className="btn-ghost px-2 text-red-500" onClick={() => del('subjects', i)}><Trash2 size={14} /></button>
              </div>
              <div className="sm:col-span-6">
                <div className="label">Only for year groups <span className="font-normal normal-case text-slate-400">{(sub.yearGroups || []).length ? '' : '(none ticked: every year group in its template)'}</span></div>
                <div className="flex flex-wrap gap-1">
                  {YEAR_GROUPS.map((g) => {
                    const on = (sub.yearGroups || []).includes(g)
                    return <button key={g} type="button" aria-pressed={on} onClick={() => set(`subjects.${i}.yearGroups`, on ? sub.yearGroups.filter((x) => x !== g) : [...(sub.yearGroups || []), g])}
                      className={`chip ${on ? 'bg-sky-500 text-white' : 'bg-slate-100 text-slate-500 hover:bg-sky-100'}`}>{g}</button>
                  })}
                </div>
              </div>
              {sub.kind === 'academic' && <div className="sm:col-span-6"><Checkbox checked={sub.scored !== false} onChange={(v) => set(`subjects.${i}.scored`, v)} label="Has scores (Q1–Q4 quarterly reviews and the end-of-year summative assessment)" /></div>}
              {sub.kind === 'academic' && sub.scored !== false && (
                <div className="grid gap-2 sm:col-span-6 sm:grid-cols-2">
                  <Field label="Name in the scores table" hint="Optional. The scores table has a narrow column: a name longer than about two short lines needs a shorter label here."><TextInput value={sub.short || ''} onChange={(v) => set(`subjects.${i}.short`, v)} /></Field>
                  <Field label="Name in the scores table (Vietnamese)"><TextInput value={sub.short_vi || ''} onChange={(v) => set(`subjects.${i}.short_vi`, v)} /></Field>
                </div>
              )}
              {sub.kind === 'vocational' && <div className="sm:col-span-6"><Checkbox checked={!!sub.comment} onChange={(v) => set(`subjects.${i}.comment`, v)} label="Individual comment for each student instead of the course description (still prints with the vocational areas)" /></div>}
              {sub.kind === 'vocational' && !sub.comment && (
                <div className="grid gap-2 sm:col-span-6 sm:grid-cols-2">
                  <Field label="Fixed course description" hint="Optional. Prints on every report with this area, every quarter, so teachers only pick a level and nobody writes a description. Leave blank for one written each quarter. About 250 characters matches the other course descriptions (Movement's); up to about 370 fits.">
                    <TextArea rows={4} value={sub.description || ''} onChange={(v) => set(`subjects.${i}.description`, v)} />
                  </Field>
                  <Field label="Fixed course description (Vietnamese)" hint="Printed on Vietnamese reports.">
                    <TextArea rows={4} value={sub.description_vi || ''} onChange={(v) => set(`subjects.${i}.description_vi`, v)} />
                  </Field>
                </div>
              )}
              {sub.kind === 'vocational' && !sub.comment && (
                <div className="sm:col-span-6">
                  <div className="label">Specialist area instead in <span className="font-normal normal-case text-slate-400">(ticked year groups: an individual comment on each student, printed with the specialist areas; Movement in Year 7)</span></div>
                  <div className="flex flex-wrap gap-1">
                    {((sub.yearGroups || []).length ? sub.yearGroups : YEAR_GROUPS).map((g) => {
                      const on = (sub.specialistIn || []).includes(g)
                      return <button key={g} type="button" aria-pressed={on} onClick={() => set(`subjects.${i}.specialistIn`, on ? sub.specialistIn.filter((x) => x !== g) : [...(sub.specialistIn || []), g])}
                        className={`chip ${on ? 'bg-violet-500 text-white' : 'bg-slate-100 text-slate-500 hover:bg-violet-100'}`}>{g}</button>
                    })}
                  </div>
                </div>
              )}
            </div>
          ))}
          <button className="btn-secondary text-xs" onClick={() => add('subjects', { key: `subject_${s.subjects.length + 1}`, kind: 'specialist', name: 'New area', name_vi: '', icon: 'star', scored: false })}><Plus size={14} /> Add learning area</button>
        </div>
      </Card>

      <Card title="Report templates" subtitle="Which learning areas a report contains, by stage. A student's year group decides which template they get; a Global Program student gets the Global Program template.">
        <div className="space-y-4">
          {Object.keys(s.templates || {}).map((k) => {
            const t = s.templates[k]
            const toggleArea = (key) => (on) => set(`templates.${k}.areas`, on ? s.subjects.map((x) => x.key).filter((x) => x === key || (t.areas || []).includes(x)) : (t.areas || []).filter((x) => x !== key))
            // A program's template (Global Program) is chosen by the student's Program and takes its
            // areas, learner skills and limits from the year group's template: only its wording is set here.
            if (t.forProgram) return (
              <div key={k} className="rounded-xl border border-teal-200 bg-teal-50/30 p-3">
                <div className="grid gap-2 sm:grid-cols-3">
                  <Field label="Template name"><TextInput value={t.name} onChange={(v) => set(`templates.${k}.name`, v)} /></Field>
                  <Field label="Program name (emails)"><TextInput value={t.program || ''} onChange={(v) => set(`templates.${k}.program`, v)} /></Field>
                  <Field label="Program name (Vietnamese)"><TextInput value={t.program_vi || ''} onChange={(v) => set(`templates.${k}.program_vi`, v)} /></Field>
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  For students whose Program on the Students page is {PROGRAM_NAMES[t.forProgram] || t.forProgram}, whatever their year group.{t.layout === 'global'
                    ? <> The report has a page of its own: the stay's dates and length, the homeroom comment, {reportTitle(t, 'skills', 'en')} (the ratings below; Nursery and Kindergarten rate their own report's learner skills under {reportTitle(t, 'skillsEarly', 'en')} unless a list is set below), {t.byTeacher
                      ? <>{reportTitle(t, 'subjects', 'en')} (a row for each teacher: a level for each of their classes, then one comment and next steps for all of them, {t.nextSteps} characters of the limit for next steps)</>
                      : <>Subjects (for each area that takes a comment on the year group's report: a level, a comment and next steps, sharing that area's characters, {t.nextSteps} of them for next steps)</>}, and {reportTitle(t, 'alsoJoined', 'en')} (a level only{t.byTeacher ? ': Movement and Presentation & Play' : ' for the other areas'}). No review scores and no course descriptions.</>
                    : <> Each report has the learning areas, learner skills and character limits of the student's year-group template: one comment on each area that takes a comment, a level on the others, no review scores and no course descriptions.</>}
                  {(t.optional || []).length > 0 && ` The ${(t.optional || []).map((p) => ({ homeroom: 'homeroom comment', skills: t.layout === 'global' ? 'ratings' : 'learner skills' })[p] || p).join(' and the ')} ${(t.optional || []).length > 1 ? 'are' : 'is'} optional: left empty, ${(t.optional || []).length > 1 ? 'they are' : 'it is'} left off the page.`}
                </p>
                {t.layout === 'global' && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <Field label="Title"><TextInput value={t.docTitle || ''} onChange={(v) => set(`templates.${k}.docTitle`, v)} /></Field>
                    <Field label="Title (Vietnamese)"><TextInput value={t.docTitle_vi || ''} onChange={(v) => set(`templates.${k}.docTitle_vi`, v)} /></Field>
                    <Field label="Closing line" hint="{nickname} is the student's first name"><TextInput value={t.closing || ''} onChange={(v) => set(`templates.${k}.closing`, v)} /></Field>
                    <Field label="Closing line (Vietnamese)"><TextInput value={t.closing_vi || ''} onChange={(v) => set(`templates.${k}.closing_vi`, v)} /></Field>
                  </div>
                )}
                <div className="mt-3">
                  <div className="label">Questions the teachers answer <span className="font-normal normal-case text-slate-400">(shown above the comment box, or above next steps when ticked; not printed)</span></div>
                  <div className="space-y-2">
                    {(t.prompts || []).map((p, i) => (
                      <div key={i} className={`grid gap-2 ${t.layout === 'global' ? 'sm:grid-cols-[14rem_1fr_auto_auto]' : 'sm:grid-cols-[14rem_1fr_auto]'} items-center`}>
                        <TextInput value={p.title} onChange={(v) => set(`templates.${k}.prompts.${i}.title`, v)} />
                        <TextInput value={p.question} onChange={(v) => set(`templates.${k}.prompts.${i}.question`, v)} />
                        {t.layout === 'global' && <Checkbox checked={p.part === 'next'} label="Next steps" onChange={(on) => set(`templates.${k}.prompts.${i}.part`, on ? 'next' : '')} />}
                        <button className="btn-ghost" onClick={() => set(`templates.${k}.prompts`, t.prompts.filter((_, j) => j !== i))}><Trash2 size={16} /></button>
                      </div>
                    ))}
                    <button className="btn-secondary text-xs" onClick={() => set(`templates.${k}.prompts`, [...(t.prompts || []), { title: '', question: '' }])}><Plus size={14} /> Add a question</button>
                  </div>
                </div>
                {t.layout === 'global' && (<>
                  <details className="mt-3 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2">
                    <summary className="cursor-pointer text-sm font-semibold text-slate-600">The ratings <span className="font-normal text-slate-400">({reportTitle(t, 'skills', 'en')} for Years 1 and up; Nursery and Kindergarten below)</span></summary>
                    <div className="mt-2 space-y-3">
                      {Array.isArray(t.skillGroups) && <SkillGroupsEditor groups={t.skillGroups} path={`templates.${k}.skillGroups`} set={set} add={add} del={del} iconOpts={iconOpts} />}
                      {/* Nursery and Kindergarten: their own report's learner skills (Bowen, 19 November 2026), or a list of their own. */}
                      <Checkbox checked={!Array.isArray(t.skillGroupsEarly)} label="Nursery and Kindergarten rate the learner skills of their own Early Years report (the same as on their regular reports)"
                        onChange={(on) => setS((cur) => { const n = clone(cur); if (on) delete n.templates[k].skillGroupsEarly; else n.templates[k].skillGroupsEarly = clone(Object.values(cur.templates || {}).find((x) => !x.forProgram && (x.yearGroups || []).includes('Nursery'))?.skillGroups || cur.skillGroups); return n })} />
                      {Array.isArray(t.skillGroupsEarly) && <SkillGroupsEditor groups={t.skillGroupsEarly} path={`templates.${k}.skillGroupsEarly`} set={set} add={add} del={del} iconOpts={iconOpts} />}
                    </div>
                  </details>
                  <details className="mt-3 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2">
                    <summary className="cursor-pointer text-sm font-semibold text-slate-600">Headings on these reports</summary>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {GLOBAL_TITLE_FIELDS.map((f) => (<div key={f.key} className="contents">
                        <Field label={f.label}><TextInput value={t.titles?.[f.key] || ''} placeholder={reportStrings('en').titles[f.key]} onChange={(v) => set(`templates.${k}.titles`, { ...(t.titles || {}), [f.key]: v })} /></Field>
                        <Field label={`${f.label} (Vietnamese)`}><TextInput value={t.titles?.[`${f.key}_vi`] || ''} placeholder={reportStrings('vi').titles[f.key]} onChange={(v) => set(`templates.${k}.titles`, { ...(t.titles || {}), [`${f.key}_vi`]: v })} /></Field>
                      </div>))}
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{'{nickname}'} is replaced by the student's first name.</p>
                  </details>
                </>)}
              </div>
            )
            return (
              <div key={k} className="rounded-xl border border-slate-200 p-3">
                <div className="grid gap-2 sm:grid-cols-4">
                  <Field label="Template name"><TextInput value={t.name} onChange={(v) => set(`templates.${k}.name`, v)} /></Field>
                  <Field label="Program line (header badge)"><TextInput value={t.program || ''} onChange={(v) => set(`templates.${k}.program`, v)} /></Field>
                  <Field label="Program line (Vietnamese)"><TextInput value={t.program_vi || ''} onChange={(v) => set(`templates.${k}.program_vi`, v)} /></Field>
                  <div className="flex items-end justify-end pb-1"><button className="btn-danger text-xs" onClick={() => { if (confirm(`Remove template "${t.name}"?`)) setS((cur) => { const n = clone(cur); delete n.templates[k]; return n }) }}><Trash2 size={14} /> Remove</button></div>
                </div>
                <div className="mt-3 grid gap-4 sm:grid-cols-3">
                  <div>
                    <div className="label">Year groups</div><div className="grid grid-cols-2 gap-1">{YEAR_GROUPS.map((g) => <Checkbox key={g} checked={(t.yearGroups || []).includes(g)} onChange={(on) => set(`templates.${k}.yearGroups`, on ? [...(t.yearGroups || []), g] : t.yearGroups.filter((x) => x !== g))} label={g} />)}</div>
                    {(t.yearGroups || []).length > 0 && (<>
                      <div className="label mt-3">Progress review scores for <span className="font-normal normal-case text-slate-400">{Array.isArray(t.scoreYearGroups) ? '' : '(every year group)'}</span></div>
                      <div className="flex flex-wrap gap-1">
                        {YEAR_GROUPS.filter((g) => t.yearGroups.includes(g)).map((g) => {
                          const on = !Array.isArray(t.scoreYearGroups) || t.scoreYearGroups.includes(g)
                          const current = Array.isArray(t.scoreYearGroups) ? t.scoreYearGroups : t.yearGroups
                          return <button key={g} type="button" aria-pressed={on} onClick={() => set(`templates.${k}.scoreYearGroups`, on ? current.filter((x) => x !== g) : [...current, g])}
                            className={`chip ${on ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-500 hover:bg-teal-100'}`}>{g}</button>
                        })}
                      </div>
                      <p className="mt-1 text-xs text-slate-400">Year groups without review scores print the learner skills across the full width instead.</p>
                    </>)}
                  </div>
                  <div className="sm:col-span-2">
                    <div className="label">Learning areas</div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {TIERS.map((tier) => (
                        <div key={tier.key}>
                          <div className="mb-1 text-xs font-semibold text-slate-500">{tier.short}</div>
                          <div className="grid gap-1">
                            {s.subjects.filter((sub) => sub.kind === tier.key).map((sub) => <Checkbox key={sub.key} checked={(t.areas || []).includes(sub.key)} onChange={toggleArea(sub.key)} label={`${sub.name}${(sub.yearGroups || []).length ? ` (${sub.yearGroups.join(', ')})` : ''}`} />)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <details className="mt-3 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2" open={!!t.titles && Object.values(t.titles).some(Boolean)}>
                  <summary className="cursor-pointer text-sm font-semibold text-slate-600">Headings on these reports <span className="font-normal text-slate-400">(optional: blank uses the standard wording)</span></summary>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {TITLE_FIELDS.map((f) => (<div key={f.key} className="contents">
                      <Field label={f.label}><TextInput value={t.titles?.[f.key] || ''} placeholder={reportStrings('en').titles[f.key]} onChange={(v) => set(`templates.${k}.titles`, { ...(t.titles || {}), [f.key]: v })} /></Field>
                      <Field label={`${f.label} (Vietnamese)`}><TextInput value={t.titles?.[`${f.key}_vi`] || ''} placeholder={reportStrings('vi').titles[f.key]} onChange={(v) => set(`templates.${k}.titles`, { ...(t.titles || {}), [`${f.key}_vi`]: v })} /></Field>
                    </div>))}
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{'{nickname}'} is replaced by the student's first name and {'{yearGroup}'} by the year group.</p>
                </details>
                <div className="mt-3">
                  <Checkbox checked={Array.isArray(t.skillGroups)} label="Its own learner skills (instead of the shared list below)"
                    onChange={(on) => setS((cur) => { const n = clone(cur); if (on) n.templates[k].skillGroups = clone(cur.skillGroups); else delete n.templates[k].skillGroups; return n })} />
                  {Array.isArray(t.skillGroups) && <div className="mt-2"><SkillGroupsEditor groups={t.skillGroups} path={`templates.${k}.skillGroups`} set={set} add={add} del={del} iconOpts={iconOpts} /></div>}
                </div>
              </div>
            )
          })}
          <button className="btn-secondary text-xs" onClick={() => { const name = prompt('Template name (e.g. Primary)'); if (!name) return; const key = slug(name); setS((cur) => ({ ...cur, templates: { ...cur.templates, [key]: { key, name, program: `${name} Program`, yearGroups: [], areas: [] } } })) }}><Plus size={14} /> Add template</button>
        </div>
      </Card>

      <Card title="Learner skills (How I learn)" subtitle="Shared by every template that does not have its own learner skills.">
        <SkillGroupsEditor groups={s.skillGroups} path="skillGroups" set={set} add={add} del={del} iconOpts={iconOpts} />
      </Card>

      <Card title="Signature lines" subtitle="Roles printed at the bottom of each report. Names are filled in per report.">
        <div className="space-y-2">
          {s.signatures.map((sg, i) => (
            <div key={i} className="flex items-center gap-2"><TextInput value={sg.role} onChange={(v) => set(`signatures.${i}.role`, v)} /><button className="btn-ghost text-red-500" onClick={() => del('signatures', i)}><Trash2 size={16} /></button></div>
          ))}
          <button className="btn-secondary text-xs" onClick={() => add('signatures', { role: 'Principal', name: '' })}><Plus size={14} /> Add signature line</button>
        </div>
      </Card>

      <Card title="Helping teachers" subtitle="Teachers who help in a class another teacher leads. On a card they share, the printed report names only the other teacher (Technology in Year 3 prints “Mr. Caleb”, not “Mr. Caleb & Ms. Thắm V”). Where a helping teacher is the only one, they still print.">
        <Field label="Emails or names, as on the Teachers page, separated by commas">
          <NamesInput value={s.assistants || []} onChange={(v) => set('assistants', v)} />
        </Field>
      </Card>
    </div>
  )
}

const namesIn = (text) => text.split(',').map((x) => x.trim()).filter(Boolean)
/** Names separated by commas. The text stays as typed: put back together from the names at every key, it lost the space in "Thắm V" and would not let a comma go. */
function NamesInput({ value, onChange }) {
  const [text, setText] = useState(value.join(', '))
  const [prev, setPrev] = useState(value)
  if (value !== prev) { setPrev(value); if (namesIn(text).join() !== value.join()) setText(value.join(', ')) }
  return <TextInput value={text} onChange={(v) => { setText(v); onChange(namesIn(v)) }} />
}

/** Learner skill groups at `path` (the shared list, or a template's own). */
function SkillGroupsEditor({ groups, path, set, add, del, iconOpts }) {
  return (
    <div className="space-y-4">
      {groups.map((g, gi) => (
        <div key={gi} className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <Field label="Group"><TextInput value={g.name} onChange={(v) => set(`${path}.${gi}.name`, v)} /></Field>
            <Field label="Vietnamese"><TextInput value={g.name_vi} onChange={(v) => set(`${path}.${gi}.name_vi`, v)} /></Field>
            <button className="btn-ghost self-end text-red-500" onClick={() => del(path, gi)}><Trash2 size={16} /></button>
          </div>
          <div className="mt-2 space-y-2">
            {g.items.map((it, ii) => (
              <div key={ii} className="grid gap-2 sm:grid-cols-[1fr_1fr_140px_120px_auto]">
                <TextInput value={it.name} onChange={(v) => set(`${path}.${gi}.items.${ii}.name`, v)} placeholder="Skill" />
                <TextInput value={it.name_vi} onChange={(v) => set(`${path}.${gi}.items.${ii}.name_vi`, v)} placeholder="Vietnamese" />
                <TextInput value={it.key} onChange={(v) => set(`${path}.${gi}.items.${ii}.key`, slug(v))} placeholder="key" />
                <Select value={it.icon} onChange={(v) => set(`${path}.${gi}.items.${ii}.icon`, v)} options={iconOpts} />
                <button className="btn-ghost px-2 text-red-500" onClick={() => del(`${path}.${gi}.items`, ii)}><Trash2 size={14} /></button>
              </div>
            ))}
            <button className="btn-secondary text-xs" onClick={() => add(`${path}.${gi}.items`, { key: `skill_${Date.now() % 10000}`, name: '', name_vi: '', icon: 'star' })}><Plus size={14} /> Add skill</button>
          </div>
        </div>
      ))}
      <button className="btn-secondary text-xs" onClick={() => add(path, { key: `group_${groups.length + 1}`, name: 'New group', name_vi: '', items: [] })}><Plus size={14} /> Add group</button>
    </div>
  )
}
