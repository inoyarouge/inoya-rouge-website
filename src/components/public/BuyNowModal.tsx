'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { Product, ProductVariant } from '@/lib/types'
import { formatINR, type PriceInfo } from '@/lib/pricing'
import { MARKETS, formatMoneyCode, round2, type Market } from '@/lib/markets'
import { readCountryCookie } from '@/lib/useMarket'

// Loaded only when the overseas form opens: real per-country mobile number rules.
type PhoneLib = typeof import('libphonenumber-js/mobile')
type CountryCode = import('libphonenumber-js/mobile').CountryCode

interface BuyNowModalProps {
  isOpen: boolean
  onClose: () => void
  product: Product
  selectedVariant: ProductVariant | undefined
  quantity: number
  priceInfo?: PriceInfo
  appliedOfferLabel?: string | null
  /** The visitor's market: decides the form (India vs international). */
  market: Market
  /** The market whose currency the price is in. */
  priceMarket: Market
}

type AddressForm = {
  fullName: string
  phone: string
  addressLine1: string
  addressLine2: string
  city: string
  state: string
  pincode: string
  country: string
}

const EMPTY_FORM: AddressForm = {
  fullName: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  pincode: '',
  country: '',
}

function countryName(code: string | null): string {
  if (!code) return ''
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code
  } catch {
    return code
  }
}

// Used when the geo cookie is missing (e.g. the ?market= QA switch on previews).
const MARKET_DEFAULT_COUNTRY: Partial<Record<Market, string>> = { us: 'US', ae: 'AE', za: 'ZA' }

/** Checks a number against the shipping country's rules; returns it in international format. */
function checkOverseasPhone(lib: PhoneLib, raw: string, country: string): string | null {
  const s = raw.trim()
  if (!s || !lib.isSupportedCountry(country)) return null
  const p = s.startsWith('+')
    ? lib.parsePhoneNumberFromString(s)
    : lib.parsePhoneNumberFromString(s, country as CountryCode)
  if (!p || !p.isValid() || p.country !== country) return null
  return p.formatInternational()
}

type GeoStatus = 'idle' | 'locating' | 'denied' | 'failed' | 'filled'

const WHATSAPP_NUMBER = '919836048717'

