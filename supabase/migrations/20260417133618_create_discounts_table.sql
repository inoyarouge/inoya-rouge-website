CREATE TABLE discounts (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id      uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  type            text NOT NULL CHECK (type IN ('percent', 'flat')),
  value           numeric NOT NULL CHECK (value > 0),
  starts_at       timestamptz,
  ends_at         timestamptz,
  is_active       boolean NOT NULL DEFAULT true,
  created_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT      one_discount_per_product UNIQUE (product_id)
);

CREATE INDEX discounts_product_id_idx ON discounts(product_id);

ALTER TABLE discounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public read discounts"
  ON discounts FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "admin write discounts"
  ON discounts FOR ALL TO authenticated
  USING (auth.uid() IN (SELECT user_id FROM admin_users))
  WITH CHECK (auth.uid() IN (SELECT user_id FROM admin_users));;
