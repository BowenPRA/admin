import { useEffect, useRef, useState } from 'react'
import { Ellipsis } from 'lucide-react'

/**
 * A row's quiet "..." with the actions nobody needs every day: items = [{ label, icon, onClick, danger }].
 * The list is placed on the window, not in the table, so a table that scrolls sideways does not cut it off.
 */
export default function RowMenu({ label, items }) {
  const [at, setAt] = useState(null)
  const button = useRef(null)
  const list = useRef(null)
  useEffect(() => {
    if (!at) return
    list.current?.querySelector('button')?.focus()
    const close = () => setAt(null)
    const onKey = (e) => {
      if (e.key === 'Escape') { close(); button.current?.focus() }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      e.preventDefault()
      const all = [...(list.current?.querySelectorAll('button') || [])]
      all[(all.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]?.focus()
    }
    // A press outside closes it, another row's button included, so two menus are never open at once.
    const outside = (e) => { if (!list.current?.contains(e.target) && !button.current?.contains(e.target)) close() }
    window.addEventListener('pointerdown', outside)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('pointerdown', outside); window.removeEventListener('scroll', close, true); window.removeEventListener('resize', close); window.removeEventListener('keydown', onKey) }
  }, [at])
  const toggle = (e) => {
    e.stopPropagation()
    const r = e.currentTarget.getBoundingClientRect()
    const height = items.length * 38 + 10
    setAt(at ? null : { right: Math.max(8, window.innerWidth - r.right), top: r.bottom + height > window.innerHeight ? r.top - height - 4 : r.bottom + 4 })
  }
  return (
    <>
      <button ref={button} type="button" className={`rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-pra-sky ${at ? 'bg-slate-100 text-slate-700' : ''}`}
        aria-label={label} title={label} aria-haspopup="menu" aria-expanded={!!at} onClick={toggle}><Ellipsis size={17} /></button>
      {at && (
        <div ref={list} role="menu" aria-label={label} style={at} className="modal-in fixed z-40 min-w-[11rem] overflow-hidden rounded-xl border border-slate-200 bg-white py-1 text-left shadow-lg">
          {items.map((it) => (
            <button key={it.label} type="button" role="menuitem" onClick={() => { setAt(null); it.onClick() }}
              className={`flex w-full items-center gap-2.5 px-3 py-2 text-sm font-semibold focus:outline-none ${it.danger ? 'text-red-600 hover:bg-red-50 focus:bg-red-50' : 'text-slate-700 hover:bg-slate-50 focus:bg-slate-50'}`}>
              {it.icon && <it.icon size={16} className="flex-none" />}{it.label}
            </button>
          ))}
        </div>
      )}
    </>
  )
}
