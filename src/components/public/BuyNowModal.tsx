'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { Product, ProductVariant, Promotion } from '@/lib/types'
import { formatINR } from '@/lib/pricing'
import {
  countryToMarket,
  formatMoney,
  formatMoneyCode,
  getMarketPricing,
  offerKey,
  preselectCountry,
  priceWithOffers,
  round2,
  type Market,
} from '@/lib/markets'
import { countryName, deliveryCountries, dialCode, hasPostcode, isDeliveryCountry, popularCountries } from '@/lib/countries'
import CountryPicker from './CountryPicker'
import { INDIAN_STATES, matchIndianState, pincodeFitsState } from '@/lib/india'
import { useDetectedCountry, useMarketChoice } from '@/lib/useMarket'
import { useDialogFocus } from '@/lib/useDialogFocus'
import OffersPanel from './OffersPanel'

// Real per-country mobile number rules, loaded only for delivery outside India.
type PhoneLib = typeof import('libphonenumber-js/mobile')
type CountryCode = import('libphonenumber-js/mobile').CountryCode

const importPhoneLib = () => import('libphonenumber-js/mobile')
const PHONE_LIB_TIMEOUT = 8000
// A form that just opened ignores taps meant for the button under it, until there has been
// no tap for this long, or for this long in all.
const TAP_GUARD = 600
const TAP_GUARD_MAX = 2000

interface BuyNowModalProps {
  isOpen: boolean
  onClose: () => void
  product: Product
  selectedVariant: ProductVariant | undefined
  quantity: number
  promotions: Promotion[]
  /** Offers applied on the product page, as offerKey() values. */
  appliedOfferKeys: string[]
  /** The market the shopper is browsing. The delivery country decides the price here. */
  market: Market
}

type AddressForm = {
  fullName: string
  phone: string
  addressLine1: string
  addressLine2: string
  city: string
  state: string
  pincode: string
  /** Delivery country (ISO code); '' until it is known or chosen. */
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

/** Moves the form to a country. State and postcode belong to the old one, so they go. */
function withCountry(form: AddressForm, country: string): AddressForm {
  return form.country === country ? form : { ...form, country, state: '', pincode: '' }
}

/**
 * Checks a number against the delivery country's rules; returns it in international format.
 * Compares dial codes, not countries: the Isle of Man shares the UK's numbers, the Vatican
 * shares Italy's, and so on.
 */
function checkOverseasPhone(lib: PhoneLib, raw: string, country: string): string | null {
  const s = raw.trim()
  if (!s || !lib.isSupportedCountry(country)) return null
  const p = lib.parsePhoneNumberFromString(s, country as CountryCode)
  if (!p || !p.isValid() || p.countryCallingCode !== lib.getCountryCallingCode(country as CountryCode)) return null
  return p.formatInternational()
}

/** Used only when the real rules can't be downloaded. */
function looksLikePhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, '').length
  return /^\+?[\d\s().-]+$/.test(raw.trim()) && digits >= 6 && digits <= 15
}

type GeoStatus = 'idle' | 'locating' | 'denied' | 'failed' | 'filled'

const WHATSAPP_NUMBER = '919836048717'

// 16px on phones: Safari on iPhone zooms the page when a smaller field is focused.
const fieldCls = (error?: string) =>
  `w-full border ${error ? 'border-red-700' : 'border-[#8a8a8a]'} bg-white px-3 py-2.5 text-[16px] md:text-[14px] text-gray-900 placeholder:text-gray-500 outline-none focus:border-burgundy focus:ring-1 focus:ring-burgundy transition-colors`

