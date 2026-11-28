-- Home page highlights: the short facts shown under the hero (one per line, up to 4).
-- Run once in Supabase: SQL Editor > New query > paste > Run. Safe to run again.
alter table public.settings add column if not exists highlights text;
