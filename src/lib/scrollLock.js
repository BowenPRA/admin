// The page behind a window, quick find or the phone menu does not scroll. They can lie on top of each
// other and go in any order (Back in the browser takes them all at once), so the page is let go by the
// last one, not put back to what each found when it opened: that left pages that could not scroll.
let locks = 0

/** Holds the page still. Returns the function that lets it go again. */
export function lockScroll() {
  let held = true
  locks += 1
  document.body.style.overflow = 'hidden'
  return () => {
    if (!held) return
    held = false
    locks -= 1
    if (!locks) document.body.style.overflow = ''
  }
}
