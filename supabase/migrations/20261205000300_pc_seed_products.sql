-- Seed: the 20 demo products from src/data/products.ts. Safe to re-run (upserts by slug).
insert into public.pc_categories (slug, name, sort_order) values
  ('tees', 'T-Shirts', 0),
  ('hoodies', 'Hoodies & Sweats', 1),
  ('jackets', 'Jackets', 2),
  ('jerseys', 'Jerseys', 3),
  ('pants', 'Pants', 4),
  ('caps', 'Caps', 5),
  ('gloves', 'Gloves', 6),
  ('bags', 'Bags', 7)
on conflict (slug) do update set name = excluded.name, sort_order = excluded.sort_order;

with up as (
  insert into public.pc_products (legacy_id, slug, name, subtitle, category_id, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, sort_order, created_at)
  values ('p01', 'prime-core-tee-black', 'Prime Core Tee', 'Regular fit', (select id from public.pc_categories where slug = 'tees'), 'apparel', 4450, null, '[{"name":"Black","hex":"#0a0a0a"},{"name":"White","hex":"#f5f5f5"}]'::jsonb, 'The everyday rider tee. Heavyweight 220 GSM cotton with a small Prime chest hit and a clean, structured drape that holds its shape after a long day in the saddle.', array['220 GSM combed cotton jersey','Ribbed crew neck','Screen-printed chest logo','Made in Sri Lanka']::text[], array['Regular fit, true to size','Model is 183 cm and wears M','Machine wash cold, inside out','Do not tumble dry','Cool iron, avoid print','Do not dry clean']::text[], false, true, 0, '2026-09-02'::timestamptz)
  on conflict (slug) do update set legacy_id = excluded.legacy_id
  returning id
), imgs as (
  insert into public.pc_product_images (product_id, url, alt, sort_order)
  select up.id, v.url, 'Prime Core Tee', v.ord from up, (values ('/products/prime-core-tee-black/1.webp', 0), ('/products/prime-core-tee-black/2.webp', 1)) as v(url, ord)
  where not exists (select 1 from public.pc_product_images x where x.product_id = up.id)
  returning 1
)
insert into public.pc_product_variants (product_id, size, stock, sort_order)
select up.id, v.size, v.stock, v.ord from up, (values ('XS', 10, 0), ('S', 10, 1), ('M', 10, 2), ('L', 10, 3), ('XL', 10, 4), ('XXL', 10, 5)) as v(size, stock, ord)
on conflict (product_id, size) do nothing;

