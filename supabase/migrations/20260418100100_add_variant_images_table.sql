CREATE TABLE variant_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX variant_images_variant_idx ON variant_images(variant_id, sort_order);

ALTER TABLE variant_images ENABLE ROW LEVEL SECURITY;

CREATE POLICY "variant_images_public_read" ON variant_images FOR SELECT USING (true);
CREATE POLICY "variant_images_admin_all" ON variant_images FOR ALL
  USING (auth.uid() IN (SELECT user_id FROM admin_users));

INSERT INTO variant_images (variant_id, url, storage_path, sort_order)
SELECT id, image_url, split_part(image_url, '/product-images/', 2), 0
FROM product_variants
WHERE image_url IS NOT NULL;;
