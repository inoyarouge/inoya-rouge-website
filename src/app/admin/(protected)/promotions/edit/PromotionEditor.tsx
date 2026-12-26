'use client'

import Link from 'next/link'
import { useAdminData } from '@/lib/admin/refresh'
import PromotionForm from '@/components/admin/PromotionForm'
import type { Promotion } from '@/lib/types'
import { ArrowLeft } from 'lucide-react'

export default function PromotionEditor({ id }: { id: string }) {
  const promotion = useAdminData(async (supabase) => {
    const { data } = await supabase
      .from('promotions')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .throwOnError()
    return data as Promotion | null
  })
  if (promotion === undefined) return null

  return (
    <div className="max-w-3xl mx-auto w-full">
      <Link
        href="/admin/promotions"
        prefetch={false}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors mb-6"
      >
        <ArrowLeft size={16} />
        Back to Promotions
      </Link>

      <h1 className="text-3xl font-display text-gray-900 mb-8">{promotion ? `Edit: ${promotion.name}` : 'Promotion not found'}</h1>

      {promotion && <PromotionForm promotion={promotion} />}
    </div>
  )
}
