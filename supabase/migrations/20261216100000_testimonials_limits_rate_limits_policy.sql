-- ============================================================================
-- Security audit 2026-12-16.
--
-- 1. testimonials: anon can INSERT straight through PostgREST with the public anon key,
--    skipping the server action's length limits (src/app/(public)/community/actions.ts).
--    Without limits a single request can store megabytes of text in the free-tier DB.
--    Enforce the same limits in the database. NOT VALID: applies to new rows only, so
--    existing rows are never rejected retroactively.
--
-- 2. rate_limits: the "rate_limits_anon_insert" policy (WITH CHECK (true)) let anyone
--    insert arbitrary rows, e.g. to fill the table or pre-fill another visitor's bucket.
--    Nothing needs it: rate_limit_check_and_record() is SECURITY DEFINER and inserts as
--    its owner, so dropping the policy does not affect the testimonial form.
-- ============================================================================

ALTER TABLE public.testimonials
  ADD CONSTRAINT testimonials_author_name_len CHECK (char_length(author_name) BETWEEN 1 AND 100) NOT VALID,
  ADD CONSTRAINT testimonials_author_email_len CHECK (author_email IS NULL OR char_length(author_email) <= 254) NOT VALID,
  ADD CONSTRAINT testimonials_title_len CHECK (char_length(title) BETWEEN 1 AND 150) NOT VALID,
  ADD CONSTRAINT testimonials_content_len CHECK (char_length(content) BETWEEN 1 AND 2000) NOT VALID;

DROP POLICY IF EXISTS "rate_limits_anon_insert" ON public.rate_limits;
