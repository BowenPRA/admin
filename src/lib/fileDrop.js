import { useEffect, useRef, useState } from 'react'

const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files')

/**
 * Photos dragged onto the page from the computer (the Photos tab, 8 December 2026). While
 * the page is open, a file dropped anywhere on it goes to `onFiles` instead of the browser
 * opening it in place of The Current. `dragging` is true while files are held over the page.
 */
export function useFileDrop(onFiles, enabled = true) {
  const [dragging, setDragging] = useState(false)
  const handler = useRef(onFiles)
  useEffect(() => { handler.current = onFiles })
  useEffect(() => {
    if (!enabled) return
    let depth = 0
    const enter = (e) => { if (!hasFiles(e)) return; depth++; setDragging(true) }
    const leave = (e) => { if (!hasFiles(e)) return; depth = Math.max(0, depth - 1); if (!depth) setDragging(false) }
    const over = (e) => { if (hasFiles(e)) e.preventDefault() }
    const drop = (e) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      depth = 0
      setDragging(false)
      const files = [...(e.dataTransfer.files || [])]
      if (files.length) handler.current(files)
    }
    window.addEventListener('dragenter', enter)
    window.addEventListener('dragleave', leave)
    window.addEventListener('dragover', over)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('dragenter', enter)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('dragover', over)
      window.removeEventListener('drop', drop)
      setDragging(false)
    }
  }, [enabled])
  return dragging
}
