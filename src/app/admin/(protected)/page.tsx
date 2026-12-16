import { redirect } from 'next/navigation'

// /admin has no page of its own. Send it to the same place login does, instead of the 404.
// The (protected) layout has already checked the admin login before this runs.
export default function AdminIndexPage() {
  redirect('/admin/testimonials')
}
