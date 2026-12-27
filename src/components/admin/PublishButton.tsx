'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, UploadCloud } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { CHANGED, LAST_SAVE } from '@/lib/admin/refresh'
import type { PublishStatus } from '../../../cloudflare/publish'

const CHECK_EVERY = 10_000
const START_LIMIT = 90_000

async function call(method: 'GET' | 'POST'): Promise<PublishStatus> {
  const { data } = await createClient().auth.getSession()
  const res = await fetch('/api/publish', {
    method,
    headers: { Authorization: `Bearer ${data.session?.access_token ?? ''}` },
  })
  const body = await res.json()
  if (!res.ok) throw new Error(body.error ?? 'Something went wrong. Please try again.')
  return body
}

// Rebuilds the shop with everything saved in admin. Hidden where publishing isn't set up.
export default function PublishButton() {
  const [status, setStatus] = useState<PublishStatus | null>(null)
  const [unreachable, setUnreachable] = useState(false)
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState('')
  const [lastSave, setLastSave] = useState(0)
  // Set after a click, until GitHub lists the new rebuild.
  const waiting = useRef<{ previous?: number; since: number } | null>(null)

  const check = useCallback(async () => {
    const next = await call('GET').catch(() => null)
    setUnreachable(!next)
    const wait = waiting.current
    if (wait && (!next || next.run === wait.previous)) {
      if (Date.now() - wait.since < START_LIMIT) return
      setError('Could not confirm that publishing started. Please try again.')
    }
    if (wait) {
      waiting.current = null
      setStarting(false)
    }
    if (next) setStatus(next)
  }, [])

  useEffect(() => {
    const readSave = () => setLastSave(Number(localStorage.getItem(LAST_SAVE)))
    readSave()
    check()
    window.addEventListener(CHANGED, readSave)
    return () => window.removeEventListener(CHANGED, readSave)
  }, [check])

  const running = starting || status?.state === 'running'
  useEffect(() => {
    if (!running) return
    const timer = setInterval(check, CHECK_EVERY)
    return () => clearInterval(timer)
  }, [running, check])

  async function handlePublish() {
    setError('')
    setStarting(true)
    try {
      const before = await call('POST')
      waiting.current = { previous: before.run, since: Date.now() }
    } catch (e) {
      setStarting(false)
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.')
    }
  }

  if (status?.state === 'off' || (!status && !unreachable)) return null

  const from = status?.from ? new Date(status.from) : null
  // Saved in this browser after the last rebuild was started, so not part of it.
  const unpublished = lastSave > (from?.getTime() ?? 0)

  let message = 'Products, prices and reviews show on the shop after you publish.'
  let isError = false
  if (starting) message = 'Starting…'
  else if (running) {
    message = unpublished
      ? 'You saved something after this started. Publish again when it finishes.'
      : 'This takes a few minutes. You can keep working.'
  } else if (error || unreachable) {
    message = error || 'Publishing can’t be reached right now. If this keeps happening, tell your developer.'
    isError = true
  } else if (status?.state === 'failed') {
    message = 'The last publish didn’t finish properly. Check the shop, then try again. If it keeps failing, tell your developer.'
    isError = true
  } else if (unpublished) message = 'You have saved changes that aren’t on the shop yet.'
  else if (status?.state === 'done' && from) {
    message = `The shop shows everything saved before ${from.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}.`
  }

  return (
    <div className="px-3 pb-3">
      <button
        type="button"
        onClick={handlePublish}
        disabled={running}
        className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-md bg-[#720B0B] px-3 text-sm font-medium text-white hover:bg-[#5c0909] disabled:cursor-wait disabled:opacity-70"
      >
        {running ? <Loader2 size={18} className="animate-spin" /> : <UploadCloud size={18} />}
        {running ? 'Publishing…' : 'Publish changes'}
      </button>
      <p role="status" className={`mt-2 text-xs ${isError ? 'text-red-600' : 'text-gray-500'}`}>{message}</p>
    </div>
  )
}
