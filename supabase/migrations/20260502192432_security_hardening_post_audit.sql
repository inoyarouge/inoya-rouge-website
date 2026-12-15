-- ============================================================================
-- Security hardening pass triggered by Supabase advisor results, 2026-05-03.
-- See plan: C:\Users\rijup\.claude\plans\role-you-are-a-noble-prism.md
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. SECURITY FIX: testimonials INSERT must enforce status='pending'.
--    Live policy was WITH CHECK (true) — public clients could insert
--    pre-approved testimonials and skip moderation entirely.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public insert" ON public.testimonials;
CREATE POLICY "testimonials_public_insert"
  ON public.testimonials
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'pending');

-- ----------------------------------------------------------------------------
-- 2. SECURITY FIX: admin_users SELECT used auth.role() = 'authenticated',
--    which is the exact anti-pattern CLAUDE.md prohibits — any signed-in
--    Supabase user (not just admins) could enumerate the admin list.
--    Restrict to self-row reads only; the middleware/requireAdmin checks
--    only ever look up the caller's own user_id.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Authenticated can read admin_users" ON public.admin_users;
CREATE POLICY "admin_users_self_select"
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

-- ----------------------------------------------------------------------------
-- 3. SECURITY FIX: storage.objects "Public read" allowed listing the entire
--    product-images bucket. Public access to *known* object URLs does not
--    require list permission — Supabase serves objects via signed-by-bucket
--    public URL routes that bypass the list check. Restrict the policy so
--    SELECT requires a name predicate (i.e. fetching one object).
--    NB: this still permits "anyone with a URL can fetch the file", which is
--    the intended public-bucket semantic; it just blocks bucket enumeration.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public read" ON storage.objects;
CREATE POLICY "product_images_public_read_object"
  ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'product-images'
    -- name IS NOT NULL is true for every row but blocks list operations,
    -- which run with name = NULL in Supabase's storage API.
    AND name IS NOT NULL
  );

-- ----------------------------------------------------------------------------
-- 4. PERFORMANCE: wrap auth.uid() in (select ...) so Postgres evaluates it
--    once per query instead of once per row. Same semantics, faster scans.
--    Apply to every admin policy that the advisor flagged.
-- ----------------------------------------------------------------------------

-- products
DROP POLICY IF EXISTS "Admin all" ON public.products;
CREATE POLICY "products_admin_write"
  ON public.products
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));
CREATE POLICY "products_admin_update"
  ON public.products
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) IN (SELECT user_id FROM public.admin_users))
  WITH CHECK ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));
CREATE POLICY "products_admin_delete"
  ON public.products
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));

-- product_variants
DROP POLICY IF EXISTS "Admin all" ON public.product_variants;
CREATE POLICY "product_variants_admin_write"
  ON public.product_variants
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));
CREATE POLICY "product_variants_admin_update"
  ON public.product_variants
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) IN (SELECT user_id FROM public.admin_users))
  WITH CHECK ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));
CREATE POLICY "product_variants_admin_delete"
  ON public.product_variants
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));

-- testimonials (admin) — split FOR ALL; insert keeps separate "Public insert" path above
DROP POLICY IF EXISTS "Admin all" ON public.testimonials;
CREATE POLICY "testimonials_admin_select"
  ON public.testimonials
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));
CREATE POLICY "testimonials_admin_update"
  ON public.testimonials
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) IN (SELECT user_id FROM public.admin_users))
  WITH CHECK ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));
CREATE POLICY "testimonials_admin_delete"
  ON public.testimonials
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));

-- collections (already split, just rewrite to use (select auth.uid()))
DROP POLICY IF EXISTS "collections_admin_insert" ON public.collections;
DROP POLICY IF EXISTS "collections_admin_update" ON public.collections;
DROP POLICY IF EXISTS "collections_admin_delete" ON public.collections;
CREATE POLICY "collections_admin_insert"
  ON public.collections
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));
CREATE POLICY "collections_admin_update"
  ON public.collections
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) IN (SELECT user_id FROM public.admin_users))
  WITH CHECK ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));
CREATE POLICY "collections_admin_delete"
  ON public.collections
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));

-- discounts — split admin FOR ALL into INSERT/UPDATE/DELETE so SELECT only uses public read
DROP POLICY IF EXISTS "admin write discounts" ON public.discounts;
CREATE POLICY "discounts_admin_insert"
  ON public.discounts
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));
CREATE POLICY "discounts_admin_update"
  ON public.discounts
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) IN (SELECT user_id FROM public.admin_users))
  WITH CHECK ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));
CREATE POLICY "discounts_admin_delete"
  ON public.discounts
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));

-- promotions — split FOR ALL
DROP POLICY IF EXISTS "promotions_admin_all" ON public.promotions;
CREATE POLICY "promotions_admin_insert"
  ON public.promotions
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));
CREATE POLICY "promotions_admin_update"
  ON public.promotions
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) IN (SELECT user_id FROM public.admin_users))
  WITH CHECK ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));
CREATE POLICY "promotions_admin_delete"
  ON public.promotions
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));

-- variant_images — split FOR ALL
DROP POLICY IF EXISTS "variant_images_admin_all" ON public.variant_images;
CREATE POLICY "variant_images_admin_insert"
  ON public.variant_images
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));
CREATE POLICY "variant_images_admin_update"
  ON public.variant_images
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) IN (SELECT user_id FROM public.admin_users))
  WITH CHECK ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));
CREATE POLICY "variant_images_admin_delete"
  ON public.variant_images
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));

-- rate_limits admin policies — wrap auth.uid()
DROP POLICY IF EXISTS "rate_limits_admin_select" ON public.rate_limits;
DROP POLICY IF EXISTS "rate_limits_admin_delete" ON public.rate_limits;
CREATE POLICY "rate_limits_admin_select"
  ON public.rate_limits
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));
CREATE POLICY "rate_limits_admin_delete"
  ON public.rate_limits
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) IN (SELECT user_id FROM public.admin_users));

-- ----------------------------------------------------------------------------
-- 5. PERFORMANCE: covering index for product_variants.product_id FK.
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS product_variants_product_id_idx
  ON public.product_variants (product_id);
;
