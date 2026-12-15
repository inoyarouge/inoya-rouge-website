CREATE TABLE promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'flat')),
  discount_value NUMERIC NOT NULL CHECK (discount_value > 0),
  scope TEXT NOT NULL DEFAULT 'all' CHECK (scope IN ('all', 'category')),
  scope_value TEXT,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE promotions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "promotions_public_read" ON promotions
  FOR SELECT USING (is_active = true);

CREATE POLICY "promotions_admin_all" ON promotions
  FOR ALL USING (auth.uid() IN (SELECT user_id FROM admin_users));

CREATE INDEX promotions_active_idx ON promotions(is_active, starts_at, ends_at);;
