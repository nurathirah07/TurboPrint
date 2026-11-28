-- Customer feedback photos, team / on-site photos, and FAQs for the home and About pages.
-- Run once: Supabase > SQL Editor > New query > paste > Run. Safe to run again.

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
