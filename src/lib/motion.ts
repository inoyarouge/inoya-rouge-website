/**
 * The shopper's choice to pause moving decoration (badge strip, stories, wavy backgrounds,
 * offer shine). Kept for later visits. CSS reads it from <html data-motion="paused">.
 */
const KEY = 'inoya_motion'
const listeners = new Set<() => void>()
let paused: boolean | null = null

function apply(value: boolean) {
  paused = value
  if (value) document.documentElement.dataset.motion = 'paused'
  else delete document.documentElement.dataset.motion
}

export function isMotionPaused(): boolean {
  if (paused === null) {
    let saved = false
    try {
      saved = localStorage.getItem(KEY) === 'paused'
    } catch {
      // Storage is blocked: the choice lasts until the page is closed.
    }
    apply(saved)
  }
  return paused!
}

export function setMotionPaused(value: boolean) {
  apply(value)
  try {
    if (value) localStorage.setItem(KEY, 'paused')
    else localStorage.removeItem(KEY)
  } catch {
    // See above.
  }
  listeners.forEach((fn) => fn())
}

export function onMotionChange(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
