import { useState } from 'react'
import { Avatar } from '../ui'
import { photoSrc } from '../../lib/report/photo'

/** A student's photo, or their initials when there is none or it does not load. `square` fills its box (Faces). */
export default function Face({ student, size = 40, square = false, className = '' }) {
  const src = photoSrc(student.photo)
  const [broken, setBroken] = useState('')
  const ok = src && broken !== src
  if (square) {
    return ok ? <img src={src} alt="" loading="lazy" onError={() => setBroken(src)} className={`aspect-square w-full object-cover ${className}`} />
      : <span className={`flex aspect-square w-full items-center justify-center bg-slate-100 text-3xl font-bold text-slate-400 ${className}`}>{initials(student.nickname || student.full_name)}</span>
  }
  if (!ok) return <Avatar name={student.full_name} size={size} className={className} />
  return <img src={src} alt="" loading="lazy" onError={() => setBroken(src)} style={{ width: size, height: size }} className={`flex-none rounded-full object-cover ${className}`} />
}

const initials = (name) => String(name || '?').replace(/\(.*?\)/g, '').trim().split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase()
