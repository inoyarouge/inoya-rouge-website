-- Overseas markets now work exactly like India: an MRP plus a % or flat discount with
-- optional dates (instead of a typed offer price). A shade row mirrors India's shade:
-- an optional MRP override and/or its own discount; the product row holds the MRP.

-- 1. New discount columns; keep the dates under discount_* names.
ALTER TABLE public.market_prices
  ADD COLUMN discount_type text,
  ADD COLUMN discount_value numeric(10,2);

ALTER TABLE public.market_prices RENAME COLUMN offer_starts_at TO discount_starts_at;
ALTER TABLE public.market_prices RENAME COLUMN offer_ends_at TO discount_ends_at;

-- 2. Keep existing data: a typed offer price becomes the equivalent flat discount, so
--    the shopper's final price is unchanged (e.g. 25.99 - 22.09 = 3.90 off).
UPDATE public.market_prices
SET discount_type = 'flat', discount_value = mrp - offer_price
WHERE offer_price IS NOT NULL;

-- Dates without an offer meant nothing before; clear them so they don't start applying.
UPDATE public.market_prices
SET discount_starts_at = NULL, discount_ends_at = NULL
WHERE discount_type IS NULL;

-- 3. Drop the offer price and its constraints.
ALTER TABLE public.market_prices DROP CONSTRAINT market_prices_offer_check;
ALTER TABLE public.market_prices DROP CONSTRAINT market_prices_offer_dates_check;
ALTER TABLE public.market_prices DROP COLUMN offer_price;

-- 4. MRP is required on the product's row and optional on a shade's row (an override).
ALTER TABLE public.market_prices DROP CONSTRAINT market_prices_mrp_check;
ALTER TABLE public.market_prices ALTER COLUMN mrp DROP NOT NULL;

ALTER TABLE public.market_prices
  ADD CONSTRAINT market_prices_mrp_check CHECK (mrp IS NULL OR mrp > 0),
  ADD CONSTRAINT market_prices_product_mrp_check CHECK (product_id IS NULL OR mrp IS NOT NULL),
  -- A shade row must override something.
  ADD CONSTRAINT market_prices_not_empty_check CHECK (mrp IS NOT NULL OR discount_type IS NOT NULL),
  ADD CONSTRAINT market_prices_discount_pair_check CHECK ((discount_type IS NULL) = (discount_value IS NULL)),
  ADD CONSTRAINT market_prices_discount_type_check CHECK (discount_type IS NULL OR discount_type IN ('percent', 'flat')),
  ADD CONSTRAINT market_prices_discount_value_check CHECK (
    discount_value IS NULL
    OR (discount_value > 0 AND (discount_type <> 'percent' OR discount_value <= 100))
  ),
  -- A flat discount must leave a price above zero (shade rows without their own MRP are
  -- checked in the app against the product's MRP).
  ADD CONSTRAINT market_prices_flat_below_mrp_check CHECK (
    discount_type IS DISTINCT FROM 'flat' OR mrp IS NULL OR discount_value < mrp
  ),
  ADD CONSTRAINT market_prices_discount_dates_check CHECK (
    discount_starts_at IS NULL OR discount_ends_at IS NULL OR discount_starts_at < discount_ends_at
  ),
  -- Dates only mean something with a discount.
  ADD CONSTRAINT market_prices_dates_need_discount_check CHECK (
    discount_type IS NOT NULL OR (discount_starts_at IS NULL AND discount_ends_at IS NULL)
  );
