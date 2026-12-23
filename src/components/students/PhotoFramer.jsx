import { useEffect, useRef, useState } from 'react'
import { Modal } from '../ui'
import { clampFrame, cropToDataUrl, defaultFrame, loadPicture } from '../../lib/studentPhoto'

const PREVIEW = 96 // px: the round preview, the size of the photo at the top of the student window

/**
 * Frames a student photo on the face (lib/studentPhoto.js): the whole picture with a round
 * frame on it; a click (or a drag) puts the frame's middle there, the slider sets its size,
 * and the round preview shows the photo as the registers and reports will. `onDone(dataUrl)`
 * gets the square inside the frame, cut from the full-size picture. `source` is a File, a
 * Blob or a link, or a function giving one of those (later); HEIC pictures are read too.
 * `hint` replaces the words above the picture, which speak of the student window.
 */
export default function PhotoFramer({ source, onDone, onClose, t, hint = '' }) {
  const [pic, setPic] = useState(null)
  const [error, setError] = useState('')
  const [frame, setFrame] = useState(null)
  const [box, setBox] = useState(0)
  const wrap = useRef(null)
  const view = useRef(null)
  const preview = useRef(null)
  const dragging = useRef(false)

  useEffect(() => {
    let on = true
    let got = null
    Promise.resolve(typeof source === 'function' ? source() : source).then(loadPicture).then((p) => {
      got = p
      if (!on) { p.close?.(); return }
      setPic(p)
      setFrame(defaultFrame(p.width, p.height))
    }).catch((e) => { if (on) setError(e.message || String(e)) })
    return () => { on = false; got?.close?.() }
  }, [source])

  // The picture as large as the window allows: the width of its column, at most 55% of the screen's height.
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const measure = () => setBox(el.clientWidth)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [pic])
  const k = pic && box ? Math.min(box / pic.width, (window.innerHeight * 0.55) / pic.height) : 0
  const dw = pic ? Math.round(pic.width * k) : 0
  const dh = pic ? Math.round(pic.height * k) : 0

  useEffect(() => {
    const c = view.current
    const p = preview.current
    if (!c || !p || !pic || !frame || !k) return
    const dpr = window.devicePixelRatio || 1
    c.width = Math.round(dw * dpr)
    c.height = Math.round(dh * dpr)
    const g = c.getContext('2d')
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.drawImage(pic, 0, 0, dw, dh)
    const cx = frame.x * k
    const cy = frame.y * k
    const r = (frame.size * k) / 2
    // Everything outside the circle dimmed, the circle outlined.
    g.fillStyle = 'rgba(15, 23, 42, 0.55)'
    g.beginPath()
    g.rect(0, 0, dw, dh)
    g.moveTo(cx + r, cy)
    g.arc(cx, cy, r, 0, Math.PI * 2)
    g.fill('evenodd')
    g.strokeStyle = '#ffffff'
    g.lineWidth = 2
    g.beginPath()
    g.arc(cx, cy, r, 0, Math.PI * 2)
    g.stroke()
    p.width = p.height = Math.round(PREVIEW * dpr)
    const h = p.getContext('2d')
    h.imageSmoothingQuality = 'high'
    h.drawImage(pic, frame.x - frame.size / 2, frame.y - frame.size / 2, frame.size, frame.size, 0, 0, p.width, p.height)
  }, [pic, frame, k, dw, dh])

  const moveTo = (e) => {
    const r = view.current.getBoundingClientRect()
    setFrame((f) => clampFrame({ ...f, x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }, pic.width, pic.height))
  }
  const side = pic ? Math.min(pic.width, pic.height) : 1
  const minSize = Math.min(side, Math.max(24, side * 0.08))

  return (
    <Modal open wide onClose={onClose} title={t('photoFrameTitle')}
      footer={(<>
        <button type="button" className="btn-secondary" onClick={onClose}>{t('cancel')}</button>
        <button type="button" className="btn-primary" disabled={!pic || !frame} onClick={() => onDone(cropToDataUrl(pic, frame))}>{t('photoFrameUse')}</button>
      </>)}>
      <p className="mb-3 text-sm text-slate-600">{hint || t('photoFrameHint')}</p>
      {error ? <p className="text-sm text-red-600">{error}</p>
        : !pic ? <div className="flex h-64 animate-pulse items-center justify-center rounded-lg bg-slate-100 text-sm text-slate-500">{t('photoReading')}</div>
          : (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div ref={wrap} className="min-w-0 flex-1">
                {k > 0 && (
                  <canvas ref={view} style={{ width: dw, height: dh, touchAction: 'none' }} className="mx-auto block cursor-crosshair select-none rounded-lg"
                    onPointerDown={(e) => { dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId); moveTo(e) }}
                    onPointerMove={(e) => { if (dragging.current) moveTo(e) }}
                    onPointerUp={() => { dragging.current = false }}
                    onPointerCancel={() => { dragging.current = false }} />
                )}
              </div>
              <div className="flex flex-none items-center gap-4 sm:w-40 sm:flex-col sm:items-stretch">
                <canvas ref={preview} style={{ width: PREVIEW, height: PREVIEW }} className="flex-none self-center rounded-full ring-2 ring-slate-200" />
                {frame && (
                  <label className="block min-w-0 flex-1">
                    <span className="label">{t('photoFrameSize')}</span>
                    <input type="range" className="w-full accent-pra-blue" min={minSize} max={side} step="any" value={frame.size}
                      onChange={(e) => setFrame((f) => clampFrame({ ...f, size: Number(e.target.value) }, pic.width, pic.height))} />
                  </label>
                )}
              </div>
            </div>
          )}
    </Modal>
  )
}
