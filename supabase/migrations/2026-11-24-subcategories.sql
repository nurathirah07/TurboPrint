-- Sub-categories (DESIGN.md, Revision 11).
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste > Run. Safe to run again.

-- 1. A category can sit under another one (one level deep, e.g. Jerseys > Sport Series).
--    Deleting a parent keeps its sub-categories; they become top-level categories.
alter table public.categories
  add column if not exists parent_id uuid references public.categories(id) on delete set null;
create index if not exists categories_parent_idx on public.categories (parent_id);

-- 2. Faster product lists now that the catalogue has hundreds of designs:
--    the website reads switched-on products in display order.
create index if not exists products_active_order_idx on public.products (is_active, sort_order, created_at desc);

-- 3. The three series under Jerseys, named after the catalogue folders
insert into public.categories (name, slug, sort_order, parent_id)
select v.name, v.slug, v.sort_order, j.id
from (values
  ('Sport Series', 'sport-series', 1),
  ('Batch Series', 'batch-series', 2),
  ('Batik Series', 'batik-series', 3)
) as v(name, slug, sort_order)
cross join (select id from public.categories where slug = 'jerseys') as j
on conflict (slug) do nothing;

-- 4. Move the imported designs into their series (matched by their web address, e.g. sport-a001)
update public.products as p
set category_id = c.id
from public.categories as c
where p.category_id = (select id from public.categories where slug = 'jerseys')
  and c.slug = case
    when p.slug ~ '^sport-a[0-9]+$' then 'sport-series'
    when p.slug ~ '^batch-a[0-9]+$' then 'batch-series'
    when p.slug ~ '^batik-a[0-9]+$' then 'batik-series'
  end;
