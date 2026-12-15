-- Persistent rate-limit ledger for unauthenticated public write paths.
-- Replaces the in-process Map in src/app/(public)/community/actions.ts which
-- reset on every Vercel cold start and could not span instances.
--
-- Design:
--   * Each row records one event for one bucket (e.g. "testimonial:1.2.3.4").
--   * `submitTestimonial` counts events in a window before insert; if at limit,
--     it returns the user-facing error and skips the testimonial insert.
--   * Anonymous role can only INSERT; SELECT/UPDATE/DELETE are admin-only.
--     The count itself runs from the action via the anon client BUT relies on
--     a SECURITY DEFINER RPC because anon cannot SELECT — see the helper fn.

CREATE TABLE IF NOT EXISTS public.rate_limits (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket      text        NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS rate_limits_bucket_created_idx
  ON public.rate_limits (bucket, created_at DESC);

ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- Anon may insert their own event row only.
CREATE POLICY "rate_limits_anon_insert"
  ON public.rate_limits
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Admin may read for monitoring / cleanup.
CREATE POLICY "rate_limits_admin_select"
  ON public.rate_limits
  FOR SELECT
  USING (auth.uid() IN (SELECT user_id FROM public.admin_users));

CREATE POLICY "rate_limits_admin_delete"
  ON public.rate_limits
  FOR DELETE
  USING (auth.uid() IN (SELECT user_id FROM public.admin_users));

-- SECURITY DEFINER helper: anon can call this to count its own bucket
-- without being able to SELECT arbitrary rows. The function is locked to
-- the rate_limits table only and only returns an integer.
CREATE OR REPLACE FUNCTION public.rate_limit_check_and_record(
  p_bucket  text,
  p_max     int,
  p_window  interval
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count int;
BEGIN
  IF p_bucket IS NULL OR length(p_bucket) = 0 OR length(p_bucket) > 200 THEN
    RAISE EXCEPTION 'invalid bucket';
  END IF;
  IF p_max <= 0 OR p_max > 1000 THEN
    RAISE EXCEPTION 'invalid max';
  END IF;

  SELECT count(*) INTO v_count
  FROM public.rate_limits
  WHERE bucket = p_bucket
    AND created_at > now() - p_window;

  IF v_count >= p_max THEN
    RETURN false;
  END IF;

  INSERT INTO public.rate_limits (bucket) VALUES (p_bucket);
  RETURN true;
END;
$$;

-- Allow public callers to invoke the helper.
GRANT EXECUTE ON FUNCTION public.rate_limit_check_and_record(text, int, interval) TO anon, authenticated;;
