import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ClipboardCopy } from 'lucide-react'
import { Modal, Segmented, Spinner } from '../ui'
import { EY_CLASSES, EY_CLASS_KEYS, EY_FORMS, answersText, classAnswers, copyHeading, progress, questionKey } from '../../lib/newsletter/eyQuestions'
import { answerId, listAnswers } from '../../lib/newsletter/eyAnswers'
import { issueLabel } from '../../lib/newsletter/dates'
import { Note } from './bits'

/**
 * In an Early Years issue: what the Nursery and Kindergarten teachers answered for its
 * week (Newsletter > Early Years questions), section by section, with a Copy button on
 * each, to write the newsletter's sections from.
 */
export default function EyAnswersPanel({ issue, onClose, toast, L, lang }) {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const [classKey, setClassKey] = useState('nursery')
  useEffect(() => {
    let on = true
    listAnswers({ school_year: issue.school_year, quarter: issue.quarter })
      .then((list) => { if (on) setRows(new Map(list.filter((r) => Number(r.week) === Number(issue.week)).map((r) => [answerId(r.week, r.class_key, r.question), r]))) })
      .catch((e) => { if (on) { setRows(new Map()); setError(e.message || String(e)) } })
    return () => { on = false }
  }, [issue.school_year, issue.quarter, issue.week])

  const get = (ck) => classAnswers(ck, (c, k) => rows?.get(answerId(issue.week, c, k))?.answer)
  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); toast(L('Copied. Paste it into a section.', 'Đã sao chép. Dán vào một mục.')) } catch { toast.error(L('The browser did not allow copying.', 'Trình duyệt không cho sao chép.')) }
  }
  const cls = EY_CLASSES[classKey]
  const form = EY_FORMS[classKey]
  const label = issueLabel(issue, lang === 'vi' ? 'vi' : 'en')
  return (
    <Modal open wide onClose={onClose} title={L("Teachers' answers", 'Câu trả lời của giáo viên')}
      subtitle={L(`The Early Years questions for ${label}, as the teachers answered them`, `Câu hỏi Early Years của ${label}, theo câu trả lời của giáo viên`)}
      footer={<Link to={`/newsletter/questions?q=${issue.quarter}&w=${issue.week}&c=${classKey}`} className="btn-secondary">{L('Open the questions', 'Mở trang câu hỏi')}<ArrowRight size={15} /></Link>}>
      {!rows ? <Spinner /> : (
        <div className="space-y-3">
          {error && <Note tone="red">{error}</Note>}
          <div className="flex flex-wrap items-center gap-2">
            <Segmented value={classKey} onChange={setClassKey} options={EY_CLASS_KEYS.map((k) => {
              const pr = progress(k, get(k))
              return { value: k, label: `${EY_CLASSES[k].emoji} ${EY_CLASSES[k].name} · ${pr.done}/${pr.total}` }
            })} />
            <button type="button" className="btn-secondary ml-auto" disabled={!progress(classKey, get(classKey)).done} onClick={() => copy(answersText(classKey, get(classKey), `${cls.emoji} ${cls.name}`))}><ClipboardCopy size={16} />{L(`Copy all of ${cls.name}`, `Sao chép cả ${cls.name}`)}</button>
          </div>
          {form.map((s) => {
            const lines = s.questions.map((qq) => ({ qq, text: String(get(classKey)(questionKey(s, qq)) || '').trim() }))
            const any = lines.some((x) => x.text)
            return (
              <section key={s.key} className={`rounded-xl border p-3 ${any ? 'border-slate-200 bg-white' : 'border-dashed border-slate-200 bg-slate-50/60'}`}>
                <div className="flex items-center gap-2">
                  <b className="text-sm text-slate-800">{s.emoji} {s.en}</b>
                  {s.shared && <span className="text-xs text-slate-400">{L('one answer for both classes', 'một câu trả lời cho cả hai lớp')}</span>}
                  {any ? <button type="button" className="btn-ghost ml-auto !px-2 !py-1 text-xs" onClick={() => copy(`${copyHeading(s)}\n${lines.map((x) => x.text).filter(Boolean).join('\n')}`)}><ClipboardCopy size={13} />{L('Copy', 'Sao chép')}</button>
                    : <span className="ml-auto text-xs text-slate-400">{L('not answered', 'chưa trả lời')}</span>}
                </div>
                {any && lines.map(({ qq, text }) => text && (
                  <div key={qq.key} className="mt-2">
                    {s.questions.length > 1 && <div className="text-[11px] text-slate-500">{qq.en}</div>}
                    <p className="whitespace-pre-line text-sm text-slate-700">{text}</p>
                  </div>
                ))}
              </section>
            )
          })}
        </div>
      )}
    </Modal>
  )
}
