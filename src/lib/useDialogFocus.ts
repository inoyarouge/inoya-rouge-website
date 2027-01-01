'use client'

import { useCallback, useEffect, useRef, type RefObject } from 'react'

const CONTROLS = 'a[href], button, input, select, textarea, [tabindex]'

/**
 * Keyboard behaviour for a modal dialog: moves focus in, keeps Tab inside, closes on Escape
 * and locks page scroll. Returns a function that gives focus back to whatever opened the
 * dialog; call it from AnimatePresence's onExitComplete. Doing that earlier would let the
 * second press of a double Enter land on the opener and open the dialog again.
 *
 * Every Tab is handled here, because Safari on a Mac skips buttons by default. That includes
 * Option+Tab, which Mac users press to reach what Safari skips.
 */
export function useDialogFocus(
  dialogRef: RefObject<HTMLElement | null>,
  isOpen: boolean,
  onClose: () => void,
  firstFocusRef?: RefObject<HTMLElement | null>,
): () => void {
  const openerRef = useRef<HTMLElement | null>(null)
  // Kept in a ref: callers pass a new onClose on every render, and re-running the effect
  // below would pull focus back to the first control.
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!isOpen) return
    const controls = () =>
      Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(CONTROLS) ?? []).filter(
        (el) => !el.matches(':disabled') && el.tabIndex >= 0 && el.getClientRects().length > 0 &&
          // Links in a collapsed menu still have a size.
          getComputedStyle(el).visibility !== 'hidden',
      )

    const active = document.activeElement
    if (!dialogRef.current?.contains(active)) {
      openerRef.current = active instanceof HTMLElement && active !== document.body ? active : null
    }
    ;(firstFocusRef?.current ?? controls()[0])?.focus({ preventScroll: true })

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab' || e.ctrlKey || e.metaKey) return
      const list = controls()
      if (list.length === 0) return
      e.preventDefault()
      const i = list.indexOf(document.activeElement as HTMLElement)
      const next = i < 0 ? (e.shiftKey ? list.length - 1 : 0) : i + (e.shiftKey ? -1 : 1)
      list[(next + list.length) % list.length].focus()
    }
    window.addEventListener('keydown', onKeyDown)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [isOpen, dialogRef, firstFocusRef])

  return useCallback(() => openerRef.current?.focus({ preventScroll: true }), [])
}
