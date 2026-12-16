-- Global Storefront: per-market prices for markets outside India.
-- India keeps products.base_price / product_variants.price_override + discounts.
-- Each row holds a typed MRP and an optional typed offer price (no derived maths).
-- A row scoped to a variant replaces the product's row for that market entirely.

CREATE TABLE public.market_prices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE CASCADE,
  market text NOT NULL,
  mrp numeric(10,2) NOT NULL,
  offer_price numeric(10,2),
  offer_starts_at timestamptz,
  offer_ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT market_prices_scope_check CHECK ((product_id IS NOT NULL) <> (variant_id IS NOT NULL)),
  CONSTRAINT market_prices_market_check CHECK (market IN ('us', 'eu', 'za', 'ae')),
  CONSTRAINT market_prices_mrp_check CHECK (mrp > 0),
  CONSTRAINT market_prices_offer_check CHECK (offer_price IS NULL OR (offer_price > 0 AND offer_price < mrp)),
  CONSTRAINT market_prices_offer_dates_check CHECK (
    offer_starts_at IS NULL OR offer_ends_at IS NULL OR offer_starts_at < offer_ends_at
  ),
  -- Plain UNIQUE constraints (not partial indexes) so PostgREST upsert onConflict works.
  -- NULLs are distinct, so variant rows never collide on (product_id, market).
  CONSTRAINT market_prices_product_market_unique UNIQUE (product_id, market),
  CONSTRAINT market_prices_variant_market_unique UNIQUE (variant_id, market)
);

CREATE INDEX market_prices_variant_id_idx ON public.market_prices (variant_id);

CREATE OR REPLACE FUNCTION public.market_prices_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER market_prices_updated_at
  BEFORE UPDATE ON public.market_prices
  FOR EACH ROW EXECUTE FUNCTION public.market_prices_set_updated_at();

ALTER TABLE public.market_prices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "market_prices_public_read"
  ON public.market_prices
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "market_prices_admin_insert"
  ON public.market_prices
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));

CREATE POLICY "market_prices_admin_update"
  ON public.market_prices
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) IN (SELECT user_id FROM public.admin_users))
  WITH CHECK ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));

CREATE POLICY "market_prices_admin_delete"
  ON public.market_prices
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));

-- Read access for the storefront; writes are gated by RLS above.
GRANT SELECT ON public.market_prices TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.market_prices TO authenticated;
GRANT ALL ON public.market_prices TO service_role;
