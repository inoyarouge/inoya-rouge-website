'use client'

import { useEffect, useMemo, useState } from 'react'
import PromotionBanner from './PromotionBanner'
import { isPromotionLive } from '@/lib/pricing'
import type { Promotion } from '@/lib/types'

/**
 * Picks the banner to show. Pages are built ahead, so an offer may have started or ended since:
 * the first render uses the build time, to match the page's HTML, and then the real time.
 */
export default function PromotionBannerClient({
  promotions,
  builtAt,
  category,
}: {
  promotions: Promotion[]
  /** When the server rendered the page (ms). */
  builtAt: number
  category?: string | null
}) {
  const [now, setNow] = useState(builtAt)
  useEffect(() => setNow(Date.now()), [])

  const picked = useMemo(() => {
    const live = promotions.filter((p) => isPromotionLive(p, new Date(now)))
    if (live.length === 0) return null

    if (category) {
      const match = live.find(
        (p) => p.scope === 'category' && p.scope_value === category,
      )
      if (match) return match
    }

    const allScope = live.filter((p) => p.scope === 'all')
    if (allScope.length === 0) return null

    return allScope.sort((a, b) => {
      if (a.discount_type === b.discount_type) return b.discount_value - a.discount_value
      return a.discount_type === 'percent' ? -1 : 1
    })[0]
  }, [promotions, category, now])

  if (!picked) return null
  return <PromotionBanner key={picked.id} promotion={picked} onEnd={() => setNow(Date.now())} />
}
