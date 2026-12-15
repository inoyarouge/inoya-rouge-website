-- Drop the partial indexes — PostgREST can't use them for ON CONFLICT
DROP INDEX IF EXISTS public.discounts_product_id_unique;
DROP INDEX IF EXISTS public.discounts_variant_id_unique;

-- Replace with real unique constraints (PostgREST can resolve these)
ALTER TABLE public.discounts
  ADD CONSTRAINT discounts_product_id_unique UNIQUE (product_id);

ALTER TABLE public.discounts
  ADD CONSTRAINT discounts_variant_id_unique UNIQUE (variant_id);;
