-- Add variant_id column (nullable FK, cascades on variant delete)
ALTER TABLE public.discounts
  ADD COLUMN variant_id uuid NULL REFERENCES public.product_variants(id) ON DELETE CASCADE;

-- Make product_id nullable so variant-scoped rows can set it to NULL
ALTER TABLE public.discounts
  ALTER COLUMN product_id DROP NOT NULL;

-- Drop the old UNIQUE(product_id); partial indexes below replace it
ALTER TABLE public.discounts
  DROP CONSTRAINT one_discount_per_product;

-- Exactly one of product_id / variant_id must be set
ALTER TABLE public.discounts
  ADD CONSTRAINT discounts_scope_check
  CHECK ((product_id IS NOT NULL) <> (variant_id IS NOT NULL));

-- Partial unique indexes — one discount per product, one per variant
CREATE UNIQUE INDEX discounts_product_id_unique
  ON public.discounts (product_id) WHERE variant_id IS NULL;

CREATE UNIQUE INDEX discounts_variant_id_unique
  ON public.discounts (variant_id) WHERE variant_id IS NOT NULL;;
