'use client'

import { useSyncExternalStore } from 'react'
import { Pause, Play } from 'lucide-react'
import { isMotionPaused, onMotionChange, setMotionPaused } from '@/lib/motion'

/**
 * Pauses every moving decoration on the site. Each page with something that keeps moving needs
 * one nearby (WCAG 2.2.2). Hidden when the device asks for less motion: nothing moves then.
 */
export default function MotionToggle({ className = '' }: { className?: string }) {
  const paused = useSyncExternalStore(onMotionChange, isMotionPaused, () => false)
  const Icon = paused ? Play : Pause
  return (
    <button
      type="button"
      onClick={() => setMotionPaused(!paused)}
      aria-label={paused ? 'Play animations' : 'Pause animations'}
      className={`absolute z-20 w-11 h-11 flex items-center justify-center text-burgundy/75 hover:text-burgundy transition-colors motion-reduce:hidden ${className}`}
    >
      <span className="w-7 h-7 rounded-full border border-burgundy/40 bg-cream/90 flex items-center justify-center">
        <Icon size={12} aria-hidden="true" />
      </span>
    </button>
  )
}
