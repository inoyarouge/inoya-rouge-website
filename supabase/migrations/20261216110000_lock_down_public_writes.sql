-- ============================================================================
-- Security audit 2026-12-16, part 2. Ship together with the app change that moves the
-- testimonial insert + rate-limit call to the server-only service client
-- (src/lib/supabase/service.ts, src/app/(public)/community/actions.ts). Deploy that code
-- and set SUPABASE_SERVICE_ROLE_KEY in Vercel BEFORE pushing this migration, or the
-- live testimonial form stops accepting submissions.
--
-- Checked against the live DB (read-only) before writing:
--   * anon could SELECT testimonials.author_email (row policy limits rows, not columns)
--   * anon could INSERT testimonials directly, skipping the action's rate limit
--   * anon could EXECUTE rate_limit_check_and_record with any bucket, e.g. exhaust
--     another visitor's "testimonial:<ip>" bucket
--   * anon held INSERT/UPDATE/DELETE on every public table (Supabase default; RLS was the
--     only layer)
--   * storage SELECT policy "name IS NOT NULL" does not stop listing the bucket
--   * product-images bucket had no size or MIME limit
-- ============================================================================

-- 1. testimonials: anon reads only the columns the site renders, never the email.
REVOKE ALL ON public.testimonials FROM anon;
GRANT SELECT (id, author_name, title, content, status, created_at, sort_order)
  ON public.testimonials TO anon;

-- 2. testimonials: no direct inserts. The Server Action inserts with the service role
--    after validation and the rate limit.
DROP POLICY IF EXISTS "testimonials_public_insert" ON public.testimonials;

-- 3. Rate-limit RPC: callable only by the service role (the Server Action).
REVOKE EXECUTE ON FUNCTION public.rate_limit_check_and_record(text, integer, interval)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rate_limit_check_and_record(text, integer, interval)
  TO service_role;

-- 4. Second layer behind RLS: anon never writes anything, and never reads the internal
--    tables. RLS stays on everywhere; these revokes only remove privileges anon
--    never needed.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN
  ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE SELECT ON public.admin_users, public.rate_limits FROM anon;

-- Tables created later by migrations (owner: postgres) don't hand anon write access again.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLES FROM anon;

-- 5. Storage: public URLs (/object/public/...) do not go through RLS, so the public
--    SELECT policy was only needed for listing, which it allowed. The admin still
--    needs SELECT for remove().
DROP POLICY IF EXISTS "product_images_public_read_object" ON storage.objects;
CREATE POLICY "product_images_admin_select"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'product-images'
    AND (select auth.uid()) IN (SELECT user_id FROM public.admin_users)
  );

-- 6. Storage: enforce the same limits as the admin upload action (5 MB, JPEG/PNG/WebP).
UPDATE storage.buckets
SET file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']
WHERE id = 'product-images';
