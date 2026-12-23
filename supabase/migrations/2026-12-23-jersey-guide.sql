-- The Jersey Guide, editable in Admin (DESIGN.md, Revision 27): the price list, the fabrics, the
-- collar types and the size charts. Run once in the Supabase SQL Editor. Safe to run again: it only
-- creates what is missing and only fills a table that is empty.
--
-- Until it has run, the website shows the built-in guide (src/lib/guide.ts) and Admin says so.

-- ---------- Price list ----------------------------------------------------------------------------
-- One row per quantity step: "from 1 piece RM29, from 5 pieces RM27 …". Each step runs up to the
-- next step's quantity minus one; the last has no upper end ("500+").
create table if not exists public.price_tiers (
  id          uuid primary key default gen_random_uuid(),
  min_qty     integer not null check (min_qty >= 1),
  price       numeric(8,2) not null check (price >= 0),
  created_at  timestamptz not null default now()
);

-- Extras added to the per-piece price: collar, long sleeve, Muslimah …
create table if not exists public.price_addons (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  name_ms     text,
  price       numeric(8,2) not null check (price >= 0),
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- The price list on/off, and the line under it ("Urgent orders welcome …")
alter table public.settings add column if not exists price_list_on boolean not null default true;
alter table public.settings add column if not exists price_note text;
alter table public.settings add column if not exists price_note_ms text;

-- ---------- Fabrics -------------------------------------------------------------------------------
-- price_mode: 'included' (no extra charge), 'upgrade' (+upgrade_price per piece), 'ask' (price on WhatsApp)
create table if not exists public.fabrics (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique,
  name           text not null,
  family         text not null check (family in ('mesh', 'smooth', 'textured')),
  description    text,
  description_ms text,
  image_path     text,  -- in the product-images bucket; empty = the site's own photo for this fabric, if it has one
  price_mode     text not null default 'ask' check (price_mode in ('included', 'upgrade', 'ask')),
  upgrade_price  numeric(8,2) check (upgrade_price is null or upgrade_price >= 0),
  sort_order     integer not null default 0,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now()
);

-- ---------- Collar types --------------------------------------------------------------------------
create table if not exists public.collars (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,  -- what customers type on WhatsApp, e.g. V03
  name        text not null,
  family      text not null check (family in ('round', 'v', 'retro', 'mandarin')),
  is_new      boolean not null default false,
  image_path  text,  -- empty = the site's own line drawing for this code, if it has one
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ---------- Size charts ---------------------------------------------------------------------------
-- One chart per cut and age. rows: [{"size":"M","chest":20,"length":27,"sleeve":8}, …], in inches,
-- measured with the jersey laid flat.
create table if not exists public.size_charts (
  cut         text not null check (cut in ('short-sleeve', 'long-sleeve', 'muslimah')),
  age         text not null check (age in ('adults', 'kids')),
  rows        jsonb not null,
  image_path  text,  -- the chart picture to download; empty = the original, offered only while the numbers are unchanged
  updated_at  timestamptz not null default now(),
  primary key (cut, age)
);

-- ---------- Who may read and write ----------------------------------------------------------------
grant select on public.price_tiers, public.price_addons, public.fabrics, public.collars, public.size_charts to anon, authenticated;
grant insert, update, delete on public.price_tiers, public.price_addons, public.fabrics, public.collars, public.size_charts to authenticated;
grant select, insert, update, delete on public.price_tiers, public.price_addons, public.fabrics, public.collars, public.size_charts to service_role;

alter table public.price_tiers  enable row level security;
alter table public.price_addons enable row level security;
alter table public.fabrics      enable row level security;
alter table public.collars      enable row level security;
alter table public.size_charts  enable row level security;

drop policy if exists "public read price tiers" on public.price_tiers;
create policy "public read price tiers" on public.price_tiers for select using (true);
drop policy if exists "admin write price tiers" on public.price_tiers;
create policy "admin write price tiers" on public.price_tiers for all
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "public read price addons" on public.price_addons;
create policy "public read price addons" on public.price_addons for select using (is_active or (select public.is_admin()));
drop policy if exists "admin write price addons" on public.price_addons;
create policy "admin write price addons" on public.price_addons for all
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "public read fabrics" on public.fabrics;
create policy "public read fabrics" on public.fabrics for select using (is_active or (select public.is_admin()));
drop policy if exists "admin write fabrics" on public.fabrics;
create policy "admin write fabrics" on public.fabrics for all
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "public read collars" on public.collars;
create policy "public read collars" on public.collars for select using (is_active or (select public.is_admin()));
drop policy if exists "admin write collars" on public.collars;
create policy "admin write collars" on public.collars for all
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "public read size charts" on public.size_charts;
create policy "public read size charts" on public.size_charts for select using (true);
drop policy if exists "admin write size charts" on public.size_charts;
create policy "admin write size charts" on public.size_charts for all
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------- Starting content (the owner's price poster and the guide as it was) -------------------
insert into public.price_tiers (min_qty, price)
select * from (values (1, 29), (5, 27), (30, 25), (100, 23), (300, 21), (500, 19)) as v(min_qty, price)
where not exists (select 1 from public.price_tiers);

insert into public.price_addons (name, name_ms, price, sort_order)
select * from (values
  ('Collar', 'Kolar', 5, 1),
  ('Long sleeve', 'Lengan panjang', 3, 2),
  ('Muslimah', 'Muslimah', 9, 3)
) as v(name, name_ms, price, sort_order)
where not exists (select 1 from public.price_addons);

update public.settings
set price_note = 'Urgent orders welcome: ready in as little as 1 day.',
    price_note_ms = 'Terima order urgent: siap sepantas 1 hari.'
where price_note is null and price_note_ms is null;

insert into public.fabrics (slug, name, family, description, description_ms, price_mode, upgrade_price, sort_order)
select * from (values
  ('eyelet', 'Eyelet', 'mesh',
    'Mesh with small holes all over, so air moves through it. Light and cool.',
    'Fabrik jaring dengan lubang kecil di seluruh permukaan, jadi udara mudah keluar masuk. Ringan dan sejuk.',
    'included', null::numeric, 1),
  ('mini-eyelet', 'Mini Eyelet', 'mesh',
    'Like eyelet, with smaller holes set closer together. Smoother to look at and touch.',
    'Seperti eyelet, tetapi lubangnya lebih kecil dan rapat. Lebih licin dilihat dan disentuh.',
    'included', null, 2),
  ('interlock', 'Interlock', 'smooth',
    'A smooth, dense knit with no holes. Soft, with a solid feel.',
    'Kain kait yang licin dan padat, tanpa lubang. Lembut dan terasa kukuh.',
    'included', null, 3),
  ('ultron', 'Ultron', 'smooth',
    'Smooth and silky, with a soft sheen. Light and flowing.',
    'Licin seperti sutera, dengan kilauan lembut. Ringan dan beralun.',
    'ask', null, 4),
  ('lycra', 'Lycra', 'smooth',
    'Stretchy and smooth, so it moves with you and keeps its shape.',
    'Kain regang yang licin, bergerak bersama badan dan kekal bentuknya.',
    'upgrade', 13, 5),
  ('diamond', 'Diamond', 'textured',
    'Small raised diamonds knitted into the fabric. Textured and solid.',
    'Corak berlian kecil yang timbul, dikait terus pada kain. Bertekstur dan kukuh.',
    'upgrade', 4, 6),
  ('rjpk', 'RJPK', 'textured',
    'A fine ribbed texture with a sturdy, structured feel.',
    'Tekstur rib yang halus, dengan rasa yang tebal dan kemas.',
    'upgrade', 4, 7),
  ('jacquard', 'Jacquard', 'textured',
    'A pattern knitted into the fabric itself, in the same colour as the fabric.',
    'Corak yang dikait terus pada kain, sewarna dengan kain itu sendiri.',
    'ask', null, 8)
) as v(slug, name, family, description, description_ms, price_mode, upgrade_price, sort_order)
where not exists (select 1 from public.fabrics);

insert into public.collars (code, name, family, is_new, sort_order)
select * from (values
  ('R01', 'Round Neck Zip', 'round', true, 1),
  ('R02', 'Round Neck 2 Button', 'round', true, 2),
  ('R03', 'Round Neck Stub', 'round', false, 3),
  ('R04', 'Round Neck Cross', 'round', true, 4),
  ('V01', 'V-Neck Diamond', 'v', false, 5),
  ('V02', 'V-Neck Diamond Outer', 'v', false, 6),
  ('V03', 'V-Neck End', 'v', false, 7),
  ('V04', 'V-Neck Outer', 'v', false, 8),
  ('V05', 'V-Neck Outer End', 'v', false, 9),
  ('V06', 'V-Neck Stub', 'v', false, 10),
  ('C01', 'Collar Retro', 'retro', false, 11),
  ('C02', 'Collar Retro V-Line', 'retro', false, 12),
  ('C03', 'Collar Retro End', 'retro', false, 13),
  ('C04', 'Collar Retro Cross', 'retro', false, 14),
  ('C05', 'Collar Retro No Insert', 'retro', false, 15),
  ('M01', 'Mandarin Collar Button', 'mandarin', false, 16),
  ('M02', 'Mandarin Collar Hidden Button', 'mandarin', false, 17),
  ('M03', 'Mandarin Collar Zip', 'mandarin', false, 18),
  ('M04', 'Collar Zip', 'mandarin', true, 19)
) as v(code, name, family, is_new, sort_order)
where not exists (select 1 from public.collars);

-- The size charts as they were (inches): [size, chest, length, sleeve] per row
insert into public.size_charts (cut, age, rows)
select cut, age, (
  select jsonb_agg(jsonb_build_object('size', r->>0, 'chest', (r->>1)::numeric, 'length', (r->>2)::numeric, 'sleeve', (r->>3)::numeric) order by ord)
  from jsonb_array_elements(data) with ordinality as e(r, ord)
)
from (values
  ('short-sleeve', 'adults', '[["XS",18,25,7],["S",19,26,7.5],["M",20,27,8],["L",21,28,8.5],["XL",22,29,9],["2XL",23,30,9.5],["3XL",24,31,10],["4XL",25,32,10.5],["5XL",26,33,11],["6XL",27,34,11.5],["7XL",28,35,12],["8XL",29,36,12.5],["9XL",30,37,13],["10XL",31,38,13.5],["11XL",32,39,14],["12XL",33,40,14.5]]'::jsonb),
  ('short-sleeve', 'kids', '[["20",10,15,4],["22",11,16,4],["24",12,17,5],["26",13,18,5],["28",14,19,6],["30",15,20,6],["32",16,21,7],["34",17,22,7]]'::jsonb),
  ('long-sleeve', 'adults', '[["XS",18,25,21],["S",19,26,21.5],["M",20,27,22],["L",21,28,22.5],["XL",22,29,23],["2XL",23,30,23.5],["3XL",24,31,24],["4XL",25,32,24.5],["5XL",26,33,25],["6XL",27,34,25.5],["7XL",28,35,26],["8XL",29,36,26.5],["9XL",30,37,27],["10XL",31,38,27.5],["11XL",32,39,28],["12XL",33,40,28.5]]'::jsonb),
  ('long-sleeve', 'kids', '[["20",10,15,13],["22",11,16,13.5],["24",12,17,14],["26",13,18,14.5],["28",14,19,15],["30",15,20,15.5],["32",16,21,16],["34",17,22,16.5]]'::jsonb),
  ('muslimah', 'adults', '[["XS",18,33,21],["S",19,34,21.5],["M",20,35,22],["L",21,36,22.5],["XL",22,37,23],["2XL",23,38,23.5],["3XL",24,39,24],["4XL",25,40,24.5],["5XL",26,41,25],["6XL",27,42,25.5],["7XL",28,43,26],["8XL",29,44,26.5],["9XL",30,45,27],["10XL",31,46,27.5],["11XL",32,47,28],["12XL",33,48,28.5]]'::jsonb),
  ('muslimah', 'kids', '[["20",10,19,13],["22",11,20,13.5],["24",12,21,14],["26",13,22,14.5],["28",14,23,15],["30",15,24,15.5],["32",16,25,16],["34",17,26,16.5]]'::jsonb)
) as v(cut, age, data)
where not exists (select 1 from public.size_charts sc where sc.cut = v.cut and sc.age = v.age);
