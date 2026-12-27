import PromotionBannerClient from './PromotionBannerClient'
import { createPublicClient } from '@/lib/supabase/public'
import type { Promotion } from '@/lib/types'

export default async function PromotionBannerResolver({
  category,
}: {
  category?: string | null
}) {
  const supabase = createPublicClient()
  const { data } = await supabase
    .from('promotions')
    .select('*')
    .eq('is_active', true)

  return <PromotionBannerClient promotions={(data ?? []) as Promotion[]} builtAt={Date.now()} category={category} />
}
