
-- admin_users
create table admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table admin_users enable row level security;

-- products
create table products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  tagline text,
  description text,
  base_price numeric(10,2) not null,
  category text not null check (category in ('Lips', 'Eyes', 'Face')),
  collection text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
alter table products enable row level security;
create policy "Public read" on products for select using (true);
create policy "Admin all" on products for all
  using (auth.uid() in (select user_id from admin_users))
  with check (auth.uid() in (select user_id from admin_users));

-- product_variants
create table product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  shade_name text not null,
  shade_color text,
  description text,
  image_url text,
  price_override numeric(10,2),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
alter table product_variants enable row level security;
create policy "Public read" on product_variants for select using (true);
create policy "Admin all" on product_variants for all
  using (auth.uid() in (select user_id from admin_users))
  with check (auth.uid() in (select user_id from admin_users));

-- testimonials
create table testimonials (
  id uuid primary key default gen_random_uuid(),
  author_name text not null,
  author_email text,
  title text not null,
  content text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);
alter table testimonials enable row level security;
create policy "Public read approved" on testimonials for select using (status = 'approved');
create policy "Public insert" on testimonials for insert with check (true);
create policy "Admin all" on testimonials for all
  using (auth.uid() in (select user_id from admin_users))
  with check (auth.uid() in (select user_id from admin_users));
;
