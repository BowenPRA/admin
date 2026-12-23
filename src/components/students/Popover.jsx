import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

/**
 * A button that opens a small panel beside it. The panel sits on the page, not inside the list, so
 * the end of a table never cuts it off. Escape, a click outside and scrolling the page close it.
 * `children(close)` draws the panel.
 */
export default function Popover({ label, title, className = '', children, width = 260, button }) {
  const [at, setAt] = useState(null)
  const buttonRef = useRef(null)
  const panelRef = useRef(null)
  const close = () => setAt(null)
  const toggle = (e) => {
    e.stopPropagation()
    if (at) return close()
    const r = buttonRef.current.getBoundingClientRect()
    setAt({ top: r.bottom + 4, above: r.top - 4, left: Math.max(8, Math.min(r.right - width, window.innerWidth - width - 8)) })
  }
  // No room below: it opens above the button.
  useLayoutEffect(() => {
    const el = panelRef.current
    if (!at || !el) return
    const h = el.offsetHeight
    if (at.top + h > window.innerHeight - 8) el.style.top = `${Math.max(8, at.above - h)}px`
    el.querySelector('button, select, input')?.focus({ preventScroll: true })
  }, [at])
  const shut = useEffectEvent((e) => {
    if (e.type === 'keydown' && e.key !== 'Escape') return
    if (e.type !== 'keydown' && (panelRef.current?.contains(e.target) || buttonRef.current?.contains(e.target))) return
    setAt(null)
  })
  const open = !!at
  useEffect(() => {
    if (!open) return
    const on = (e) => shut(e)
    const opener = buttonRef.current
    window.addEventListener('keydown', on)
    window.addEventListener('mousedown', on)
    window.addEventListener('scroll', on, true)
    return () => { window.removeEventListener('keydown', on); window.removeEventListener('mousedown', on); window.removeEventListener('scroll', on, true)
      // The panel took the focus with it: back to the button that opened it.
      if (!document.activeElement || document.activeElement === document.body) opener?.focus({ preventScroll: true })
    }
  }, [open])
  return (<>
    <button ref={buttonRef} type="button" className={className} aria-haspopup="dialog" aria-expanded={open} aria-label={label} title={title || label} onClick={toggle}>{button}</button>
    {open && createPortal(
      <div ref={panelRef} role="dialog" aria-label={label} style={{ top: at.top, left: at.left, width }} onClick={(e) => e.stopPropagation()}
        className="modal-in fixed z-40 rounded-xl border border-slate-200 bg-white p-3 text-left text-sm shadow-lg">
        {children(close)}
      </div>, document.body)}
  </>)
}
