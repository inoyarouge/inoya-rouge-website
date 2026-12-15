create table public.collections (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('Lips', 'Eyes', 'Face')),
  name text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (category, name)
);

create index collections_category_sort_idx on public.collections (category, sort_order);

alter table public.collections enable row level security;

create policy "collections_public_read" on public.collections
  for select using (true);

create policy "collections_admin_insert" on public.collections
  for insert with check (auth.uid() in (select user_id from admin_users));

create policy "collections_admin_update" on public.collections
  for update using (auth.uid() in (select user_id from admin_users));

create policy "collections_admin_delete" on public.collections
  for delete using (auth.uid() in (select user_id from admin_users));

insert into public.collections (category, name, sort_order) values
  ('Lips', 'Kysmé', 0),
  ('Lips', 'Liquid Allure', 1),
  ('Lips', 'Tint Amour', 2),
  ('Eyes', 'Kajal', 0),
  ('Eyes', 'Mascara', 1),
  ('Eyes', 'Eyeliner', 2),
  ('Face', 'Foundation', 0),
  ('Face', 'Compact', 1),
  ('Face', 'Primer', 2),
  ('Face', 'Blush', 3),
  ('Face', 'Highlighter', 4);;
