'use server'

import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/auth/requireAdmin'

export async function approveTestimonial(id: string) {
  const { supabase } = await requireAdmin()
  const { error } = await supabase
    .from('testimonials')
    .update({ status: 'approved' })
    .eq('id', id)

  if (error) throw new Error('Failed to approve testimonial')
  revalidatePath('/admin/testimonials')
}

export async function rejectTestimonial(id: string) {
  const { supabase } = await requireAdmin()
  const { error } = await supabase
    .from('testimonials')
    .update({ status: 'rejected' })
    .eq('id', id)

  if (error) throw new Error('Failed to reject testimonial')
  revalidatePath('/admin/testimonials')
}

export async function deleteTestimonial(id: string) {
  const { supabase } = await requireAdmin()
  const { error } = await supabase
    .from('testimonials')
    .delete()
    .eq('id', id)

  if (error) throw new Error('Failed to delete testimonial')
  revalidatePath('/admin/testimonials')
}

/** Sets the day a review was received (YYYY-MM-DD, India time). Returns the saved timestamp. */
export async function updateTestimonialDate(id: string, date: string): Promise<string> {
  const { supabase } = await requireAdmin()

  // Noon in India falls on the same calendar day in UTC, so server and browser agree.
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T12:00:00+05:30`) : null
  if (!parsed || isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new Error('Invalid date')
  }
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  if (date > today) throw new Error('Date cannot be in the future')

  const created_at = parsed.toISOString()
  const { data, error } = await supabase
    .from('testimonials')
    .update({ created_at })
    .eq('id', id)
    .select('id')

  if (error || !data?.length) throw new Error('Failed to update testimonial date')
  revalidatePath('/admin/testimonials')
  revalidatePath('/community')
  return created_at
}

export async function reorderTestimonials(items: { id: string; sort_order: number }[]) {
  const { supabase } = await requireAdmin()

  const results = await Promise.all(
    items.map(({ id, sort_order }) =>
      supabase.from('testimonials').update({ sort_order }).eq('id', id)
    )
  )

  const failed = results.find((r) => r.error)
  if (failed?.error) throw new Error('Failed to reorder testimonials')

  revalidatePath('/admin/testimonials')
}
