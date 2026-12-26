'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, UploadCloud } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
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
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState('')
  // Set after a click, until GitHub lists the new rebuild.
  const waiting = useRef<{ previous?: number; since: number } | null>(null)

  const check = useCallback(async () => {
    try {
      const next = await call('GET')
      const wait = waiting.current
      if (wait && next.run === wait.previous) {
        if (Date.now() - wait.since < START_LIMIT) return
        setError('Publishing did not start. Please try again.')
      }
      waiting.current = null
      setStarting(false)
      setStatus(next)
    } catch {
      // A missed check doesn't matter: the next one, or the next click, tells.
    }
  }, [])

  useEffect(() => { check() }, [check])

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
      if (before.state === 'running') {
        // Someone else had already started one.
        setStatus(before)
        setStarting(false)
        return
      }
      waiting.current = { previous: before.run, since: Date.now() }
    } catch (e) {
      setStarting(false)
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.')
    }
  }

  if (!status || status.state === 'off') return null

  const when = status.at && new Date(status.at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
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
      <p role="status" className={`mt-2 text-xs ${!running && (error || status.state === 'failed') ? 'text-red-600' : 'text-gray-500'}`}>
        {running
          ? 'This takes a few minutes. You can keep working. Publish again for anything you save from now on.'
          : error
            ? error
            : status.state === 'failed'
              ? 'The last publish failed. The shop still shows the version before it. Please try again.'
              : status.state === 'done'
                ? `Shop last updated ${when}.`
                : 'Products, prices and reviews show on the shop after you publish.'}
      </p>
    </div>
  )
}
