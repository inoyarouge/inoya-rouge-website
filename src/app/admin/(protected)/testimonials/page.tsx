'use client'

import { useAdminData } from '@/lib/admin/refresh'
import TestimonialTable from '@/components/admin/TestimonialTable'
import type { Testimonial } from '@/lib/types'
import TestimonialsLoading from './loading'

export default function TestimonialsPage() {
  const testimonials = useAdminData(async (supabase) => {
    const { data } = await supabase
      .from('testimonials')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })
      .throwOnError()
    return data as Testimonial[]
  })
  if (!testimonials) return <TestimonialsLoading />

  return (
    <div className="max-w-5xl mx-auto w-full">
      <h1 className="text-3xl font-display text-gray-900 mb-6">Testimonials</h1>
      <TestimonialTable testimonials={testimonials} />
    </div>
  )
}