with up as (
  insert into public.pc_products (legacy_id, slug, name, subtitle, category_id, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, sort_order, created_at)
  values ('p02', 'prime-core-tee-white', 'Prime Core Tee', 'Regular fit, White', (select id from public.pc_categories where slug = 'tees'), 'apparel', 4450, null, '[{"name":"White","hex":"#f5f5f5"},{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'Our signature heavyweight tee in optic white. Crisp, minimal and made to layer under a riding jacket.', array['220 GSM combed cotton jersey','Ribbed crew neck','Screen-printed chest logo','Made in Sri Lanka']::text[], array['Regular fit, true to size','Model is 180 cm and wears M','Machine wash cold, inside out','Do not tumble dry','Cool iron, avoid print','Do not dry clean']::text[], false, false, 1, '2026-09-02'::timestamptz)
  on conflict (slug) do update set legacy_id = excluded.legacy_id
  returning id
), imgs as (
  insert into public.pc_product_images (product_id, url, alt, sort_order)
  select up.id, v.url, 'Prime Core Tee', v.ord from up, (values ('/products/prime-core-tee-white/1.webp', 0), ('/products/prime-core-tee-white/2.webp', 1)) as v(url, ord)
  where not exists (select 1 from public.pc_product_images x where x.product_id = up.id)
  returning 1
)
insert into public.pc_product_variants (product_id, size, stock, sort_order)
select up.id, v.size, v.stock, v.ord from up, (values ('XS', 10, 0), ('S', 10, 1), ('M', 10, 2), ('L', 10, 3), ('XL', 10, 4), ('XXL', 10, 5)) as v(size, stock, ord)
on conflict (product_id, size) do nothing;

with up as (
  insert into public.pc_products (legacy_id, slug, name, subtitle, category_id, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, sort_order, created_at)
  values ('p03', 'throttle-graphic-tee', 'Throttle Graphic Tee', 'Oversized fit', (select id from public.pc_categories where slug = 'tees'), 'apparel', 4950, null, '[{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'Dropped shoulders, boxy body and a bold front graphic. Built for the meet-up, the coffee run and everything after.', array['240 GSM cotton','Oversized boxy cut with dropped shoulders','Front graphic print','Made in Sri Lanka']::text[], array['Oversized fit, size down for a regular look','Machine wash cold, inside out','Do not tumble dry','Cool iron, avoid print','Do not dry clean']::text[], true, true, 2, '2026-11-10'::timestamptz)
  on conflict (slug) do update set legacy_id = excluded.legacy_id
  returning id
), imgs as (
  insert into public.pc_product_images (product_id, url, alt, sort_order)
  select up.id, v.url, 'Throttle Graphic Tee', v.ord from up, (values ('/products/throttle-graphic-tee/1.webp', 0), ('/products/throttle-graphic-tee/2.webp', 1)) as v(url, ord)
  where not exists (select 1 from public.pc_product_images x where x.product_id = up.id)
  returning 1
)
insert into public.pc_product_variants (product_id, size, stock, sort_order)
select up.id, v.size, v.stock, v.ord from up, (values ('XS', 10, 0), ('S', 10, 1), ('M', 10, 2), ('L', 10, 3), ('XL', 10, 4), ('XXL', 10, 5)) as v(size, stock, ord)
on conflict (product_id, size) do nothing;

with up as (
  insert into public.pc_products (legacy_id, slug, name, subtitle, category_id, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, sort_order, created_at)
  values ('p04', 'apex-back-print-tee', 'Apex Back Print Tee', 'Relaxed fit', (select id from public.pc_categories where slug = 'tees'), 'apparel', 4950, null, '[{"name":"White","hex":"#f5f5f5"},{"name":"Sand","hex":"#cbb89a"}]'::jsonb, 'A line-art back print inspired by the corners of the circuit. Relaxed through the body with a soft hand feel.', array['220 GSM cotton','Relaxed fit','Large back print, small front logo','Made in Sri Lanka']::text[], array['Relaxed fit, true to size','Machine wash cold, inside out','Do not tumble dry','Cool iron, avoid print','Do not dry clean']::text[], true, false, 3, '2026-11-04'::timestamptz)
  on conflict (slug) do update set legacy_id = excluded.legacy_id
  returning id
), imgs as (
  insert into public.pc_product_images (product_id, url, alt, sort_order)
  select up.id, v.url, 'Apex Back Print Tee', v.ord from up, (values ('/products/apex-back-print-tee/1.webp', 0), ('/products/apex-back-print-tee/2.webp', 1)) as v(url, ord)
  where not exists (select 1 from public.pc_product_images x where x.product_id = up.id)
  returning 1
)
insert into public.pc_product_variants (product_id, size, stock, sort_order)
select up.id, v.size, v.stock, v.ord from up, (values ('XS', 10, 0), ('S', 10, 1), ('M', 10, 2), ('L', 10, 3), ('XL', 10, 4), ('XXL', 10, 5)) as v(size, stock, ord)
on conflict (product_id, size) do nothing;

with up as (
  insert into public.pc_products (legacy_id, slug, name, subtitle, category_id, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, sort_order, created_at)
  values ('p05', 'pit-lane-tee', 'Pit Lane Tee', 'Relaxed fit', (select id from public.pc_categories where slug = 'tees'), 'apparel', 4250, null, '[{"name":"White","hex":"#f5f5f5"},{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'A relaxed everyday tee with a small front graphic. Easy to wear under an open jacket or with cargos off the bike.', array['200 GSM cotton','Relaxed fit','Small front graphic print']::text[], array['Relaxed fit, true to size','Model is 180 cm and wears M','Machine wash cold, inside out','Do not tumble dry','Cool iron, avoid print','Do not dry clean']::text[], true, false, 4, '2026-11-12'::timestamptz)
  on conflict (slug) do update set legacy_id = excluded.legacy_id
  returning id
), imgs as (
  insert into public.pc_product_images (product_id, url, alt, sort_order)
  select up.id, v.url, 'Pit Lane Tee', v.ord from up, (values ('/products/pit-lane-tee/1.webp', 0), ('/products/pit-lane-tee/2.webp', 1)) as v(url, ord)
  where not exists (select 1 from public.pc_product_images x where x.product_id = up.id)
  returning 1
)
insert into public.pc_product_variants (product_id, size, stock, sort_order)
select up.id, v.size, v.stock, v.ord from up, (values ('XS', 10, 0), ('S', 10, 1), ('M', 10, 2), ('L', 10, 3), ('XL', 10, 4), ('XXL', 10, 5)) as v(size, stock, ord)
on conflict (product_id, size) do nothing;

with up as (
  insert into public.pc_products (legacy_id, slug, name, subtitle, category_id, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, sort_order, created_at)
  values ('p06', 'redline-heavyweight-hoodie', 'Redline Heavyweight Hoodie', 'Oversized fit', (select id from public.pc_categories where slug = 'hoodies'), 'apparel', 8950, 9950, '[{"name":"Charcoal","hex":"#4a4a4a"},{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'Brushed-back 400 GSM fleece, a double-layer hood and a kangaroo pocket big enough for your gloves. The hoodie for early rides and late nights.', array['400 GSM brushed fleece','Double-layer hood, no drawcords','Kangaroo pocket','Ribbed cuffs and hem']::text[], array['Oversized fit, size down for a regular look','Machine wash 30°C with similar colours','Reshape while damp and dry flat','Do not bleach']::text[], false, true, 5, '2026-10-01'::timestamptz)
  on conflict (slug) do update set legacy_id = excluded.legacy_id
  returning id
), imgs as (
  insert into public.pc_product_images (product_id, url, alt, sort_order)
  select up.id, v.url, 'Redline Heavyweight Hoodie', v.ord from up, (values ('/products/redline-heavyweight-hoodie/1.webp', 0), ('/products/redline-heavyweight-hoodie/2.webp', 1)) as v(url, ord)
  where not exists (select 1 from public.pc_product_images x where x.product_id = up.id)
  returning 1
)
insert into public.pc_product_variants (product_id, size, stock, sort_order)
select up.id, v.size, v.stock, v.ord from up, (values ('XS', 10, 0), ('S', 10, 1), ('M', 10, 2), ('L', 10, 3), ('XL', 10, 4), ('XXL', 10, 5)) as v(size, stock, ord)
on conflict (product_id, size) do nothing;

with up as (
  insert into public.pc_products (legacy_id, slug, name, subtitle, category_id, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, sort_order, created_at)
  values ('p07', 'night-ride-crew', 'Night Ride Crew', 'Regular fit sweatshirt', (select id from public.pc_categories where slug = 'hoodies'), 'apparel', 7450, null, '[{"name":"Black","hex":"#0a0a0a"},{"name":"Prime Red","hex":"#e10600"}]'::jsonb, 'A clean crewneck sweatshirt with a woven Prime tab. Warm without the bulk under a jacket.', array['330 GSM loopback cotton','Woven chest tab','Ribbed collar, cuffs and hem']::text[], array['Regular fit, true to size','Machine wash 30°C with similar colours','Reshape while damp and dry flat','Do not bleach']::text[], true, false, 6, '2026-11-15'::timestamptz)
  on conflict (slug) do update set legacy_id = excluded.legacy_id
  returning id
), imgs as (
  insert into public.pc_product_images (product_id, url, alt, sort_order)
  select up.id, v.url, 'Night Ride Crew', v.ord from up, (values ('/products/night-ride-crew/1.webp', 0), ('/products/night-ride-crew/2.webp', 1)) as v(url, ord)
  where not exists (select 1 from public.pc_product_images x where x.product_id = up.id)
  returning 1
)
insert into public.pc_product_variants (product_id, size, stock, sort_order)
select up.id, v.size, v.stock, v.ord from up, (values ('XS', 10, 0), ('S', 10, 1), ('M', 10, 2), ('L', 10, 3), ('XL', 10, 4), ('XXL', 10, 5)) as v(size, stock, ord)
on conflict (product_id, size) do nothing;

with up as (
  insert into public.pc_products (legacy_id, slug, name, subtitle, category_id, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, sort_order, created_at)
  values ('p08', 'grid-crew', 'Grid Crew', 'Boxy sweatshirt', (select id from public.pc_categories where slug = 'hoodies'), 'apparel', 6950, null, '[{"name":"White","hex":"#f5f5f5"},{"name":"Sand","hex":"#cbb89a"}]'::jsonb, 'A soft, boxy crew with a dropped shoulder. The off-bike layer you will live in.', array['300 GSM brushed cotton blend','Boxy cut with dropped shoulders','Tonal embroidered logo']::text[], array['Boxy fit, true to size','Machine wash 30°C with similar colours','Reshape while damp and dry flat','Do not bleach']::text[], false, false, 7, '2026-10-20'::timestamptz)
  on conflict (slug) do update set legacy_id = excluded.legacy_id
  returning id
), imgs as (
  insert into public.pc_product_images (product_id, url, alt, sort_order)
  select up.id, v.url, 'Grid Crew', v.ord from up, (values ('/products/grid-crew/1.webp', 0), ('/products/grid-crew/2.webp', 1)) as v(url, ord)
  where not exists (select 1 from public.pc_product_images x where x.product_id = up.id)
  returning 1
)
insert into public.pc_product_variants (product_id, size, stock, sort_order)
select up.id, v.size, v.stock, v.ord from up, (values ('XS', 10, 0), ('S', 10, 1), ('M', 10, 2), ('L', 10, 3), ('XL', 10, 4), ('XXL', 10, 5)) as v(size, stock, ord)
on conflict (product_id, size) do nothing;

with up as (
  insert into public.pc_products (legacy_id, slug, name, subtitle, category_id, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, sort_order, created_at)
  values ('p09', 'prime-leather-riding-jacket', 'Prime Leather Riding Jacket', 'CE Level 1 armour', (select id from public.pc_categories where slug = 'jackets'), 'riding-gear', 48500, null, '[{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'Full-grain cowhide with removable CE Level 1 shoulder and elbow armour, a pocket for a back protector and a quilted lining. Classic looks, real protection.', array['1.1 mm full-grain cowhide','Removable CE Level 1 shoulder and elbow armour','Back protector pocket','YKK zips, two hand pockets, one inside pocket']::text[], array['Riding fit, size up if wearing a hoodie underneath','Wipe clean with a damp cloth','Condition leather every 3 months','Store on a wide hanger away from direct sun']::text[], false, true, 8, '2026-08-15'::timestamptz)
  on conflict (slug) do update set legacy_id = excluded.legacy_id
  returning id
), imgs as (
  insert into public.pc_product_images (product_id, url, alt, sort_order)
  select up.id, v.url, 'Prime Leather Riding Jacket', v.ord from up, (values ('/products/prime-leather-riding-jacket/1.webp', 0), ('/products/prime-leather-riding-jacket/2.webp', 1)) as v(url, ord)
  where not exists (select 1 from public.pc_product_images x where x.product_id = up.id)
  returning 1
)
insert into public.pc_product_variants (product_id, size, stock, sort_order)
select up.id, v.size, v.stock, v.ord from up, (values ('S', 10, 0), ('M', 10, 1), ('L', 10, 2), ('XL', 10, 3), ('XXL', 10, 4)) as v(size, stock, ord)
on conflict (product_id, size) do nothing;

with up as (
  insert into public.pc_products (legacy_id, slug, name, subtitle, category_id, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, sort_order, created_at)
  values ('p10', 'cafe-racer-leather-jacket', 'Café Racer Leather Jacket', 'Armour-ready', (select id from public.pc_categories where slug = 'jackets'), 'riding-gear', 32500, null, '[{"name":"Black","hex":"#0a0a0a"},{"name":"Tan","hex":"#8a5a3b"}]'::jsonb, 'A slim café racer cut in soft lambskin with a snap-tab collar and pockets for removable armour. Made for weekend rides through the hill country.', array['Soft lambskin leather','Snap-tab band collar','Armour pockets at shoulders and elbows (armour sold separately)']::text[], array['Slim fit, size up if layering','Wipe clean with a damp cloth','Condition leather every 3 months','Store on a wide hanger away from direct sun']::text[], true, false, 9, '2026-11-08'::timestamptz)
  on conflict (slug) do update set legacy_id = excluded.legacy_id
  returning id
), imgs as (
  insert into public.pc_product_images (product_id, url, alt, sort_order)
  select up.id, v.url, 'Café Racer Leather Jacket', v.ord from up, (values ('/products/cafe-racer-leather-jacket/1.webp', 0), ('/products/cafe-racer-leather-jacket/2.webp', 1)) as v(url, ord)
  where not exists (select 1 from public.pc_product_images x where x.product_id = up.id)
  returning 1
)
insert into public.pc_product_variants (product_id, size, stock, sort_order)
select up.id, v.size, v.stock, v.ord from up, (values ('S', 10, 0), ('M', 10, 1), ('L', 10, 2), ('XL', 10, 3), ('XXL', 10, 4)) as v(size, stock, ord)
on conflict (product_id, size) do nothing;

with up as (
  insert into public.pc_products (legacy_id, slug, name, subtitle, category_id, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, sort_order, created_at)
  values ('p11', 'highway-denim-jacket', 'Highway Denim Jacket', 'Aramid lined', (select id from public.pc_categories where slug = 'jackets'), 'riding-gear', 24500, null, '[{"name":"Indigo","hex":"#2f3f63"}]'::jsonb, 'A trucker jacket that looks like denim and rides like gear. Aramid-lined in the impact zones with a corduroy collar.', array['13 oz rigid denim','Aramid fibre lining at shoulders, elbows and back','Corduroy collar']::text[], array['Regular fit, true to size','Wash cold, inside out, rarely','Line dry']::text[], false, false, 10, '2026-09-18'::timestamptz)
  on conflict (slug) do update set legacy_id = excluded.legacy_id
  returning id
), imgs as (
  insert into public.pc_product_images (product_id, url, alt, sort_order)
  select up.id, v.url, 'Highway Denim Jacket', v.ord from up, (values ('/products/highway-denim-jacket/1.webp', 0), ('/products/highway-denim-jacket/2.webp', 1)) as v(url, ord)
  where not exists (select 1 from public.pc_product_images x where x.product_id = up.id)
  returning 1
)
insert into public.pc_product_variants (product_id, size, stock, sort_order)
select up.id, v.size, v.stock, v.ord from up, (values ('XS', 10, 0), ('S', 10, 1), ('M', 10, 2), ('L', 10, 3), ('XL', 10, 4), ('XXL', 10, 5)) as v(size, stock, ord)
on conflict (product_id, size) do nothing;

with up as (
  insert into public.pc_products (legacy_id, slug, name, subtitle, category_id, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, sort_order, created_at)
  values ('p12', 'track-bomber-jacket', 'Track Bomber', 'Lightweight bomber', (select id from public.pc_categories where slug = 'jackets'), 'apparel', 14950, null, '[{"name":"Rust","hex":"#a4532f"},{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'A lightweight satin bomber for warm-weather evenings, with a two-way zip and a Prime red inner lining.', array['Satin-finish nylon shell','Prime red inner lining','Two-way YKK zip','Sleeve utility pocket']::text[], array['Regular fit, true to size','Hand wash cold','Hang dry']::text[], true, false, 11, '2026-11-18'::timestamptz)
  on conflict (slug) do update set legacy_id = excluded.legacy_id
  returning id
), imgs as (
  insert into public.pc_product_images (product_id, url, alt, sort_order)
  select up.id, v.url, 'Track Bomber', v.ord from up, (values ('/products/track-bomber-jacket/1.webp', 0), ('/products/track-bomber-jacket/2.webp', 1)) as v(url, ord)
  where not exists (select 1 from public.pc_product_images x where x.product_id = up.id)
  returning 1
)
insert into public.pc_product_variants (product_id, size, stock, sort_order)
select up.id, v.size, v.stock, v.ord from up, (values ('XS', 10, 0), ('S', 10, 1), ('M', 10, 2), ('L', 10, 3), ('XL', 10, 4), ('XXL', 10, 5)) as v(size, stock, ord)
on conflict (product_id, size) do nothing;

with up as (
  insert into public.pc_products (legacy_id, slug, name, subtitle, category_id, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, sort_order, created_at)
  values ('p13', 'prime-race-jersey', 'Prime Race Jersey', 'Moisture-wicking', (select id from public.pc_categories where slug = 'jerseys'), 'riding-gear', 6950, null, '[{"name":"Prime Red","hex":"#e10600"},{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'A breathable track and trail jersey with sublimated Prime race graphics. Light, fast-drying and cut long in the back.', array['Moisture-wicking polyester mesh','Sublimated graphics that will not crack or fade','Drop-tail hem']::text[], array['Athletic fit, size up for a looser feel','Machine wash cold','Do not tumble dry']::text[], false, true, 12, '2026-10-05'::timestamptz)
  on conflict (slug) do update set legacy_id = excluded.legacy_id
  returning id
), imgs as (
  insert into public.pc_product_images (product_id, url, alt, sort_order)
  select up.id, v.url, 'Prime Race Jersey', v.ord from up, (values ('/products/prime-race-jersey/1.webp', 0), ('/products/prime-race-jersey/2.webp', 1)) as v(url, ord)
  where not exists (select 1 from public.pc_product_images x where x.product_id = up.id)
  returning 1
)
insert into public.pc_product_variants (product_id, size, stock, sort_order)
select up.id, v.size, v.stock, v.ord from up, (values ('XS', 10, 0), ('S', 10, 1), ('M', 10, 2), ('L', 10, 3), ('XL', 10, 4), ('XXL', 10, 5)) as v(size, stock, ord)
on conflict (product_id, size) do nothing;

with up as (
  insert into public.pc_products (legacy_id, slug, name, subtitle, category_id, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, sort_order, created_at)
  values ('p14', 'armoured-riding-gloves', 'Armoured Riding Gloves', 'Knuckle protection', (select id from public.pc_categories where slug = 'gloves'), 'accessories', 7950, null, '[{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'Goatskin palm, hard knuckle protection and touchscreen fingertips. Short-cuff and easy to pull on for city riding.', array['Goatskin leather palm','TPU knuckle protector','Touchscreen thumb and index finger','Hook-and-loop wrist closure']::text[], array['Measure around your palm to choose a size','Wipe clean, air dry away from heat']::text[], false, true, 13, '2026-07-22'::timestamptz)
  on conflict (slug) do update set legacy_id = excluded.legacy_id
  returning id
), imgs as (
  insert into public.pc_product_images (product_id, url, alt, sort_order)
  select up.id, v.url, 'Armoured Riding Gloves', v.ord from up, (values ('/products/armoured-riding-gloves/1.webp', 0), ('/products/armoured-riding-gloves/2.webp', 1)) as v(url, ord)
  where not exists (select 1 from public.pc_product_images x where x.product_id = up.id)
  returning 1
)
insert into public.pc_product_variants (product_id, size, stock, sort_order)
select up.id, v.size, v.stock, v.ord from up, (values ('S', 10, 0), ('M', 10, 1), ('L', 10, 2), ('XL', 10, 3)) as v(size, stock, ord)
on conflict (product_id, size) do nothing;

with up as (
  insert into public.pc_products (legacy_id, slug, name, subtitle, category_id, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, sort_order, created_at)
  values ('p15', 'prime-logo-cap', 'Prime Logo Cap', '6-panel washed cotton', (select id from public.pc_categories where slug = 'caps'), 'accessories', 3450, null, '[{"name":"Charcoal","hex":"#4a4a4a"},{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'A washed cotton dad cap with an embroidered Prime P on the front and an adjustable strap.', array['100% washed cotton twill','Embroidered front logo','Adjustable metal buckle strap']::text[], array['One size, adjustable','Spot clean only']::text[], true, false, 14, '2026-11-01'::timestamptz)
  on conflict (slug) do update set legacy_id = excluded.legacy_id
  returning id
), imgs as (
  insert into public.pc_product_images (product_id, url, alt, sort_order)
  select up.id, v.url, 'Prime Logo Cap', v.ord from up, (values ('/products/prime-logo-cap/1.webp', 0), ('/products/prime-logo-cap/2.webp', 1)) as v(url, ord)
  where not exists (select 1 from public.pc_product_images x where x.product_id = up.id)
  returning 1
)
insert into public.pc_product_variants (product_id, size, stock, sort_order)
select up.id, v.size, v.stock, v.ord from up, (values ('One Size', 10, 0)) as v(size, stock, ord)
on conflict (product_id, size) do nothing;

with up as (
  insert into public.pc_products (legacy_id, slug, name, subtitle, category_id, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, sort_order, created_at)
  values ('p16', 'paddock-trucker-cap', 'Paddock Trucker Cap', 'Mesh back', (select id from public.pc_categories where slug = 'caps'), 'accessories', 3250, null, '[{"name":"White","hex":"#f5f5f5"},{"name":"Sand","hex":"#cbb89a"}]'::jsonb, 'Structured foam front, breathable mesh back and a snapback closure. Paddock-ready.', array['Foam front panel','Mesh back panels','Snapback closure']::text[], array['One size, adjustable','Spot clean only']::text[], false, false, 15, '2026-08-30'::timestamptz)
  on conflict (slug) do update set legacy_id = excluded.legacy_id
  returning id
), imgs as (
  insert into public.pc_product_images (product_id, url, alt, sort_order)
  select up.id, v.url, 'Paddock Trucker Cap', v.ord from up, (values ('/products/paddock-trucker-cap/1.webp', 0), ('/products/paddock-trucker-cap/2.webp', 1)) as v(url, ord)
  where not exists (select 1 from public.pc_product_images x where x.product_id = up.id)
  returning 1
)
insert into public.pc_product_variants (product_id, size, stock, sort_order)
select up.id, v.size, v.stock, v.ord from up, (values ('One Size', 10, 0)) as v(size, stock, ord)
on conflict (product_id, size) do nothing;

with up as (
  insert into public.pc_products (legacy_id, slug, name, subtitle, category_id, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, sort_order, created_at)
  values ('p17', 'rider-daypack', 'Rider Daypack', '20 L, water-resistant', (select id from public.pc_categories where slug = 'bags'), 'accessories', 12950, null, '[{"name":"Navy","hex":"#1c2433"},{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'A slim 20 L pack that sits close to your back on the bike. Padded laptop sleeve, chest strap and a helmet hook.', array['Water-resistant 600D shell','Padded 15" laptop sleeve','Chest strap and helmet hook','20 L capacity']::text[], array['Wipe clean','Do not machine wash']::text[], false, false, 16, '2026-09-10'::timestamptz)
  on conflict (slug) do update set legacy_id = excluded.legacy_id
  returning id
), imgs as (
  insert into public.pc_product_images (product_id, url, alt, sort_order)
  select up.id, v.url, 'Rider Daypack', v.ord from up, (values ('/products/rider-daypack/1.webp', 0), ('/products/rider-daypack/2.webp', 1)) as v(url, ord)
  where not exists (select 1 from public.pc_product_images x where x.product_id = up.id)
  returning 1
)
insert into public.pc_product_variants (product_id, size, stock, sort_order)
select up.id, v.size, v.stock, v.ord from up, (values ('One Size', 10, 0)) as v(size, stock, ord)
on conflict (product_id, size) do nothing;

with up as (
  insert into public.pc_products (legacy_id, slug, name, subtitle, category_id, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, sort_order, created_at)
  values ('p18', 'kevlar-riding-jeans', 'Kevlar Riding Jeans', 'Slim straight fit', (select id from public.pc_categories where slug = 'pants'), 'riding-gear', 19950, null, '[{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'Stretch denim with an aramid lining in the seat and knees, plus pockets for removable hip and knee armour.', array['12 oz stretch denim','Aramid lining at seat and knees','Knee and hip armour pockets (armour included)']::text[], array['Slim straight fit, true to waist size','Wash cold, inside out','Line dry']::text[], true, false, 17, '2026-11-20'::timestamptz)
  on conflict (slug) do update set legacy_id = excluded.legacy_id
  returning id
), imgs as (
  insert into public.pc_product_images (product_id, url, alt, sort_order)
  select up.id, v.url, 'Kevlar Riding Jeans', v.ord from up, (values ('/products/kevlar-riding-jeans/1.webp', 0), ('/products/kevlar-riding-jeans/2.webp', 1)) as v(url, ord)
  where not exists (select 1 from public.pc_product_images x where x.product_id = up.id)
  returning 1
)
insert into public.pc_product_variants (product_id, size, stock, sort_order)
select up.id, v.size, v.stock, v.ord from up, (values ('S', 10, 0), ('M', 10, 1), ('L', 10, 2), ('XL', 10, 3), ('XXL', 10, 4)) as v(size, stock, ord)
on conflict (product_id, size) do nothing;

with up as (
  insert into public.pc_products (legacy_id, slug, name, subtitle, category_id, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, sort_order, created_at)
  values ('p19', 'utility-cargo-pant', 'Utility Cargo Pant', 'Relaxed tapered', (select id from public.pc_categories where slug = 'pants'), 'apparel', 8450, null, '[{"name":"Sand","hex":"#cbb89a"},{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'A relaxed tapered cargo in cotton ripstop with snap cargo pockets and an adjustable cuff.', array['Cotton ripstop','Snap cargo pockets','Adjustable cuffs']::text[], array['Relaxed fit, true to waist size','Machine wash cold']::text[], false, false, 18, '2026-10-12'::timestamptz)
  on conflict (slug) do update set legacy_id = excluded.legacy_id
  returning id
), imgs as (
  insert into public.pc_product_images (product_id, url, alt, sort_order)
  select up.id, v.url, 'Utility Cargo Pant', v.ord from up, (values ('/products/utility-cargo-pant/1.webp', 0), ('/products/utility-cargo-pant/2.webp', 1)) as v(url, ord)
  where not exists (select 1 from public.pc_product_images x where x.product_id = up.id)
  returning 1
)
insert into public.pc_product_variants (product_id, size, stock, sort_order)
select up.id, v.size, v.stock, v.ord from up, (values ('S', 10, 0), ('M', 10, 1), ('L', 10, 2), ('XL', 10, 3), ('XXL', 10, 4)) as v(size, stock, ord)
on conflict (product_id, size) do nothing;

with up as (
  insert into public.pc_products (legacy_id, slug, name, subtitle, category_id, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, sort_order, created_at)
  values ('p20', 'ghost-rider-hoodie', 'Ghost Rider Hoodie', 'Back print, oversized fit', (select id from public.pc_categories where slug = 'hoodies'), 'apparel', 9450, 10950, '[{"name":"Sunburst","hex":"#e8b52a"},{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'A heavyweight hoodie with a large skull back print and a small Prime chest hit. Loud on the back, clean on the front.', array['400 GSM brushed fleece','Large screen-printed back graphic','Kangaroo pocket','Ribbed cuffs and hem']::text[], array['Oversized fit, size down for a regular look','Machine wash 30°C with similar colours','Reshape while damp and dry flat','Do not bleach']::text[], false, true, 19, '2026-10-25'::timestamptz)
  on conflict (slug) do update set legacy_id = excluded.legacy_id
  returning id
), imgs as (
  insert into public.pc_product_images (product_id, url, alt, sort_order)
  select up.id, v.url, 'Ghost Rider Hoodie', v.ord from up, (values ('/products/ghost-rider-hoodie/1.webp', 0), ('/products/ghost-rider-hoodie/2.webp', 1)) as v(url, ord)
  where not exists (select 1 from public.pc_product_images x where x.product_id = up.id)
  returning 1
)
insert into public.pc_product_variants (product_id, size, stock, sort_order)
select up.id, v.size, v.stock, v.ord from up, (values ('XS', 10, 0), ('S', 10, 1), ('M', 10, 2), ('L', 10, 3), ('XL', 10, 4), ('XXL', 10, 5)) as v(size, stock, ord)
on conflict (product_id, size) do nothing;

