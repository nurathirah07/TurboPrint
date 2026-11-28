-- Fixes "permission denied for table ..." on newer Supabase projects.
-- Run once: Supabase > SQL Editor > New query > paste > Run. Safe to run again.
-- Row Level Security still controls which rows each visitor can read or change.

grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products, public.settings to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.settings to authenticated;
grant select on public.admins to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- Home page highlights column (in case the earlier migration wasn't run)
alter table public.settings add column if not exists highlights text;
