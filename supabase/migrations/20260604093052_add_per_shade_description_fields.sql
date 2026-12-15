alter table product_variants
  add column if not exists description       text,
  add column if not exists about_product     text,
  add column if not exists what_makes_unique text,
  add column if not exists how_to_use        text,
  add column if not exists ingredients       text,
  add column if not exists additional_info   text;;
