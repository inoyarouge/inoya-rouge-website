'use client'

import { Suspense, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { useAdminData } from '@/lib/admin/refresh'
import NavigationProgress from '@/components/public/NavigationProgress'
import Sidebar from './Sidebar'

// Shows nothing until this browser is confirmed to be signed in as an admin.
export default function AdminGate({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<'checking' | 'ok' | 'offline'>('checking')

  useEffect(() => {
    requireAdmin().then(
      () => setState('ok'),
      // Not an admin: requireAdmin is already opening the login page.
      (e) => { if (e.message !== 'Please sign in again') setState('offline') }
    )
    // Also covers signing out in another tab and a session that has ended.
    const { data } = createClient().auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') window.location.assign('/admin/login')
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (state === 'checking') return null
  if (state === 'offline') {
    return (
      <div className="p-8 text-center">
        <p className="text-red-600 mb-4">Could not reach the server. Check your internet and try again.</p>
        <button
          onClick={() => window.location.reload()}
          className="min-h-[44px] px-4 py-2 bg-brand-rose text-white text-sm rounded hover:bg-brand-rose/90"
        >
          Try again
        </button>
      </div>
    )
  }
  return <AdminShell>{children}</AdminShell>
}

function AdminShell({ children }: { children: React.ReactNode }) {
  const pendingCount = useAdminData(async (supabase) => {
    const { count } = await supabase
      .from('testimonials')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending')
    return count ?? 0
  })

  return (
    <div className="min-h-screen flex">
      <Suspense fallback={null}>
        <NavigationProgress />
      </Suspense>
      <Sidebar pendingCount={pendingCount ?? 0} />
      <main className="flex-1 min-w-0 overflow-hidden p-6 bg-gray-50">{children}</main>
    </div>
  )
}
