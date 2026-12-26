// The Publish button: GET says how the last rebuild went, POST starts a new one on GitHub.

// Filled in by scripts/build-cloudflare.mjs.
declare const SUPABASE_URL: string
declare const SUPABASE_ANON_KEY: string

// A GitHub key that can only start and read this repo's workflows. Without it the button is hidden.
export type PublishEnv = { GITHUB_PUBLISH_TOKEN?: string }

export type PublishStatus = {
  state: 'off' | 'none' | 'running' | 'done' | 'failed'
  run?: number // Which rebuild this is about.
  from?: string // When it was started. Anything saved before this is included.
}

const WORKFLOW = 'https://api.github.com/repos/inoyarouge/inoya-rouge-website/actions/workflows/publish.yml'

// Same check as requireAdmin: a valid login, and a row in admin_users.
async function isAdmin(request: Request): Promise<boolean> {
  const auth = request.headers.get('Authorization')
  if (!auth?.startsWith('Bearer ')) return false
  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: auth }

  const user = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers })
  if (user.status >= 500) throw new Error(`login check ${user.status}`)
  if (!user.ok) return false
  const { id } = await user.json() as { id?: string }
  if (!id) return false

  const rows = await fetch(`${SUPABASE_URL}/rest/v1/admin_users?select=user_id&user_id=eq.${encodeURIComponent(id)}`, { headers })
  if (!rows.ok) throw new Error(`admin check ${rows.status}`)
  return (await rows.json() as unknown[]).length === 1
}

export async function publish(request: Request, url: URL, env: PublishEnv): Promise<Response> {
  const json = (body: PublishStatus | { error: string }, status = 200) => Response.json(body, { status })
  if (request.method !== 'GET' && request.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  if (request.method === 'POST' && request.headers.get('Origin') !== url.origin) return json({ error: 'Not allowed' }, 403)

  try {
    if (!(await isAdmin(request))) return json({ error: 'Please sign in again' }, 401)
    const key = env.GITHUB_PUBLISH_TOKEN
    if (!key) return json({ state: 'off' })

    const headers = {
      Authorization: `Bearer ${key}`, Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'inoya-admin',
    }
    const runs = await fetch(`${WORKFLOW}/runs?branch=main&per_page=1`, { headers })
    if (!runs.ok) throw new Error(`read runs ${runs.status}`)
    const [last] = (await runs.json() as {
      workflow_runs: { id: number; status: string; conclusion: string | null; run_started_at: string }[]
    }).workflow_runs
    const state = !last ? 'none' : last.status !== 'completed' ? 'running' : last.conclusion === 'success' ? 'done' : 'failed'
    const current: PublishStatus = { state, run: last?.id, from: last?.run_started_at }
    if (request.method === 'GET') return json(current)

    // While one is running, GitHub queues this one, so newer saves are never missed.
    const started = await fetch(`${WORKFLOW}/dispatches`, { method: 'POST', headers, body: JSON.stringify({ ref: 'main' }) })
    if (!started.ok) throw new Error(`start ${started.status}`)
    // GitHub lists the new rebuild a few seconds later. Until then the page waits for a different run.
    return json(current, 202)
  } catch (e) {
    console.error('publish failed:', e instanceof Error ? e.message : 'unknown')
    return json({ error: 'Could not reach the publishing service. Please try again.' }, 502)
  }
}
