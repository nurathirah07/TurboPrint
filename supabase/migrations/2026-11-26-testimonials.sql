-- Customer feedback in their own words, for the home page (DESIGN.md, Revision 18).
-- Added by the owner in Admin > Feedback. Only real feedback, shown with the customer's permission.
-- Run once: Supabase > SQL Editor > New query > paste > Run. Safe to run again.

create table if not exists public.testimonials (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,                -- as the customer agreed to be named (e.g. first name)
  detail      text,                         -- team, school or company, and what they ordered (optional)
  detail_ms   text,                         -- the same in Bahasa Melayu (empty = the English shows)
  quote       text,                         -- their words in English
  quote_ms    text,                         -- their words in Bahasa Melayu
  photo_path  text,                         -- no longer used: feedback has no photos since Revision 19 (left empty)
  sort_order  int  not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  -- Their words in at least one language
  constraint testimonials_has_words check (coalesce(nullif(trim(quote), ''), nullif(trim(quote_ms), '')) is not null)
);

-- The site reads them in display order
create index if not exists testimonials_order_idx on public.testimonials (sort_order, created_at);

-- ---------- Permissions (Row Level Security decides which rows) ----------
grant select on public.testimonials to anon, authenticated;
grant insert, update, delete on public.testimonials to authenticated;
grant select, insert, update, delete on public.testimonials to service_role;

alter table public.testimonials enable row level security;

-- Everyone sees what's switched on; admins also see hidden ones
drop policy if exists "public read testimonials" on public.testimonials;
create policy "public read testimonials" on public.testimonials
  for select using (is_active or (select public.is_admin()));

drop policy if exists "admin write testimonials" on public.testimonials;
create policy "admin write testimonials" on public.testimonials
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- No starter rows: feedback must come from real customers.