export default function BuyNowModal({
  isOpen,
  onClose,
  product,
  selectedVariant,
  quantity,
  promotions,
  appliedOfferKeys,
  market,
}: BuyNowModalProps) {
  const [form, setForm] = useState<AddressForm>(EMPTY_FORM)
  const [errors, setErrors] = useState<Partial<Record<keyof AddressForm, string>>>({})
  const [geoStatus, setGeoStatus] = useState<GeoStatus>('idle')
  const [phoneLib, setPhoneLib] = useState<PhoneLib | null>(null)
  const [phoneLibFailed, setPhoneLibFailed] = useState(false)
  // True once the shopper sets the country in this form; until then it follows the site.
  const [countryPicked, setCountryPicked] = useState(false)
  // Offers applied (true) or removed (false) in this form, on top of the product page's.
  const [offerChanges, setOfferChanges] = useState<Record<string, boolean>>({})
  const choice = useMarketChoice()
  const detected = useDetectedCountry()

  const phoneId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const countryRef = useRef<HTMLButtonElement>(null)
  const restoreFocus = useDialogFocus(dialogRef, isOpen, onClose, countryRef)

  // One order per opening. The button can still be pressed while the form animates out, so
  // this is a ref: it blocks the second click of a double click straight away.
  const canSubmit = useRef(false)
  useEffect(() => {
    canSubmit.current = isOpen
  }, [isOpen])

  // Otherwise an impatient second tap on Buy now could close the form or apply an offer.
  const [acceptsTaps, setAcceptsTaps] = useState(false)
  useEffect(() => {
    if (!isOpen) return
    const latest = Date.now() + TAP_GUARD_MAX
    let timer: ReturnType<typeof setTimeout>
    const stop = () => {
      clearTimeout(timer)
      window.removeEventListener('pointerdown', wait, true)
    }
    const wait = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        stop()
        setAcceptsTaps(true)
      }, Math.min(TAP_GUARD, latest - Date.now()))
    }
    wait()
    window.addEventListener('pointerdown', wait, true)
    return stop
  }, [isOpen])

  const changeCountry = (country: string) => {
    if (country === form.country) return
    setForm((prev) => withCountry(prev, country))
    setErrors((prev) => ({ ...prev, country: undefined, state: undefined, pincode: undefined, phone: undefined }))
  }

  // State is adjusted while rendering (not in an effect), so the form never shows a frame
  // with the previous country or offers.
  const [wasOpen, setWasOpen] = useState(false)
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen)
    if (isOpen) {
      setGeoStatus('idle')
      setAcceptsTaps(false)
      const guess = preselectCountry(choice, detected)
      if (!countryPicked) changeCountry(isDeliveryCountry(guess) ? guess : '')
    }
  }
  const offersFrom = `${selectedVariant?.id}|${appliedOfferKeys.join()}`
  const [lastOffersFrom, setLastOffersFrom] = useState(offersFrom)
  if (offersFrom !== lastOffersFrom) {
    setLastOffersFrom(offersFrom)
    setOfferChanges({})
  }

  const isIndia = form.country === 'IN'
  const place = form.country ? countryName(form.country) : ''
  const postcodeRequired = !form.country || hasPostcode(form.country)

  // --- Price: always the delivery country's ---
  const deliveryMarket = form.country ? countryToMarket(form.country) : market
  const { mrp, priceMarket, offers } = useMemo(
    () => getMarketPricing(product, selectedVariant, deliveryMarket, promotions),
    // isOpen: offer dates are judged again each time the form opens.
    [product, selectedVariant, deliveryMarket, promotions, isOpen],
  )
  // Two countries can share a currency: without a € price, both the USA and Germany pay in $.
  const currencyChanged = priceMarket !== getMarketPricing(product, selectedVariant, market).priceMarket
  const isApplied = (key: string) => offerChanges[key] ?? appliedOfferKeys.includes(key)
  const appliedOffers = offers.filter((o) => isApplied(offerKey(o)))
  const priceInfo = priceWithOffers(mrp, appliedOffers)
  const total = round2(priceInfo.final * quantity)
  const originalTotal = round2(priceInfo.original * quantity)
  const offerLost = [...appliedOfferKeys, ...Object.keys(offerChanges)].some(
    (key) => isApplied(key) && !offers.some((o) => offerKey(o) === key),
  )

  const toggleOffer = (id: string) => {
    const offer = offers.find((o) => o.id === id)
    if (!offer) return
    const key = offerKey(offer)
    setOfferChanges((prev) => ({ ...prev, [key]: !isApplied(key) }))
  }

  // --- Phone rules: tried twice, then the form falls back to a basic check ---
  const needsPhoneLib = isOpen && !!form.country && !isIndia && !phoneLib
  useEffect(() => {
    if (!needsPhoneLib) return
    let cancelled = false
    const fail = () => {
      if (!cancelled) setPhoneLibFailed(true)
    }
    const timer = setTimeout(fail, PHONE_LIB_TIMEOUT)
    importPhoneLib()
      .catch(importPhoneLib)
      .then((lib) => {
        if (!cancelled) setPhoneLib(lib)
      })
      .catch(fail)
      .finally(() => clearTimeout(timer))
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [needsPhoneLib])

  const countries = useMemo(() => (isOpen ? deliveryCountries() : []), [isOpen])
  const popular = useMemo(() => (isOpen ? popularCountries() : []), [isOpen])
  const dial = form.country ? dialCode(form.country) : null

  const updateField = (key: keyof AddressForm) => (v: string) => {
    setForm((prev) => ({ ...prev, [key]: v }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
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
          if (!res.ok) throw new Error('Address lookup failed')
          const a = (await res.json()).address ?? {}
          // Closed while looking up: leave the form as the shopper left it.
          if (!canSubmit.current) return
          const line1 = [a.house_number, a.road].filter(Boolean).join(' ') || a.suburb || ''
          const line2 = a.neighbourhood || a.suburb || ''
          const city = a.city || a.town || a.village || a.county || ''
          if (!line1 && !city && !a.postcode) {
            setGeoStatus('failed')
            return
          }
          const code = String(a.country_code ?? '').toUpperCase()
          setForm((prev) => {
            const next = isDeliveryCountry(code) ? withCountry(prev, code) : prev
            const india = next.country === 'IN'
            return {
              ...next,
              addressLine1: line1 || next.addressLine1,
              addressLine2: line2 && line2 !== line1 ? line2 : next.addressLine2,
              city: city || next.city,
              state: (india ? matchIndianState(a.state) : a.state) || next.state,
              pincode: (india ? a.postcode?.replace(/\s/g, '') : a.postcode) || next.pincode,
            }
          })
          if (isDeliveryCountry(code)) setCountryPicked(true)
          setErrors({})
          setGeoStatus('filled')
        } catch {
          setGeoStatus('failed')
        } finally {
          clearTimeout(timeout)
        }
      },
      (err) => {
        setGeoStatus(err.code === err.PERMISSION_DENIED ? 'denied' : 'failed')
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    )
  }

  const validate = (): boolean => {
    const next: Partial<Record<keyof AddressForm, string>> = {}
    const pincode = form.pincode.trim()
    if (!form.country) next.country = 'Choose a country'
    if (!form.fullName.trim()) next.fullName = 'Required'
    if (!form.addressLine1.trim()) next.addressLine1 = 'Required'
    if (!form.city.trim()) next.city = 'Required'
    if (isIndia) {
      // Allow a leading +91 / 91 / 0; Indian mobiles are 10 digits starting 6–9.
      const phoneDigits = form.phone.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '')
      if (!/^[6-9]\d{9}$/.test(phoneDigits)) next.phone = 'Enter a valid 10-digit Indian mobile number'
      if (!form.state) next.state = 'Choose a state'
      if (!/^[1-9]\d{5}$/.test(pincode)) next.pincode = 'Enter a 6-digit pincode'
      else if (form.state && !pincodeFitsState(pincode, form.state)) {
        next.pincode = `This pincode isn't in ${form.state}. Check the state or the pincode.`
      }
    } else if (form.country) {
      if (phoneLib) {
        if (!checkOverseasPhone(phoneLib, form.phone, form.country)) next.phone = `Enter a valid ${place} mobile number`
      } else if (!phoneLibFailed) {
        next.phone = 'Still loading, please try again in a moment'
      } else if (!looksLikePhone(form.phone)) {
        next.phone = 'Enter a valid mobile number'
      }
      if (!pincode && postcodeRequired) next.pincode = 'Required'
      else if (pincode && !/^[A-Za-z0-9][A-Za-z0-9 -]{1,11}$/.test(pincode)) {
        next.pincode = 'Enter a valid postcode'
      }
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!canSubmit.current) return
    if (!validate()) {
      // Once the errors are on the page, so a screen reader reads the field with its error.
      requestAnimationFrame(() => dialogRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    canSubmit.current = false

    const shade = selectedVariant?.shade_name
    const line2 = form.addressLine2.trim()
    const offerSuffix = appliedOffers.length > 0 ? ` [${appliedOffers.map((o) => o.label).join(' + ')}]` : ''
    // India keeps its ₹ format; overseas prices carry the ISO code so staff can check the
    // currency against the delivery country.
    const fmt = (n: number) => (priceMarket === 'in' ? formatINR(n) : formatMoneyCode(n, priceMarket))
    const priceLine = priceInfo.hasDiscount
      ? `Price: ${fmt(total)} (MRP ${fmt(originalTotal)}, -${priceInfo.discountPercent}%)${offerSuffix}`
      : `Price: ${fmt(total)}`
    const cityLine = isIndia
      ? `${form.city.trim()}, ${form.state} — ${form.pincode.trim()}`
      : [form.city.trim(), form.state.trim(), form.pincode.trim()].filter(Boolean).join(', ')

    const rawPhone = form.phone.trim()
    let phoneLine = rawPhone
    if (!isIndia) {
      phoneLine =
        (phoneLib && checkOverseasPhone(phoneLib, rawPhone, form.country)) ||
        `${rawPhone}${rawPhone.startsWith('+') ? '' : ` (dial code +${dial})`}\nPhone number not checked`
    }

    const message =
      `Hi Inoya Rouge, I'd like to order:\n\n` +
      `${quantity}× ${product.name}${shade ? ` — ${shade}` : ''}\n` +
      `${window.location.origin}/shop/${product.slug}\n` +
      `${priceLine}\n\n` +
      `Shipping to:\n` +
      `${form.fullName.trim()}\n` +
      `${phoneLine}\n` +
      `${form.addressLine1.trim()}\n` +
      (line2 ? `${line2}\n` : '') +
      `${cityLine}\n${place}` +
      (detected && detected !== form.country
        ? `\n\nCheck: visitor appears to be in ${countryName(detected)}, delivery to ${place}. Confirm the address before payment.`
        : '')

    window.open(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`,
      '_blank',
      'noopener,noreferrer',
    )
    onClose()
  }

  return (
    <AnimatePresence onExitComplete={restoreFocus}>
      {isOpen && (
        <motion.div
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 ${acceptsTaps ? '' : 'pointer-events-none'}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          role="presentation"
        >
          <motion.div
            ref={dialogRef}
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
                className="text-gray-600 hover:text-gray-900 text-2xl leading-none -mt-2 -mr-3 w-11 h-11 shrink-0 flex items-center justify-center"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              <CountryPicker
                label="Deliver to"
                value={form.country}
                onChange={(v) => {
                  setCountryPicked(true)
                  changeCountry(v)
                }}
                error={errors.country}
                buttonRef={countryRef}
                placeholder="Choose a country"
                countries={countries}
                popular={popular}
              />

              <div className="bg-peach px-4 py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[12px] text-gray-600 uppercase tracking-wider">Total</span>
                  <span>
                    {priceInfo.hasDiscount && (
                      <span className="text-[14px] text-gray-600 mr-2">
                        <span className="sr-only">Was </span>
                        <s>{formatMoney(originalTotal, priceMarket)}</s>
                      </span>
                    )}{' '}
                    <span className="text-[20px] font-medium text-burgundy">{formatMoney(total, priceMarket)}</span>
                  </span>
                </div>
                <div aria-live="polite" className="text-[12px] text-gray-600">
                  {!form.country && <p className="mt-1">Choose where to deliver to see the final price.</p>}
                  {form.country && currencyChanged && (
                    <p className="mt-1">Price updated for delivery to {place}.</p>
                  )}
                  {offerLost && (
                    <p className="mt-1">
                      The offer you applied isn&apos;t available for this delivery country, so it was removed.
                    </p>
                  )}
                </div>
              </div>

              {offers.length > 0 && (
                <OffersPanel
                  offers={offers}
                  appliedOfferIds={appliedOffers.map((o) => o.id)}
                  onToggle={toggleOffer}
                  mrp={mrp}
                  savings={priceInfo.original - priceInfo.final}
                  market={deliveryMarket}
                  priceMarket={priceMarket}
                />
              )}

              <div>
                <button
                  type="button"
                  onClick={handleAutoDetect}
                  disabled={geoStatus === 'locating'}
                  className="w-full min-h-[44px] border border-[#8a8a8a] text-burgundy text-xs uppercase tracking-[0.15em] py-3 bg-transparent hover:border-burgundy/30 hover:bg-burgundy/5 transition-all outline-none focus-visible:ring-2 focus-visible:ring-burgundy disabled:opacity-50 disabled:cursor-wait"
                >
                  {geoStatus === 'locating' ? 'Detecting…' : 'Auto-detect my address'}
                </button>
                <div aria-live="polite" className="text-[12px]">
                  {geoStatus === 'denied' && (
                    <p className="text-gray-600 mt-2">Permission denied. Please fill the address manually below.</p>
                  )}
                  {geoStatus === 'failed' && (
                    <p className="text-gray-600 mt-2">Couldn&apos;t detect your address. Please fill it in manually.</p>
                  )}
                  {geoStatus === 'filled' && (
                    <p className="text-green-700 mt-2">
                      Address auto-filled — please review and correct anything before proceeding.
                    </p>
                  )}
                </div>
              </div>

              <Field
                label="Full Name"
                value={form.fullName}
                onChange={updateField('fullName')}
                error={errors.fullName}
                autoComplete="name"
              />
              {isIndia ? (
                <Field
                  label={market === 'in' ? 'Phone' : "Recipient's Indian mobile number"}
                  value={form.phone}
                  onChange={updateField('phone')}
                  error={errors.phone}
                  placeholder="10-digit mobile number"
                  inputMode="tel"
                  autoComplete="tel"
                />
              ) : (
                <div>
                  <label htmlFor={phoneId} className="text-[12px] text-gray-600 mb-1.5 block uppercase tracking-wider">
                    Mobile number
                  </label>
                  <div className={`flex border ${errors.phone ? 'border-red-700' : 'border-[#8a8a8a]'} bg-white focus-within:border-burgundy focus-within:ring-1 focus-within:ring-burgundy transition-colors`}>
                    {dial && (
                      <span className="flex items-center px-3 text-[16px] md:text-[14px] text-gray-600 border-r border-gray-200 bg-gray-50 select-none">
                        +{dial}
                      </span>
                    )}
                    <input
                      id={phoneId}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      value={form.phone}
                      onChange={e => updateField('phone')(e.target.value)}
                      placeholder={form.country ? 'Mobile number' : 'Choose a country first'}
                      aria-required="true"
                      aria-invalid={!!errors.phone}
                      aria-describedby={errors.phone ? `${phoneId}-error` : undefined}
                      className="flex-1 min-w-0 px-3 py-2.5 text-[16px] md:text-[14px] text-gray-900 placeholder:text-gray-500 outline-none bg-transparent"
                    />
                  </div>
                  <FieldError id={`${phoneId}-error`} error={errors.phone} />
                </div>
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  label="City"
                  value={form.city}
                  onChange={updateField('city')}
                  error={errors.city}
                  autoComplete="address-level2"
                />
                {isIndia ? (
                  <SelectField
                    label="State"
                    value={form.state}
                    onChange={updateField('state')}
                    error={errors.state}
                    autoComplete="address-level1"
                    placeholder="Choose a state"
                    options={INDIAN_STATES.map((s) => ({ value: s, label: s }))}
                  />
                ) : (
                  <Field
                    label="State / Region (optional)"
                    value={form.state}
                    onChange={updateField('state')}
                    error={errors.state}
                    autoComplete="address-level1"
                  />
                )}
              </div>
              <Field
                label={isIndia ? 'Pincode' : postcodeRequired ? 'Postcode / ZIP' : 'Postcode (optional)'}
                value={form.pincode}
                onChange={updateField('pincode')}
                error={errors.pincode}
                inputMode={isIndia ? 'numeric' : 'text'}
                autoComplete="postal-code"
              />

              <button
                type="submit"
                className="group/btn relative overflow-hidden w-full bg-burgundy text-white text-xs uppercase tracking-[0.15em] py-4 outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2 mt-2 flex items-center justify-center"
              >
                <span className="absolute top-0 -left-[100%] w-[60%] h-full bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-[-25deg] transition-all duration-[800ms] ease-in-out group-hover/btn:left-[200%]" />
                <span className="relative z-10">Proceed to Order</span>
              </button>
              <p className="text-[11px] text-gray-600 text-center">
                Continues on WhatsApp with your order and shipping address.
              </p>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Linked to its field by aria-describedby, so a screen reader reads it with the field. */
function FieldError({ id, error }: { id: string; error?: string }) {
  if (!error) return null
  return (
    <span id={id} className="text-[12px] text-red-700 mt-1 block">
      {error}
    </span>
  )
}

/** Fields that can be left empty say so in their label. */
const isRequired = (label: string) => !label.includes('(optional)')

interface FieldProps {
  label: string
  value: string
  onChange: (v: string) => void
  error?: string
  placeholder?: string
  inputMode?: 'text' | 'tel' | 'numeric'
  autoComplete?: string
}

function Field({ label, value, onChange, error, placeholder, inputMode, autoComplete }: FieldProps) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="text-[12px] text-gray-600 mb-1.5 block uppercase tracking-wider">{label}</label>
      <input
        id={id}
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        inputMode={inputMode}
        autoComplete={autoComplete}
        aria-required={isRequired(label)}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={fieldCls(error)}
      />
      <FieldError id={`${id}-error`} error={error} />
    </div>
  )
}

interface SelectFieldProps {
  label: string
  value: string
  onChange: (v: string) => void
  error?: string
  placeholder: string
  autoComplete?: string
  options: { value: string; label: string }[]
  selectRef?: React.RefObject<HTMLSelectElement | null>
}

function SelectField({ label, value, onChange, error, placeholder, autoComplete, options, selectRef }: SelectFieldProps) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="text-[12px] text-gray-600 mb-1.5 block uppercase tracking-wider">{label}</label>
      <span className="relative block">
        <select
          id={id}
          ref={selectRef}
          value={value}
          onChange={e => onChange(e.target.value)}
          autoComplete={autoComplete}
          aria-required={isRequired(label)}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          // Safari draws its own grey, rounded box unless appearance is off.
          className={`${fieldCls(error)} appearance-none rounded-none pr-10 text-ellipsis`}
        >
          <option value="">{placeholder}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500"
        >
          <path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </span>
      <FieldError id={`${id}-error`} error={error} />
    </div>
  )
}
