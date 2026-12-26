import { isAuthRetryableFetchError } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'

const OFFLINE = 'Could not reach the server. Check your internet and try again.'

// Runs in the browser, so it only decides what to show. The database rules (admin_users) are what
// protect the data.
export async function requireAdmin() {
  const supabase = createClient()

  const { data: { user }, error } = await supabase.auth.getUser()
  // A dropped connection isn't a sign-out: stay on the page so nothing being typed is lost.
  if (error && isAuthRetryableFetchError(error)) throw new Error(OFFLINE)

  if (user) {
    const { data: row, error: rowError } = await supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle()
    if (rowError) throw new Error(OFFLINE)
    if (row) return { id: user.id, supabase }
  }

  window.location.assign('/admin/login')
  throw new Error('Please sign in again')
}
