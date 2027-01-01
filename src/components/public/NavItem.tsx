'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * A top menu entry with a panel under it. The panel opens on hover or keyboard focus (CSS,
 * see .nav-item in globals.css). Escape closes it without moving the mouse or the focus, and
 * so does choosing a link with the keyboard.
 */
export default function NavItem({ className, children }: { className: string; children: React.ReactNode }) {
  const [closed, setClosed] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const item = ref.current
      if (e.key !== 'Escape' || !item?.matches(':hover, :focus-within')) return
      // The links in the panel are about to be hidden, so focus goes back to the entry itself.
      if (item.contains(document.activeElement)) item.querySelector('a')?.focus()
      setClosed(true)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div
      ref={ref}
      className={`nav-item ${className}`}
      data-closed={closed || undefined}
      onMouseLeave={() => setClosed(false)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setClosed(false)
      }}
      onClick={(e) => {
        // detail is 0 when Enter was pressed.
        if (e.detail === 0) setClosed(true)
      }}
    >
      {children}
    </div>
  )
}
