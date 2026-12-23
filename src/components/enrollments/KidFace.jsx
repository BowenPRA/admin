import { useEffect, useRef, useState } from 'react'
import { Avatar } from '../ui'
import { photoSrc } from '../../lib/report/photo'
import { isHeicName, viewableUrl } from '../../lib/studentPhoto'

/** The photo sent with a form, fetched when it comes into view; an iPhone HEIC picture is turned into one the browser can show. */
function FormPicture({ photo, name, size }) {
  const box = useRef(null)
  const [src, setSrc] = useState(isHeicName(photo.name) ? '' : photo.url)
  const [bad, setBad] = useState(false)
  useEffect(() => {
    if (!isHeicName(photo.name)) return
    let on = true
    let made = ''
    const io = new IntersectionObserver((seen) => {
      if (!seen.some((x) => x.isIntersecting)) return
      io.disconnect()
      viewableUrl(photo.url, photo.name).then((u) => { made = u; if (on) setSrc(u); else URL.revokeObjectURL(u) }).catch(() => on && setBad(true))
    })
    io.observe(box.current)
    return () => { on = false; io.disconnect(); if (made.startsWith('blob:')) URL.revokeObjectURL(made) }
  }, [photo])
  return (
    <span ref={box} className="flex-none">
      {src && !bad
        ? <img src={src} alt="" loading="lazy" decoding="async" onError={() => setBad(true)} style={{ width: size, height: size }} className="rounded-full bg-slate-100 object-cover object-[50%_25%]" />
        : <Avatar name={name} size={size} />}
    </span>
  )
}

/** A child's face on Enrollments: the record's photo, else the one sent with the form, else initials. */
export default function KidFace({ student, photo, name, size = 40 }) {
  const own = photoSrc(student?.photo)
  if (!own && photo?.url) return <FormPicture key={photo.url} photo={photo} name={name} size={size} />
  return <Avatar src={own} name={name} size={size} />
}