export default function BuyNowModal({
  isOpen,
  onClose,
  product,
  selectedVariant,
  quantity,
  priceInfo: priceInfoProp,
  appliedOfferLabel,
  market,
  priceMarket,
}: BuyNowModalProps) {
  const isIndia = market === 'in'
  const [form, setForm] = useState<AddressForm>(EMPTY_FORM)
  const [errors, setErrors] = useState<Partial<Record<keyof AddressForm, string>>>({})
  const [geoStatus, setGeoStatus] = useState<GeoStatus>('idle')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const firstInputRef = useRef<HTMLInputElement | null>(null)
  const [phoneLib, setPhoneLib] = useState<PhoneLib | null>(null)

  // Overseas: load the phone rules, then pre-select the country (ISO code) from the geo
  // cookie, else from the market. Editable, e.g. ordering for a friend abroad.
  useEffect(() => {
    if (!isOpen || isIndia) return
    let cancelled = false
    import('libphonenumber-js/mobile')
      .then(lib => {
        if (cancelled) return
        setPhoneLib(lib)
        const guess = readCountryCookie() ?? MARKET_DEFAULT_COUNTRY[market] ?? ''
        setForm(prev =>
          prev.country || !guess || !lib.isSupportedCountry(guess) ? prev : { ...prev, country: guess },
        )
      })
      .catch(() => {
        // Stays null: submit shows an error instead of sending an unchecked number.
      })
    return () => {
      cancelled = true
    }
  }, [isOpen, isIndia, market])

  const countryOptions = phoneLib
    ? phoneLib
        .getCountries()
        .map(code => ({ code, name: countryName(code) }))
        .sort((a, b) => a.name.localeCompare(b.name))
    : []
  const dialCode =
    phoneLib && form.country && phoneLib.isSupportedCountry(form.country)
      ? `+${phoneLib.getCountryCallingCode(form.country as CountryCode)}`
      : null

  useEffect(() => {
    if (!isOpen) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    const t = setTimeout(() => firstInputRef.current?.focus(), 50)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handler)
      clearTimeout(t)
      document.body.style.overflow = prevOverflow
    }
  }, [isOpen, onClose])

  const updateField = (key: keyof AddressForm) => (v: string) => {
    setForm(prev => ({ ...prev, [key]: v }))
    if (errors[key]) setErrors(prev => ({ ...prev, [key]: undefined }))
  }

  const handleAutoDetect = () => {
    if (!('geolocation' in navigator)) {
      setGeoStatus('failed')
      return
    }
    setGeoStatus('locating')
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 6000)
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${coords.latitude}&lon=${coords.longitude}&format=json&addressdetails=1`,
            { headers: { 'Accept-Language': 'en' }, signal: controller.signal },
          )
          clearTimeout(timeout)
          if (!res.ok) {
            setGeoStatus('failed')
            return
          }
          const data = await res.json()
          const a = data.address ?? {}
          const line1 = [a.house_number, a.road].filter(Boolean).join(' ') || a.suburb || ''
          const line2 = a.neighbourhood || a.suburb || ''
          const city = a.city || a.town || a.village || a.county || ''
          setForm(prev => ({
            ...prev,
            addressLine1: line1 || prev.addressLine1,
            addressLine2: line2 && line2 !== line1 ? line2 : prev.addressLine2,
            city: city || prev.city,
            state: a.state || prev.state,
            pincode: a.postcode || prev.pincode,
            country: isIndia ? prev.country : a.country_code?.toUpperCase() || prev.country,
          }))
          setGeoStatus('filled')
        } catch {
          clearTimeout(timeout)
          setGeoStatus('failed')
        }
      },
      err => {
        setGeoStatus(err.code === err.PERMISSION_DENIED ? 'denied' : 'failed')
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    )
  }

  const validate = (): boolean => {
    const next: Partial<Record<keyof AddressForm, string>> = {}
    if (!form.fullName.trim()) next.fullName = 'Required'
    if (!form.addressLine1.trim()) next.addressLine1 = 'Required'
    if (!form.city.trim()) next.city = 'Required'
    if (isIndia) {
      // Allow a leading +91 / 91 / 0; Indian mobiles are 10 digits starting 6–9.
      const phoneDigits = form.phone.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '')
      if (!/^[6-9]\d{9}$/.test(phoneDigits)) next.phone = 'Enter a valid 10-digit Indian mobile number'
      if (!form.state.trim()) next.state = 'Required'
      if (!/^\d{6}$/.test(form.pincode.trim())) next.pincode = 'Enter a 6-digit pincode'
    } else {
      if (!form.country) {
        next.country = 'Choose a country'
      } else if (!phoneLib) {
        next.phone = 'Still loading, please try again in a moment'
      } else if (!checkOverseasPhone(phoneLib, form.phone, form.country)) {
        next.phone = `Enter a valid ${countryName(form.country)} mobile number`
      }
      const postcode = form.pincode.trim()
      // Most UAE addresses have no postcode; everywhere else it's required.
      if (!postcode && form.country !== 'AE') next.pincode = 'Required'
      else if (postcode && !/^[A-Za-z0-9][A-Za-z0-9 -]{1,11}$/.test(postcode)) {
        next.pincode = 'Enter a valid postcode'
      }
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return
    if (!validate()) return
    setIsSubmitting(true)

    const shade = selectedVariant?.shade_name
    const line2 = form.addressLine2.trim()
    // Fallback is the MRP: offers are opt-in and never applied automatically.
    const mrp = selectedVariant?.price_override ?? product.base_price
    const priceInfo: PriceInfo =
      priceInfoProp ?? { original: mrp, final: mrp, discountPercent: null, hasDiscount: false }
    const total = round2(priceInfo.final * quantity)
    const originalTotal = round2(priceInfo.original * quantity)

    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://inoyarouge.com'
    const productUrl = `${origin}/shop/${product.slug}`

    const offerSuffix = appliedOfferLabel ? ` [${appliedOfferLabel}]` : ''
    // India keeps its ₹ format; overseas prices carry the ISO code so staff can check the
    // currency against the shipping country.
    const fmt = (n: number) => (priceMarket === 'in' ? formatINR(n) : formatMoneyCode(n, priceMarket))
    const priceLine = priceInfo.hasDiscount
      ? `Price: ${fmt(total)} (MRP ${fmt(originalTotal)}, -${priceInfo.discountPercent}%)${offerSuffix}`
      : `Price: ${fmt(total)}`
    const cityLine = isIndia
      ? `${form.city.trim()}, ${form.state.trim()} — ${form.pincode.trim()}`
      : [form.city.trim(), form.state.trim(), form.pincode.trim()].filter(Boolean).join(', ')

    const message =
      `Hi Inoya Rouge, I'd like to order:\n\n` +
      `${quantity}× ${product.name}${shade ? ` — ${shade}` : ''}\n` +
      `${productUrl}\n` +
      `${priceLine}\n\n` +
      `Shipping to:\n` +
      `${form.fullName.trim()}\n` +
      `${(!isIndia && phoneLib && checkOverseasPhone(phoneLib, form.phone, form.country)) || form.phone.trim()}\n` +
      `${form.addressLine1.trim()}\n` +
      (line2 ? `${line2}\n` : '') +
      cityLine +
      (isIndia ? '' : `\n${countryName(form.country)}\n\nMarket: ${MARKETS[market].label} · prices in ${MARKETS[priceMarket].currency}`)

    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
    window.open(url, '_blank', 'noopener,noreferrer')
    setIsSubmitting(false)
    onClose()
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          role="presentation"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="buy-now-title"
            className="bg-white w-full max-w-lg max-h-[92vh] overflow-y-auto p-6 md:p-8 shadow-2xl"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={e => e.stopPropagation()}
            data-lenis-prevent="true"
          >
            <div className="flex items-start justify-between mb-6">
              <div>
                <h2
                  id="buy-now-title"
                  className="font-serif text-2xl md:text-3xl text-burgundy leading-tight"
                >
                  Shipping Details
                </h2>
                <p className="text-[13px] text-gray-600 mt-1">
                  {quantity}× {product.name}
                  {selectedVariant?.shade_name ? ` — ${selectedVariant.shade_name}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="text-gray-400 hover:text-gray-700 text-2xl leading-none -mt-1 -mr-1 w-8 h-8 flex items-center justify-center"
              >
                ×
              </button>
            </div>

            <button
              type="button"
              onClick={handleAutoDetect}
              disabled={geoStatus === 'locating'}
              className="w-full border border-gray-200 text-burgundy text-xs uppercase tracking-[0.15em] py-3 bg-transparent hover:border-burgundy/30 hover:bg-burgundy/5 transition-all outline-none disabled:opacity-50 disabled:cursor-wait mb-2"
            >
              {geoStatus === 'locating' ? 'Detecting…' : 'Auto-detect my address'}
            </button>
            {geoStatus === 'denied' && (
              <p className="text-[12px] text-gray-500 mb-4">
                Permission denied. Please fill the address manually below.
              </p>
            )}
            {geoStatus === 'failed' && (
              <p className="text-[12px] text-gray-500 mb-4">
                Couldn&apos;t detect your address. Please fill it in manually.
              </p>
            )}
            {geoStatus === 'filled' && (
              <p className="text-[12px] text-green-700 mb-4">
                Address auto-filled — please review and correct anything before proceeding.
              </p>
            )}
            {geoStatus === 'idle' && <div className="mb-4" />}
            {geoStatus === 'locating' && <div className="mb-4" />}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <Field
                label="Full Name"
                value={form.fullName}
                onChange={updateField('fullName')}
                error={errors.fullName}
                inputRef={firstInputRef}
                autoComplete="name"
              />
              {!isIndia && (
                <label className="block">
                  <span className="text-[12px] text-gray-600 mb-1.5 block uppercase tracking-wider">
                    Country
                  </span>
                  <select
                    value={form.country}
                    onChange={e => updateField('country')(e.target.value)}
                    disabled={!phoneLib}
                    autoComplete="country"
                    aria-invalid={!!errors.country}
                    className={`w-full border ${errors.country ? 'border-red-400' : 'border-gray-200'} bg-white px-3 py-2.5 text-[14px] text-gray-900 outline-none focus:border-burgundy transition-colors disabled:text-gray-400`}
                  >
                    <option value="">{phoneLib ? 'Choose a country' : 'Loading…'}</option>
                    {countryOptions.map(c => (
                      <option key={c.code} value={c.code}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  {errors.country && <span className="text-[11px] text-red-500 mt-1 block">{errors.country}</span>}
                </label>
              )}
              {isIndia ? (
                <Field
                  label="Phone"
                  value={form.phone}
                  onChange={updateField('phone')}
                  error={errors.phone}
                  placeholder="10-digit mobile number"
                  inputMode="tel"
                  autoComplete="tel"
                />
              ) : (
                <label className="block">
                  <span className="text-[12px] text-gray-600 mb-1.5 block uppercase tracking-wider">
                    Mobile number
                  </span>
                  <div className={`flex border ${errors.phone ? 'border-red-400' : 'border-gray-200'} bg-white focus-within:border-burgundy transition-colors`}>
                    <span className="flex items-center px-3 text-[14px] text-gray-600 border-r border-gray-200 bg-gray-50 select-none">
                      {dialCode ?? '+'}
                    </span>
                    <input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      value={form.phone}
                      onChange={e => updateField('phone')(e.target.value)}
                      placeholder={form.country ? 'Mobile number' : 'Choose a country first'}
                      aria-invalid={!!errors.phone}
                      className="flex-1 min-w-0 px-3 py-2.5 text-[14px] text-gray-900 outline-none bg-transparent"
                    />
                  </div>
                  {errors.phone && <span className="text-[11px] text-red-500 mt-1 block">{errors.phone}</span>}
                </label>
              )}
              <Field
                label="Address Line 1"
                value={form.addressLine1}
                onChange={updateField('addressLine1')}
                error={errors.addressLine1}
                autoComplete="address-line1"
              />
              <Field
                label="Address Line 2 (optional)"
                value={form.addressLine2}
                onChange={updateField('addressLine2')}
                autoComplete="address-line2"
              />
              <div className="grid grid-cols-2 gap-4">
                <Field
                  label="City"
                  value={form.city}
                  onChange={updateField('city')}
                  error={errors.city}
                  autoComplete="address-level2"
                />
                <Field
                  label={isIndia ? 'State' : 'State / Region (optional)'}
                  value={form.state}
                  onChange={updateField('state')}
                  error={errors.state}
                  autoComplete="address-level1"
                />
              </div>
              <Field
                label={isIndia ? 'Pincode' : form.country === 'AE' ? 'Postcode (optional)' : 'Postcode / ZIP'}
                value={form.pincode}
                onChange={updateField('pincode')}
                error={errors.pincode}
                inputMode={isIndia ? 'numeric' : 'text'}
                autoComplete="postal-code"
              />

              <button
                type="submit"
                disabled={isSubmitting}
                className="group/btn relative overflow-hidden w-full bg-burgundy text-white text-xs uppercase tracking-[0.15em] py-4 outline-none mt-2 disabled:opacity-70 disabled:cursor-wait flex items-center justify-center gap-2"
              >
                <span className="absolute top-0 -left-[100%] w-[60%] h-full bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-[-25deg] transition-all duration-[800ms] ease-in-out group-hover/btn:left-[200%]" />
                <span className="relative z-10 flex items-center gap-2">
                  {isSubmitting && (
                    <span
                      aria-hidden
                      className="inline-block w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin"
                    />
                  )}
                  {isSubmitting ? 'Sending…' : 'Proceed to Order'}
                </span>
              </button>
              <p className="text-[11px] text-gray-500 text-center">
                Continues on WhatsApp with your order and shipping address.
              </p>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

interface FieldProps {
  label: string
  value: string
  onChange: (v: string) => void
  error?: string
  placeholder?: string
  inputMode?: 'text' | 'tel' | 'numeric'
  autoComplete?: string
  inputRef?: React.RefObject<HTMLInputElement | null>
}

function Field({
  label,
  value,
  onChange,
  error,
  placeholder,
  inputMode,
  autoComplete,
  inputRef,
}: FieldProps) {
  return (
    <label className="block">
      <span className="text-[12px] text-gray-600 mb-1.5 block uppercase tracking-wider">
        {label}
      </span>
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        inputMode={inputMode}
        autoComplete={autoComplete}
        className={`w-full border ${error ? 'border-red-400' : 'border-gray-200'
          } bg-white px-3 py-2.5 text-[14px] text-gray-900 outline-none focus:border-burgundy transition-colors`}
      />
      {error && <span className="text-[11px] text-red-500 mt-1 block">{error}</span>}
    </label>
  )
}
