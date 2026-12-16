'use client'

import type { MarketPrice, OverseasMarket } from '@/lib/types'
import { MARKETS, OVERSEAS_MARKETS } from '@/lib/markets'
import { isoToLocalInput, localInputToIso } from '@/lib/datetime'
import DiscountSection, { validateDiscountInput } from './DiscountSection'

/** One market's fields — the same as India's: MRP plus the discount box. */
export type MarketRowInput = {
  mrp: string
  discountEnabled: boolean
  discountType: 'percent' | 'flat'
  discountValue: string
  startsAt: string // datetime-local value
  endsAt: string // datetime-local value
}

export type MarketRowsInput = Record<OverseasMarket, MarketRowInput>

const PRICE_RE = /^\d+(\.\d{1,2})?$/

export function initialMarketRows(rows: MarketPrice[] | undefined): MarketRowsInput {
  const out = {} as MarketRowsInput
  for (const m of OVERSEAS_MARKETS) {
    const r = rows?.find((x) => x.market === m)
    out[m] = {
      mrp: r?.mrp != null ? String(r.mrp) : '',
      discountEnabled: r?.discount_type != null,
      discountType: r?.discount_type ?? 'percent',
      discountValue: r?.discount_value != null ? String(r.discount_value) : '',
      startsAt: isoToLocalInput(r?.discount_starts_at),
      endsAt: isoToLocalInput(r?.discount_ends_at),
    }
  }
  return out
}

/**
 * Browser-side validation (Next.js hides Server Action error messages in production).
 * `inherited` = the product's rows, used to check a shade's flat discount against the
 * product MRP when the shade has no MRP override.
 */
export function validateMarketRows(
  rows: MarketRowsInput,
  required: boolean,
  inherited?: MarketPrice[],
): string | null {
  for (const m of OVERSEAS_MARKETS) {
    const r = rows[m]
    const label = MARKETS[m].label
    const mrp = r.mrp.trim()
    if (!mrp && required) return `${label}: MRP is required.`
    if (mrp && (!PRICE_RE.test(mrp) || Number(mrp) <= 0)) {
      return `${label}: MRP must be a positive number with at most 2 decimals.`
    }
    const effectiveMrp = mrp ? Number(mrp) : inherited?.find((x) => x.market === m)?.mrp ?? undefined
    const err = validateDiscountInput(
      r.discountEnabled,
      r.discountType,
      r.discountValue,
      r.startsAt,
      r.endsAt,
      effectiveMrp ?? undefined,
    )
    if (err) return `${label}: ${err}`
  }
  return null
}

/** Serialises the rows for the server action, converting dates to ISO in the browser. */
export function serializeMarketRows(rows: MarketRowsInput): string {
  return JSON.stringify(
    OVERSEAS_MARKETS.map((m) => {
      const r = rows[m]
      return {
        market: m,
        mrp: r.mrp.trim(),
        discount_type: r.discountEnabled ? r.discountType : '',
        discount_value: r.discountEnabled ? r.discountValue.trim() : '',
        discount_starts_at: r.discountEnabled ? localInputToIso(r.startsAt) : '',
        discount_ends_at: r.discountEnabled ? localInputToIso(r.endsAt) : '',
      }
    }),
  )
}

const fieldCls =
  'mt-1.5 block w-full border border-gray-300 rounded-md px-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#720B0B]/40 focus:border-[#720B0B] transition-shadow shadow-sm placeholder:text-gray-400'

export default function MarketPricesSection({
  rows,
  setRows,
  required,
  inherited,
  title,
  hint,
  scope,
  idPrefix,
}: {
  rows: MarketRowsInput
  setRows: (rows: MarketRowsInput) => void
  required: boolean
  /** The product's rows, shown as placeholders in a shade's form. */
  inherited?: MarketPrice[]
  title: string
  hint: string
  scope: 'product' | 'shade'
  /** Keeps radio groups unique when several forms are on the page. */
  idPrefix: string
}) {
  function update(m: OverseasMarket, patch: Partial<MarketRowInput>) {
    setRows({ ...rows, [m]: { ...rows[m], ...patch } })
  }

  return (
    <div className="border border-gray-200 rounded-md p-5 bg-white">
      <h3 className="text-sm font-semibold text-gray-800">{title}</h3>
      <p className="text-[11px] text-gray-500 mt-1 mb-4">{hint}</p>

      <div className="grid gap-5">
        {OVERSEAS_MARKETS.map((m) => {
          const r = rows[m]
          const cfg = MARKETS[m]
          const parent = inherited?.find((x) => x.market === m)
          const previewMrp = r.mrp.trim() || (parent?.mrp != null ? String(parent.mrp) : '')
          return (
            <div key={m} className="grid gap-4 border-t border-gray-100 pt-5 first:border-t-0 first:pt-0">
              <label className="block">
                <span className="text-sm font-medium text-gray-700">
                  {cfg.label} — {scope === 'shade' ? 'MRP override' : 'MRP'} ({cfg.currency}){required ? ' *' : ''}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={r.mrp}
                  onChange={(e) => update(m, { mrp: e.target.value })}
                  placeholder={
                    scope === 'shade'
                      ? parent?.mrp != null
                        ? `Leave empty for the product MRP (${parent.mrp})`
                        : 'Leave empty for the product MRP'
                      : 'e.g. 27.95'
                  }
                  className={fieldCls}
                />
              </label>

              <DiscountSection
                basePrice={previewMrp}
                enabled={r.discountEnabled}
                setEnabled={(b) => update(m, { discountEnabled: b })}
                type={r.discountType}
                setType={(t) => update(m, { discountType: t })}
                value={r.discountValue}
                setValue={(v) => update(m, { discountValue: v })}
                startsAt={r.startsAt}
                setStartsAt={(v) => update(m, { startsAt: v })}
                endsAt={r.endsAt}
                setEndsAt={(v) => update(m, { endsAt: v })}
                label={`${cfg.label} offer: discount on the ${cfg.currency} MRP${scope === 'shade' ? ' (for this shade)' : ''}`}
                radioGroupName={`${idPrefix}_${m}_discount_type`}
                market={m}
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}
