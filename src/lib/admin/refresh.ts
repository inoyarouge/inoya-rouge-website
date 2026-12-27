import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export const CHANGED = 'admin-data-changed'
// When this browser last saved something, so the Publish button can say what isn't on the shop yet.
export const LAST_SAVE = 'admin-last-save'
let queued = false

// Stands in for next/cache in the admin actions: admin pages load their own data in the browser,
// so "revalidate" means "reload it". One action calls this several times; that counts as one reload.
// The public site shows changes after its next build. The path is unused.
export function revalidatePath(_path: string) {
  localStorage.setItem(LAST_SAVE, String(Date.now()))
  if (queued) return
  queued = true
  setTimeout(() => {
    queued = false
    window.dispatchEvent(new Event(CHANGED))
  })
}

// Loads data for an admin page and again after every save. Undefined until the first load is done.
export function useAdminData<T>(load: (supabase: ReturnType<typeof createClient>) => Promise<T>): T | undefined {
  const [data, setData] = useState<T>()
  const [error, setError] = useState<unknown>()
  const loader = useRef(load)

  useEffect(() => {
    let latest = 0
    const run = async () => {
      const mine = ++latest
      try {
        const next = await loader.current(createClient())
        if (mine === latest) {
          setData(next)
          setError(undefined)
        }
      } catch (e) {
        if (mine === latest) setError(e ?? new Error('Failed to load'))
      }
    }
    run()
    window.addEventListener(CHANGED, run)
    return () => {
      latest = -1
      window.removeEventListener(CHANGED, run)
    }
  }, [])

  // Shows the "Try again" screen. A failed reload keeps the old data, so nothing being typed is lost.
  if (error && data === undefined) throw error
  return data
}
