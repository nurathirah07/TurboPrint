-- =====================================================================
-- TurboPrint database setup
-- Run this whole file once in Supabase: Dashboard > SQL Editor > New query
-- =====================================================================

-- ---------- Tables ----------------------------------------------------

create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  sort_order  int  not null default 0,
  created_at  timestamptz not null default now()
);

-- Added 2026-11-24 (same as migrations/2026-11-24-subcategories.sql): a category can sit under
-- another one, one level deep (Jerseys > Sport Series). Deleting the parent keeps the child.
alter table public.categories
  add column if not exists parent_id uuid references public.categories(id) on delete set null;
create index if not exists categories_parent_idx on public.categories (parent_id);

create table if not exists public.products (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  slug         text not null unique,
  category_id  uuid references public.categories(id) on delete set null,
  description  text,
  price        numeric(10,2),          -- leave empty to show "Ask for price"
  badge        text,                   -- e.g. "NEW", "BEST SELLER"
  sizes        text,                   -- e.g. "XS, S, M, L, XL, 2XL"
  images       text[] not null default '{}',  -- storage paths, first = cover
  is_featured  boolean not null default false,
  is_active    boolean not null default true,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists products_category_idx on public.products(category_id);
-- The website reads switched-on products in display order (added 2026-11-24)
create index if not exists products_active_order_idx on public.products (is_active, sort_order, created_at desc);

-- One row only (id = 1) holding the brand details shown on the website
create table if not exists public.settings (
  id                int primary key default 1 check (id = 1),
  brand_name        text not null default 'TurboPrint',
  tagline           text,
  hero_title        text,
  hero_subtitle     text,
  about             text,
  highlights        text,   -- short facts under the home page hero, one per line
  whatsapp_number   text,
  whatsapp_message  text,
  facebook_url      text,
  updated_at        timestamptz not null default now()
);

-- Added later: lets an existing database pick up the column when this file is run again
alter table public.settings add column if not exists highlights text;

-- Who may use the admin page
create table if not exists public.admins (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now()
);

-- ---------- Helper: is the signed-in user an admin? --------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------- Table permissions -----------------------------------------
-- Newer Supabase projects don't give the website's roles access to new tables
-- automatically. These grants open the door; the Row Level Security policies
-- below still decide which rows each visitor may read or change.

grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products, public.settings to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.settings to authenticated;
grant select on public.admins to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
-- The server-side secret key (bulk imports). Added 2026-11-24, same as migrations/2026-11-24-service-role-grants.sql
grant select, insert, update, delete on public.products, public.categories to service_role;

-- ---------- Row Level Security ----------------------------------------

alter table public.categories enable row level security;
alter table public.products   enable row level security;
alter table public.settings   enable row level security;
alter table public.admins     enable row level security;

-- Everyone can read categories and settings
drop policy if exists "public read categories" on public.categories;
create policy "public read categories" on public.categories
  for select using (true);

drop policy if exists "public read settings" on public.settings;
create policy "public read settings" on public.settings
  for select using (true);

-- Everyone can read active products; admins can read all
drop policy if exists "public read active products" on public.products;
create policy "public read active products" on public.products
  for select using (is_active or public.is_admin());

-- Only admins can change anything
drop policy if exists "admin write categories" on public.categories;
create policy "admin write categories" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin write products" on public.products;
create policy "admin write products" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin write settings" on public.settings;
create policy "admin write settings" on public.settings
  for all using (public.is_admin()) with check (public.is_admin());

-- A signed-in user can check whether they themselves are an admin
drop policy if exists "read own admin row" on public.admins;
create policy "read own admin row" on public.admins
  for select using (user_id = auth.uid());

-- ---------- Photo storage ---------------------------------------------

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "admin upload product images" on storage.objects;
create policy "admin upload product images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "admin update product images" on storage.objects;
create policy "admin update product images" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "admin delete product images" on storage.objects;
create policy "admin delete product images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and public.is_admin());

-- ---------- Starting data ---------------------------------------------

insert into public.settings (id, brand_name, tagline, hero_title, hero_subtitle, whatsapp_message)
values (
  1,
  'TurboPrint',
  'Custom jerseys, built for speed.',
  'Gear up. Stand out.',
  'Custom sublimation jerseys and team merch, designed and printed by TurboPrint.',
  'Hi TurboPrint! Saya nak bertanya berkenaan produk anda (from website).'
)
on conflict (id) do nothing;

insert into public.categories (name, slug, sort_order) values
  ('Jerseys', 'jerseys', 1),
  ('Other Products', 'other-products', 2)
on conflict (slug) do nothing;

-- =====================================================================
-- AFTER running this file:
-- 1. Authentication > Users > Add user  (the owner's email + password)
-- 2. Run this, with the owner's email, to make them an admin:
--
--    insert into public.admins (user_id)
--    select id from auth.users where email = 'owner@example.com';
-- =====================================================================

-- =====================================================================
-- Added 2026-11-22: customer feedback / team photos and FAQs.
-- Same SQL as supabase/migrations/2026-11-22-feedback-team-faqs.sql
-- =====================================================================

-- ---------- Photos: customer feedback + team / on-site experience ----------
create table if not exists public.media (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('feedback', 'team')),
  image_path  text not null,                -- path in the product-images storage bucket
  title       text,                         -- e.g. customer or team name (optional)
  caption     text,                         -- short line under the photo (optional)
  sort_order  int  not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
-- The site always reads one kind at a time, in display order
create index if not exists media_kind_order_idx on public.media (kind, sort_order);

-- ---------- FAQs ----------
create table if not exists public.faqs (
  id          uuid primary key default gen_random_uuid(),
  question    text not null,
  answer      text not null,
  sort_order  int  not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ---------- Permissions (Row Level Security decides which rows) ----------
grant select on public.media, public.faqs to anon, authenticated;
grant insert, update, delete on public.media, public.faqs to authenticated;

alter table public.media enable row level security;
alter table public.faqs  enable row level security;

-- Everyone sees what's switched on; admins also see hidden items
drop policy if exists "public read media" on public.media;
create policy "public read media" on public.media
  for select using (is_active or (select public.is_admin()));

drop policy if exists "admin write media" on public.media;
create policy "admin write media" on public.media
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "public read faqs" on public.faqs;
create policy "public read faqs" on public.faqs
  for select using (is_active or (select public.is_admin()));

drop policy if exists "admin write faqs" on public.faqs;
create policy "admin write faqs" on public.faqs
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------- Two starter FAQs (only if there are none yet). Edit them in Admin > FAQs. ----------
insert into public.faqs (question, answer, sort_order)
select v.question, v.answer, v.sort_order
from (values
  ('How do I order?',
   'Tap any WhatsApp button on this site. A short form opens in WhatsApp: fill in your details, send it, and we''ll reply to go through your order.',
   1),
  ('How much does it cost?',
   'It depends on the design and quantity, so every order is quoted personally. Send us your details on WhatsApp and we''ll give you a price.',
   2)
) as v(question, answer, sort_order)
where not exists (select 1 from public.faqs);

-- =====================================================================
-- Added 2026-11-25: the website in English and Bahasa Melayu.
-- Same columns as supabase/migrations/2026-11-25-bahasa-melayu.sql (which also holds the
-- starting translations). Empty = the Malay website shows the English text.
-- =====================================================================
alter table public.settings
  add column if not exists tagline_ms text,
  add column if not exists hero_title_ms text,
  add column if not exists hero_subtitle_ms text,
  add column if not exists about_ms text,
  add column if not exists highlights_ms text;
alter table public.categories add column if not exists name_ms text;
alter table public.faqs
  add column if not exists question_ms text,
  add column if not exists answer_ms text;
alter table public.media add column if not exists caption_ms text;
alter table public.products
  add column if not exists description_ms text,
  add column if not exists badge_ms text;
