'use client'

import { useState, useMemo, useEffect, useRef, useId } from 'react'
import Image from '@/components/public/BlurImage'
import type { Product, ProductVariant, Promotion, Offer } from '@/lib/types'
import { DEFAULT_MARKET, formatMoney, getMarketPricing, offerKey, priceWithOffers, withMarketMrp } from '@/lib/markets'
import { bestOfferAmount } from '@/lib/pricing'
import { useMarket } from '@/lib/useMarket'
import { takeEarlyTaps } from '@/lib/earlyTaps'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import BuyNowModal from './BuyNowModal'
import MarketSelector from './MarketSelector'
import OffersPanel from './OffersPanel'
import OfferPrice from './OfferPrice'
import ProductAccordion from './ProductAccordion'
import { Check, ChevronDown, Tag } from 'lucide-react'

const NO_PROMOTIONS: Promotion[] = []

interface ShadeSelectorProps {
  variants: ProductVariant[]
  product: Product
  promotions?: Promotion[]
}

export default function ShadeSelector({ variants, product, promotions = NO_PROMOTIONS }: ShadeSelectorProps) {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [selectedImageIndex, setSelectedImageIndex] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [isBuyModalOpen, setIsBuyModalOpen] = useState(false)
  const [askQuantity, setAskQuantity] = useState(false)
  const [isOffersOpen, setIsOffersOpen] = useState(false)
  const [isDescExpanded, setIsDescExpanded] = useState(false)
  const [descOverflows, setDescOverflows] = useState(false)
  const descRef = useRef<HTMLParagraphElement>(null)
  // Offers are opt-in: nothing is applied until the shopper taps Apply. Stored by offerKey,
  // not id, so an applied offer carries over when the country changes.
  const [appliedOfferKeys, setAppliedOfferKeys] = useState<string[]>([])
  const market = useMarket()
  const reduceMotion = useReducedMotion()
  const offersPanelId = useId()

  const selectedVariant = variants[selectedIndex] ?? variants[0]

  // Short description resolves per shade: use the shade's override if set,
  // otherwise fall back to the product-level value.
  const resolvedDescription =
    selectedVariant?.description ||
    product.description ||
    null

  // The per-variant gallery. Fall back to the single `image_url` for legacy variants.
  const galleryImages = useMemo(() => {
    const g = selectedVariant?.images ?? []
    if (g.length > 0) return g.map((img) => ({ id: img.id, url: img.url }))
    if (selectedVariant?.image_url) {
      return [{ id: `legacy-${selectedVariant.id}`, url: selectedVariant.image_url }]
    }
    return [] as { id: string; url: string }[]
  }, [selectedVariant])

  // Taps made before the page was ready. An early "+" can't be counted, so then the shopper
  // is asked for the quantity instead of being shown a form that may have the wrong one.
  useEffect(() => {
    const early = takeEarlyTaps()
    if (early.shade !== undefined && early.shade < variants.length) setSelectedIndex(early.shade)
    if (early.buy) {
      if (early.quantity) setAskQuantity(true)
      else setIsBuyModalOpen(true)
    }
  }, [variants.length])

  // Reset the image index and description expansion when the user switches to a different shade.
  useEffect(() => {
    setSelectedImageIndex(0)
    setIsDescExpanded(false)
  }, [selectedIndex])

  // Detect whether the clamped paragraph actually overflows (2 lines).
  useEffect(() => {
    const el = descRef.current
    if (!el) return
    setDescOverflows(el.scrollHeight > el.clientHeight)
  }, [resolvedDescription])

  // Computed only once the market is known (after hydration), so offer dates are judged
  // against the browser's clock rather than the cached page's render time.
  const pricing = useMemo(
    () => (market ? getMarketPricing(product, selectedVariant, market, promotions) : null),
    [product, selectedVariant, market, promotions],
  )
  const offers: Offer[] = useMemo(() => pricing?.offers ?? [], [pricing])

  const appliedOffers = useMemo(
    () => offers.filter((o) => appliedOfferKeys.includes(offerKey(o))),
    [offers, appliedOfferKeys],
  )

  const toggleOffer = (id: string) => {
    const offer = offers.find((o) => o.id === id)
    if (!offer) return
    const key = offerKey(offer)
    setAppliedOfferKeys((prev) =>
      prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key],
    )
  }

  const selectShade = (index: number) => {
    if (index === selectedIndex) return
    setSelectedIndex(index)
    // A shade's own offer belongs to that shade; the next one's has to be applied again.
    setAppliedOfferKeys((prev) => prev.filter((key) => key !== 'variant'))
  }

  // US dollars until the market is known (after hydration). Never visible: the price itself
  // comes from the per-market spans until then, and the accordion starts closed.
  const { mrp: displayMrp, priceMarket } = useMemo(
    () => pricing ?? getMarketPricing(product, selectedVariant, DEFAULT_MARKET),
    [pricing, product, selectedVariant],
  )
  const priceInfo = priceWithOffers(displayMrp, appliedOffers)
  const bestAmount = bestOfferAmount(offers, priceInfo.original, (n) => formatMoney(n, priceMarket))

  // Accordion content resolves per shade with product fallback. Empty sections are
  // filtered out. The typed MRP line in "Something Extra" is swapped for the MRP actually
  // shown.
  const accordionItems = useMemo(() => {
    const extra = selectedVariant?.additional_info || product.additional_info
    return [
      { title: 'What Am I?', content: selectedVariant?.about_product || product.about_product },
      { title: 'Why Am I irresistible?', content: selectedVariant?.what_makes_unique || product.what_makes_unique },
      { title: 'Use Me Now and U will never look back', content: selectedVariant?.how_to_use || product.how_to_use },
      { title: 'You will love my ingredients', content: selectedVariant?.ingredients || product.ingredients },
      { title: 'Something Extra', content: extra ? withMarketMrp(extra, displayMrp, priceMarket) : null },
    ].filter(
      (item): item is { title: string; content: string } => !!item.content,
    )
  }, [selectedVariant, product, displayMrp, priceMarket])

  const changeQuantity = (by: number) => {
    setQuantity((q) => Math.max(1, q + by))
    setAskQuantity(false)
  }

  const handleBuyNowClick = () => {
    setAskQuantity(false)
    if (product.buy_url) {
      window.open(product.buy_url, '_blank', 'noopener,noreferrer')
      return
    }
    setIsBuyModalOpen(true)
  }

  return (
    <div className="bg-cream min-h-[calc(100dvh-60px)] md:py-0 py-8">
      <div className="max-w-[1200px] 2xl:max-w-[1400px] mx-auto px-4">
        <div className="flex flex-col md:flex-row gap-8 md:gap-16 items-start">

          {/* Left Column: Images + Accordion. */}
          <div className="w-full md:w-[55%] 2xl:w-[60%] flex flex-col gap-8 md:gap-12 md:py-16">

            {/* Images */}
            <div className="flex flex-col-reverse md:flex-row gap-4">

              {/* Thumbnails for the selected shade's gallery */}
              <div data-lenis-prevent="true" className="flex md:flex-col flex-row gap-4 overflow-x-auto md:overflow-y-auto md:w-24 shrink-0 md:max-h-[600px] no-scrollbar py-1 px-1">
                {galleryImages.map((img, i) => (
                  <button
                    key={img.id}
                    onClick={() => setSelectedImageIndex(i)}
                    aria-label={`Photo ${i + 1} of ${galleryImages.length}`}
                    aria-pressed={i === selectedImageIndex}
                    className={`relative w-16 h-16 md:w-20 md:h-24 flex-shrink-0 transition-all ${i === selectedImageIndex
                        ? 'opacity-100 ring-1 ring-burgundy ring-offset-2'
                        : 'opacity-60 hover:opacity-100'
                      }`}
                  >
                    <Image
                      src={img.url}
                      alt=""
                      fill
                      quality={60}
                      className="object-cover rounded-sm"
                      sizes="80px"
                    />
                  </button>
                ))}
              </div>

              {/* Main Featured Image — opacity-swap within the selected shade's gallery */}
              <div className="relative aspect-[4/5] w-full flex-grow">
                {galleryImages.map((img, i) => (
                  <Image
                    key={img.id}
                    src={img.url}
                    alt={i === selectedImageIndex ? `${product.name} — ${selectedVariant?.shade_name ?? ''}` : ''}
                    fill
                    quality={70}
                    className={`object-cover transition-opacity duration-300 ${i === selectedImageIndex ? 'opacity-100 relative' : 'opacity-0 absolute inset-0'
                      }`}
                    sizes="(max-width: 768px) 100vw, (max-width: 1536px) 620px, 740px"
                    priority={i === 0 && selectedIndex === 0}
                  />
                ))}
                {galleryImages.length === 0 && (
                  <div className="flex items-center justify-center h-full text-gray-600 bg-warm-pink/20 text-sm">
                    No image available
                  </div>
                )}
              </div>
            </div>

            {/* Desktop Accordion Region */}
            {accordionItems.length > 0 && (
              <div className="w-full mt-4 hidden md:block">
                <ProductAccordion items={accordionItems} />
              </div>
            )}
          </div>

          {/* Right Column: Product Content. Pinned by its bottom edge (self-end + bottom-0): it
              scrolls with the page until Buy Now is in view, then waits for a longer left
              column. The min height keeps a short column at the top of the screen. */}
          <div className="w-full md:w-[45%] 2xl:w-[40%] flex flex-col md:pt-20 md:pb-10 md:sticky md:bottom-0 md:self-end md:min-h-[calc(100dvh-60px)]">
            <h1 className="font-serif text-4xl lg:text-5xl 2xl:text-6xl leading-[1.1] text-burgundy mb-6 tracking-wide">
              {product.name}
            </h1>

            {resolvedDescription && (
              <div className="mb-6">
                <p
                  ref={descRef}
                  className="text-gray-700 text-[15px] leading-relaxed whitespace-pre-line"
                  style={!isDescExpanded ? { display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' } : undefined}
                >
                  {resolvedDescription}
                </p>
                {(descOverflows || isDescExpanded) && (
                  <button
                    type="button"
                    onClick={() => setIsDescExpanded((v) => !v)}
                    aria-expanded={isDescExpanded}
                    className="mt-1 text-burgundy underline underline-offset-2 text-[13px] hover:opacity-70 transition-opacity"
                  >
                    {isDescExpanded ? 'Read less' : 'Read more'}
                  </button>
                )}
              </div>
            )}

            {/* Price — MRP until an offer is applied, then the animated offer price */}
            <OfferPrice
              product={product}
              variant={selectedVariant}
              market={market}
              priceMarket={priceMarket}
              priceInfo={priceInfo}
            />
            <MarketSelector variant="line" />

            <hr className="border-gray-200 mb-8" />

            {/* Shade Selection */}
            {variants.length > 0 && (
              <div className="mb-8">
                <div className="text-[14px] text-gray-600 mb-4 block">
                  Shade: <span className="text-gray-900 font-medium ml-1">{selectedVariant?.shade_name || 'Select a shade'}</span>
                </div>

                <div className="flex flex-wrap gap-4 px-1">
                  {variants.map((v, i) => (
                    <button
                      key={v.id}
                      onClick={() => selectShade(i)}
                      data-early={i}
                      aria-label={v.shade_name}
                      aria-pressed={i === selectedIndex}
                      className={`w-9 h-9 md:w-[38px] md:h-[38px] rounded-full flex-shrink-0 relative transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-burgundy ${i === selectedIndex
                        ? 'ring-1 ring-offset-4 ring-gray-600 scale-105'
                        : 'ring-1 ring-gray-300 ring-offset-0 hover:scale-105 hover:shadow-sm'
                        }`}
                      style={{ backgroundColor: v.shade_color ?? '#ccc' }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div className="mb-8">
              <div role="group" aria-label="Quantity" className="flex items-center border border-[#8a8a8a] bg-transparent w-[100px] h-11">
                <button
                  type="button"
                  onClick={() => changeQuantity(-1)}
                  aria-label="Decrease quantity"
                  className="w-10 h-full flex justify-center items-center text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  -
                </button>
                <div aria-live="polite" className="flex-1 text-center text-[15px] text-gray-700 bg-transparent h-full flex items-center justify-center overflow-hidden">
                  {quantity}
                </div>
                <button
                  type="button"
                  onClick={() => changeQuantity(1)}
                  aria-label="Increase quantity"
                  data-early="quantity"
                  className="w-10 h-full flex justify-center items-center text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  +
                </button>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-3 w-full max-w-[400px]">
              <button
                type="button"
                onClick={() => setIsOffersOpen((o) => !o)}
                aria-expanded={isOffersOpen}
                aria-controls={offersPanelId}
                className={`relative w-full min-h-[50px] border text-burgundy text-xs uppercase tracking-[0.15em] py-4 transition-all outline-none focus-visible:ring-2 focus-visible:ring-burgundy flex items-center justify-center gap-2 ${
                  bestAmount
                    ? 'border-dashed border-burgundy/50 bg-peach font-semibold hover:border-burgundy'
                    : 'border-gray-200 bg-transparent hover:border-burgundy/30 hover:bg-burgundy/5'
                }`}
              >
                {bestAmount && appliedOffers.length === 0 && <span aria-hidden="true" className="offer-shine" />}
                {bestAmount &&
                  (appliedOffers.length > 0 ? (
                    <Check size={14} aria-hidden="true" />
                  ) : (
                    <Tag size={14} aria-hidden="true" />
                  ))}
                <span>
                  {!bestAmount
                    ? 'Available offers'
                    : appliedOffers.length > 0
                      ? `${appliedOffers.length > 1 ? `${appliedOffers.length} offers` : 'Offer'} applied`
                      : `Grab ${bestAmount} off`}
                </span>
                <ChevronDown
                  size={14}
                  aria-hidden="true"
                  className={`transition-transform duration-300 ${isOffersOpen ? 'rotate-180' : ''}`}
                />
                {offers.length > 0 && (
                  <span className="sr-only">
                    , {offers.length} offer{offers.length > 1 ? 's' : ''} available
                  </span>
                )}
                {/* Count badge, top-right corner. Absolutely positioned: no layout shift. */}
                <AnimatePresence>
                  {offers.length > 0 && (
                    <motion.span
                      key="offer-badge"
                      aria-hidden="true"
                      initial={reduceMotion ? false : { scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 28 }}
                      className="absolute -top-2.5 -right-2.5 min-w-[22px] h-[22px] px-1.5 rounded-full bg-burgundy text-white text-[11px] font-medium tracking-normal leading-none flex items-center justify-center shadow-sm"
                    >
                      {offers.length}
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>

              {/* Smooth height animation instead of the panel popping in. */}
              <AnimatePresence initial={false}>
                {isOffersOpen && (
                  <motion.div
                    key="offers-panel"
                    id={offersPanelId}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={reduceMotion ? { duration: 0 } : { duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                    data-lenis-prevent="true"
                  >
                    <OffersPanel
                      offers={offers}
                      appliedOfferIds={appliedOffers.map((o) => o.id)}
                      onToggle={toggleOffer}
                      mrp={priceInfo.original}
                      savings={priceInfo.original - priceInfo.final}
                      market={market}
                      priceMarket={priceMarket}
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="relative">
                {/* Not data-early with a buy_url: a new tab needs a direct tap, or it is blocked. */}
                <button
                  type="button"
                  onClick={handleBuyNowClick}
                  data-early={product.buy_url ? undefined : 'buy'}
                  className="group/btn relative flex w-full bg-burgundy overflow-hidden text-white font-sans text-xs tracking-[0.15em] uppercase text-center min-h-[50px] items-center justify-center rounded-sm outline-none border-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
                >
                  <span className="absolute top-0 -left-[100%] w-[60%] h-full bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-[-25deg] transition-all duration-[800ms] ease-in-out group-hover/btn:left-[200%]" />
                  <span className="early-buy-idle relative z-10">BUY NOW</span>
                  <span className="early-buy-waiting relative z-10 motion-safe:animate-pulse">One moment…</span>
                </button>
                {/* Absolutely positioned: no layout shift. */}
                <p role="status" className="absolute inset-x-0 top-full mt-2 text-center text-[13px] leading-tight text-gray-700">
                  <span className="early-buy-waiting sr-only">Opening the order form</span>
                  <span className="early-buy-failed">This page didn&apos;t load properly. Please refresh.</span>
                  {askQuantity && 'Choose your quantity, then tap Buy now'}
                </p>
              </div>
            </div>

          </div>
        </div>

        {/* Mobile Accordion Region */}
        {accordionItems.length > 0 && (
          <div className="w-full mt-12 md:hidden">
            <ProductAccordion items={accordionItems} />
          </div>
        )}
      </div>

      <BuyNowModal
        isOpen={isBuyModalOpen}
        onClose={() => setIsBuyModalOpen(false)}
        product={product}
        selectedVariant={selectedVariant}
        quantity={quantity}
        promotions={promotions}
        appliedOfferKeys={appliedOffers.map(offerKey)}
        market={market ?? DEFAULT_MARKET}
      />
    </div>
  )
}
