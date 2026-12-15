-- The "Public read approved" SELECT policy ran for the authenticated role too,
-- duplicating work because testimonials_admin_select already covers all rows
-- for admins. Restrict the public policy to anon (the only role that needs it).
DROP POLICY IF EXISTS "Public read approved" ON public.testimonials;
CREATE POLICY "testimonials_public_read_approved"
  ON public.testimonials
  FOR SELECT
  TO anon
  USING (status = 'approved');;
