-- Prime Clothing: seed the current catalogue (generated from src/data/products.ts).
-- Run after 001_prime_clothing.sql. Safe to re-run (existing products are left untouched).

insert into public.products (id, slug, name, subtitle, category, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, created_at)
values ('p01', 'prime-core-tee-black', 'Prime Core Tee', 'Regular fit', 'tees', 'apparel', 4450, null, '[{"name":"Black","hex":"#0a0a0a"},{"name":"White","hex":"#f5f5f5"}]'::jsonb, 'The everyday rider tee. Heavyweight 220 GSM cotton with a small Prime chest hit and a clean, structured drape that holds its shape after a long day in the saddle.', '["220 GSM combed cotton jersey","Ribbed crew neck","Screen-printed chest logo","Made in Sri Lanka"]'::jsonb, '["Regular fit, true to size","Model is 183 cm and wears M","Machine wash cold, inside out","Do not tumble dry","Cool iron, avoid print","Do not dry clean"]'::jsonb, false, true, '2026-09-02')
on conflict (id) do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p01', 'XS', true, 0) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p01', 'S', true, 1) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p01', 'M', true, 2) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p01', 'L', true, 3) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p01', 'XL', true, 4) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p01', 'XXL', true, 5) on conflict do nothing;
insert into public.product_images (product_id, url, sort)
select 'p01', v.url, v.sort from (values ('/products/prime-core-tee-black/1.webp', 0), ('/products/prime-core-tee-black/2.webp', 1)) as v(url, sort)
where not exists (select 1 from public.product_images where product_id = 'p01');

insert into public.products (id, slug, name, subtitle, category, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, created_at)
values ('p02', 'prime-core-tee-white', 'Prime Core Tee', 'Regular fit, White', 'tees', 'apparel', 4450, null, '[{"name":"White","hex":"#f5f5f5"},{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'Our signature heavyweight tee in optic white. Crisp, minimal and made to layer under a riding jacket.', '["220 GSM combed cotton jersey","Ribbed crew neck","Screen-printed chest logo","Made in Sri Lanka"]'::jsonb, '["Regular fit, true to size","Model is 180 cm and wears M","Machine wash cold, inside out","Do not tumble dry","Cool iron, avoid print","Do not dry clean"]'::jsonb, false, false, '2026-09-02')
on conflict (id) do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p02', 'XS', true, 0) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p02', 'S', true, 1) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p02', 'M', true, 2) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p02', 'L', true, 3) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p02', 'XL', true, 4) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p02', 'XXL', true, 5) on conflict do nothing;
insert into public.product_images (product_id, url, sort)
select 'p02', v.url, v.sort from (values ('/products/prime-core-tee-white/1.webp', 0), ('/products/prime-core-tee-white/2.webp', 1)) as v(url, sort)
where not exists (select 1 from public.product_images where product_id = 'p02');

insert into public.products (id, slug, name, subtitle, category, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, created_at)
values ('p03', 'throttle-graphic-tee', 'Throttle Graphic Tee', 'Oversized fit', 'tees', 'apparel', 4950, null, '[{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'Dropped shoulders, boxy body and a bold front graphic. Built for the meet-up, the coffee run and everything after.', '["240 GSM cotton","Oversized boxy cut with dropped shoulders","Front graphic print","Made in Sri Lanka"]'::jsonb, '["Oversized fit, size down for a regular look","Machine wash cold, inside out","Do not tumble dry","Cool iron, avoid print","Do not dry clean"]'::jsonb, true, true, '2026-11-10')
on conflict (id) do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p03', 'XS', true, 0) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p03', 'S', true, 1) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p03', 'M', true, 2) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p03', 'L', true, 3) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p03', 'XL', true, 4) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p03', 'XXL', true, 5) on conflict do nothing;
insert into public.product_images (product_id, url, sort)
select 'p03', v.url, v.sort from (values ('/products/throttle-graphic-tee/1.webp', 0), ('/products/throttle-graphic-tee/2.webp', 1)) as v(url, sort)
where not exists (select 1 from public.product_images where product_id = 'p03');

insert into public.products (id, slug, name, subtitle, category, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, created_at)
values ('p04', 'apex-back-print-tee', 'Apex Back Print Tee', 'Relaxed fit', 'tees', 'apparel', 4950, null, '[{"name":"White","hex":"#f5f5f5"},{"name":"Sand","hex":"#cbb89a"}]'::jsonb, 'A line-art back print inspired by the corners of the circuit. Relaxed through the body with a soft hand feel.', '["220 GSM cotton","Relaxed fit","Large back print, small front logo","Made in Sri Lanka"]'::jsonb, '["Relaxed fit, true to size","Machine wash cold, inside out","Do not tumble dry","Cool iron, avoid print","Do not dry clean"]'::jsonb, true, false, '2026-11-04')
on conflict (id) do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p04', 'XS', true, 0) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p04', 'S', true, 1) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p04', 'M', true, 2) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p04', 'L', true, 3) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p04', 'XL', true, 4) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p04', 'XXL', true, 5) on conflict do nothing;
insert into public.product_images (product_id, url, sort)
select 'p04', v.url, v.sort from (values ('/products/apex-back-print-tee/1.webp', 0), ('/products/apex-back-print-tee/2.webp', 1)) as v(url, sort)
where not exists (select 1 from public.product_images where product_id = 'p04');

insert into public.products (id, slug, name, subtitle, category, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, created_at)
values ('p05', 'pit-lane-tee', 'Pit Lane Tee', 'Relaxed fit', 'tees', 'apparel', 4250, null, '[{"name":"White","hex":"#f5f5f5"},{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'A relaxed everyday tee with a small front graphic. Easy to wear under an open jacket or with cargos off the bike.', '["200 GSM cotton","Relaxed fit","Small front graphic print"]'::jsonb, '["Relaxed fit, true to size","Model is 180 cm and wears M","Machine wash cold, inside out","Do not tumble dry","Cool iron, avoid print","Do not dry clean"]'::jsonb, true, false, '2026-11-12')
on conflict (id) do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p05', 'XS', true, 0) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p05', 'S', true, 1) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p05', 'M', true, 2) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p05', 'L', true, 3) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p05', 'XL', true, 4) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p05', 'XXL', true, 5) on conflict do nothing;
insert into public.product_images (product_id, url, sort)
select 'p05', v.url, v.sort from (values ('/products/pit-lane-tee/1.webp', 0), ('/products/pit-lane-tee/2.webp', 1)) as v(url, sort)
where not exists (select 1 from public.product_images where product_id = 'p05');

insert into public.products (id, slug, name, subtitle, category, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, created_at)
values ('p06', 'redline-heavyweight-hoodie', 'Redline Heavyweight Hoodie', 'Oversized fit', 'hoodies', 'apparel', 8950, 9950, '[{"name":"Charcoal","hex":"#4a4a4a"},{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'Brushed-back 400 GSM fleece, a double-layer hood and a kangaroo pocket big enough for your gloves. The hoodie for early rides and late nights.', '["400 GSM brushed fleece","Double-layer hood, no drawcords","Kangaroo pocket","Ribbed cuffs and hem"]'::jsonb, '["Oversized fit, size down for a regular look","Machine wash 30°C with similar colours","Reshape while damp and dry flat","Do not bleach"]'::jsonb, false, true, '2026-10-01')
on conflict (id) do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p06', 'XS', true, 0) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p06', 'S', true, 1) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p06', 'M', true, 2) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p06', 'L', true, 3) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p06', 'XL', true, 4) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p06', 'XXL', true, 5) on conflict do nothing;
insert into public.product_images (product_id, url, sort)
select 'p06', v.url, v.sort from (values ('/products/redline-heavyweight-hoodie/1.webp', 0), ('/products/redline-heavyweight-hoodie/2.webp', 1)) as v(url, sort)
where not exists (select 1 from public.product_images where product_id = 'p06');

insert into public.products (id, slug, name, subtitle, category, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, created_at)
values ('p07', 'night-ride-crew', 'Night Ride Crew', 'Regular fit sweatshirt', 'hoodies', 'apparel', 7450, null, '[{"name":"Black","hex":"#0a0a0a"},{"name":"Prime Red","hex":"#e10600"}]'::jsonb, 'A clean crewneck sweatshirt with a woven Prime tab. Warm without the bulk under a jacket.', '["330 GSM loopback cotton","Woven chest tab","Ribbed collar, cuffs and hem"]'::jsonb, '["Regular fit, true to size","Machine wash 30°C with similar colours","Reshape while damp and dry flat","Do not bleach"]'::jsonb, true, false, '2026-11-15')
on conflict (id) do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p07', 'XS', true, 0) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p07', 'S', true, 1) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p07', 'M', true, 2) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p07', 'L', true, 3) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p07', 'XL', true, 4) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p07', 'XXL', true, 5) on conflict do nothing;
insert into public.product_images (product_id, url, sort)
select 'p07', v.url, v.sort from (values ('/products/night-ride-crew/1.webp', 0), ('/products/night-ride-crew/2.webp', 1)) as v(url, sort)
where not exists (select 1 from public.product_images where product_id = 'p07');

insert into public.products (id, slug, name, subtitle, category, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, created_at)
values ('p08', 'grid-crew', 'Grid Crew', 'Boxy sweatshirt', 'hoodies', 'apparel', 6950, null, '[{"name":"White","hex":"#f5f5f5"},{"name":"Sand","hex":"#cbb89a"}]'::jsonb, 'A soft, boxy crew with a dropped shoulder. The off-bike layer you will live in.', '["300 GSM brushed cotton blend","Boxy cut with dropped shoulders","Tonal embroidered logo"]'::jsonb, '["Boxy fit, true to size","Machine wash 30°C with similar colours","Reshape while damp and dry flat","Do not bleach"]'::jsonb, false, false, '2026-10-20')
on conflict (id) do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p08', 'XS', true, 0) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p08', 'S', true, 1) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p08', 'M', true, 2) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p08', 'L', true, 3) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p08', 'XL', true, 4) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p08', 'XXL', true, 5) on conflict do nothing;
insert into public.product_images (product_id, url, sort)
select 'p08', v.url, v.sort from (values ('/products/grid-crew/1.webp', 0), ('/products/grid-crew/2.webp', 1)) as v(url, sort)
where not exists (select 1 from public.product_images where product_id = 'p08');

insert into public.products (id, slug, name, subtitle, category, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, created_at)
values ('p09', 'prime-leather-riding-jacket', 'Prime Leather Riding Jacket', 'CE Level 1 armour', 'jackets', 'riding-gear', 48500, null, '[{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'Full-grain cowhide with removable CE Level 1 shoulder and elbow armour, a pocket for a back protector and a quilted lining. Classic looks, real protection.', '["1.1 mm full-grain cowhide","Removable CE Level 1 shoulder and elbow armour","Back protector pocket","YKK zips, two hand pockets, one inside pocket"]'::jsonb, '["Riding fit, size up if wearing a hoodie underneath","Wipe clean with a damp cloth","Condition leather every 3 months","Store on a wide hanger away from direct sun"]'::jsonb, false, true, '2026-08-15')
on conflict (id) do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p09', 'S', true, 0) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p09', 'M', true, 1) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p09', 'L', true, 2) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p09', 'XL', true, 3) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p09', 'XXL', true, 4) on conflict do nothing;
insert into public.product_images (product_id, url, sort)
select 'p09', v.url, v.sort from (values ('/products/prime-leather-riding-jacket/1.webp', 0), ('/products/prime-leather-riding-jacket/2.webp', 1)) as v(url, sort)
where not exists (select 1 from public.product_images where product_id = 'p09');

insert into public.products (id, slug, name, subtitle, category, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, created_at)
values ('p10', 'cafe-racer-leather-jacket', 'Café Racer Leather Jacket', 'Armour-ready', 'jackets', 'riding-gear', 32500, null, '[{"name":"Black","hex":"#0a0a0a"},{"name":"Tan","hex":"#8a5a3b"}]'::jsonb, 'A slim café racer cut in soft lambskin with a snap-tab collar and pockets for removable armour. Made for weekend rides through the hill country.', '["Soft lambskin leather","Snap-tab band collar","Armour pockets at shoulders and elbows (armour sold separately)"]'::jsonb, '["Slim fit, size up if layering","Wipe clean with a damp cloth","Condition leather every 3 months","Store on a wide hanger away from direct sun"]'::jsonb, true, false, '2026-11-08')
on conflict (id) do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p10', 'S', true, 0) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p10', 'M', true, 1) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p10', 'L', true, 2) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p10', 'XL', true, 3) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p10', 'XXL', true, 4) on conflict do nothing;
insert into public.product_images (product_id, url, sort)
select 'p10', v.url, v.sort from (values ('/products/cafe-racer-leather-jacket/1.webp', 0), ('/products/cafe-racer-leather-jacket/2.webp', 1)) as v(url, sort)
where not exists (select 1 from public.product_images where product_id = 'p10');

insert into public.products (id, slug, name, subtitle, category, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, created_at)
values ('p11', 'highway-denim-jacket', 'Highway Denim Jacket', 'Aramid lined', 'jackets', 'riding-gear', 24500, null, '[{"name":"Indigo","hex":"#2f3f63"}]'::jsonb, 'A trucker jacket that looks like denim and rides like gear. Aramid-lined in the impact zones with a corduroy collar.', '["13 oz rigid denim","Aramid fibre lining at shoulders, elbows and back","Corduroy collar"]'::jsonb, '["Regular fit, true to size","Wash cold, inside out, rarely","Line dry"]'::jsonb, false, false, '2026-09-18')
on conflict (id) do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p11', 'XS', true, 0) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p11', 'S', true, 1) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p11', 'M', true, 2) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p11', 'L', true, 3) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p11', 'XL', true, 4) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p11', 'XXL', true, 5) on conflict do nothing;
insert into public.product_images (product_id, url, sort)
select 'p11', v.url, v.sort from (values ('/products/highway-denim-jacket/1.webp', 0), ('/products/highway-denim-jacket/2.webp', 1)) as v(url, sort)
where not exists (select 1 from public.product_images where product_id = 'p11');

insert into public.products (id, slug, name, subtitle, category, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, created_at)
values ('p12', 'track-bomber-jacket', 'Track Bomber', 'Lightweight bomber', 'jackets', 'apparel', 14950, null, '[{"name":"Rust","hex":"#a4532f"},{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'A lightweight satin bomber for warm-weather evenings, with a two-way zip and a Prime red inner lining.', '["Satin-finish nylon shell","Prime red inner lining","Two-way YKK zip","Sleeve utility pocket"]'::jsonb, '["Regular fit, true to size","Hand wash cold","Hang dry"]'::jsonb, true, false, '2026-11-18')
on conflict (id) do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p12', 'XS', true, 0) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p12', 'S', true, 1) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p12', 'M', true, 2) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p12', 'L', true, 3) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p12', 'XL', true, 4) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p12', 'XXL', true, 5) on conflict do nothing;
insert into public.product_images (product_id, url, sort)
select 'p12', v.url, v.sort from (values ('/products/track-bomber-jacket/1.webp', 0), ('/products/track-bomber-jacket/2.webp', 1)) as v(url, sort)
where not exists (select 1 from public.product_images where product_id = 'p12');

insert into public.products (id, slug, name, subtitle, category, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, created_at)
values ('p13', 'prime-race-jersey', 'Prime Race Jersey', 'Moisture-wicking', 'jerseys', 'riding-gear', 6950, null, '[{"name":"Prime Red","hex":"#e10600"},{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'A breathable track and trail jersey with sublimated Prime race graphics. Light, fast-drying and cut long in the back.', '["Moisture-wicking polyester mesh","Sublimated graphics that will not crack or fade","Drop-tail hem"]'::jsonb, '["Athletic fit, size up for a looser feel","Machine wash cold","Do not tumble dry"]'::jsonb, false, true, '2026-10-05')
on conflict (id) do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p13', 'XS', true, 0) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p13', 'S', true, 1) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p13', 'M', true, 2) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p13', 'L', true, 3) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p13', 'XL', true, 4) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p13', 'XXL', true, 5) on conflict do nothing;
insert into public.product_images (product_id, url, sort)
select 'p13', v.url, v.sort from (values ('/products/prime-race-jersey/1.webp', 0), ('/products/prime-race-jersey/2.webp', 1)) as v(url, sort)
where not exists (select 1 from public.product_images where product_id = 'p13');

insert into public.products (id, slug, name, subtitle, category, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, created_at)
values ('p14', 'armoured-riding-gloves', 'Armoured Riding Gloves', 'Knuckle protection', 'gloves', 'accessories', 7950, null, '[{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'Goatskin palm, hard knuckle protection and touchscreen fingertips. Short-cuff and easy to pull on for city riding.', '["Goatskin leather palm","TPU knuckle protector","Touchscreen thumb and index finger","Hook-and-loop wrist closure"]'::jsonb, '["Measure around your palm to choose a size","Wipe clean, air dry away from heat"]'::jsonb, false, true, '2026-07-22')
on conflict (id) do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p14', 'S', true, 0) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p14', 'M', true, 1) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p14', 'L', true, 2) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p14', 'XL', true, 3) on conflict do nothing;
insert into public.product_images (product_id, url, sort)
select 'p14', v.url, v.sort from (values ('/products/armoured-riding-gloves/1.webp', 0), ('/products/armoured-riding-gloves/2.webp', 1)) as v(url, sort)
where not exists (select 1 from public.product_images where product_id = 'p14');

insert into public.products (id, slug, name, subtitle, category, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, created_at)
values ('p15', 'prime-logo-cap', 'Prime Logo Cap', '6-panel washed cotton', 'caps', 'accessories', 3450, null, '[{"name":"Charcoal","hex":"#4a4a4a"},{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'A washed cotton dad cap with an embroidered Prime P on the front and an adjustable strap.', '["100% washed cotton twill","Embroidered front logo","Adjustable metal buckle strap"]'::jsonb, '["One size, adjustable","Spot clean only"]'::jsonb, true, false, '2026-11-01')
on conflict (id) do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p15', 'One Size', true, 0) on conflict do nothing;
insert into public.product_images (product_id, url, sort)
select 'p15', v.url, v.sort from (values ('/products/prime-logo-cap/1.webp', 0), ('/products/prime-logo-cap/2.webp', 1)) as v(url, sort)
where not exists (select 1 from public.product_images where product_id = 'p15');

insert into public.products (id, slug, name, subtitle, category, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, created_at)
values ('p16', 'paddock-trucker-cap', 'Paddock Trucker Cap', 'Mesh back', 'caps', 'accessories', 3250, null, '[{"name":"White","hex":"#f5f5f5"},{"name":"Sand","hex":"#cbb89a"}]'::jsonb, 'Structured foam front, breathable mesh back and a snapback closure. Paddock-ready.', '["Foam front panel","Mesh back panels","Snapback closure"]'::jsonb, '["One size, adjustable","Spot clean only"]'::jsonb, false, false, '2026-08-30')
on conflict (id) do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p16', 'One Size', true, 0) on conflict do nothing;
insert into public.product_images (product_id, url, sort)
select 'p16', v.url, v.sort from (values ('/products/paddock-trucker-cap/1.webp', 0), ('/products/paddock-trucker-cap/2.webp', 1)) as v(url, sort)
where not exists (select 1 from public.product_images where product_id = 'p16');

insert into public.products (id, slug, name, subtitle, category, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, created_at)
values ('p17', 'rider-daypack', 'Rider Daypack', '20 L, water-resistant', 'bags', 'accessories', 12950, null, '[{"name":"Navy","hex":"#1c2433"},{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'A slim 20 L pack that sits close to your back on the bike. Padded laptop sleeve, chest strap and a helmet hook.', '["Water-resistant 600D shell","Padded 15\" laptop sleeve","Chest strap and helmet hook","20 L capacity"]'::jsonb, '["Wipe clean","Do not machine wash"]'::jsonb, false, false, '2026-09-10')
on conflict (id) do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p17', 'One Size', true, 0) on conflict do nothing;
insert into public.product_images (product_id, url, sort)
select 'p17', v.url, v.sort from (values ('/products/rider-daypack/1.webp', 0), ('/products/rider-daypack/2.webp', 1)) as v(url, sort)
where not exists (select 1 from public.product_images where product_id = 'p17');

insert into public.products (id, slug, name, subtitle, category, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, created_at)
values ('p18', 'kevlar-riding-jeans', 'Kevlar Riding Jeans', 'Slim straight fit', 'pants', 'riding-gear', 19950, null, '[{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'Stretch denim with an aramid lining in the seat and knees, plus pockets for removable hip and knee armour.', '["12 oz stretch denim","Aramid lining at seat and knees","Knee and hip armour pockets (armour included)"]'::jsonb, '["Slim straight fit, true to waist size","Wash cold, inside out","Line dry"]'::jsonb, true, false, '2026-11-20')
on conflict (id) do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p18', 'S', true, 0) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p18', 'M', true, 1) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p18', 'L', true, 2) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p18', 'XL', true, 3) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p18', 'XXL', true, 4) on conflict do nothing;
insert into public.product_images (product_id, url, sort)
select 'p18', v.url, v.sort from (values ('/products/kevlar-riding-jeans/1.webp', 0), ('/products/kevlar-riding-jeans/2.webp', 1)) as v(url, sort)
where not exists (select 1 from public.product_images where product_id = 'p18');

insert into public.products (id, slug, name, subtitle, category, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, created_at)
values ('p19', 'utility-cargo-pant', 'Utility Cargo Pant', 'Relaxed tapered', 'pants', 'apparel', 8450, null, '[{"name":"Sand","hex":"#cbb89a"},{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'A relaxed tapered cargo in cotton ripstop with snap cargo pockets and an adjustable cuff.', '["Cotton ripstop","Snap cargo pockets","Adjustable cuffs"]'::jsonb, '["Relaxed fit, true to waist size","Machine wash cold"]'::jsonb, false, false, '2026-10-12')
on conflict (id) do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p19', 'S', true, 0) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p19', 'M', true, 1) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p19', 'L', true, 2) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p19', 'XL', true, 3) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p19', 'XXL', true, 4) on conflict do nothing;
insert into public.product_images (product_id, url, sort)
select 'p19', v.url, v.sort from (values ('/products/utility-cargo-pant/1.webp', 0), ('/products/utility-cargo-pant/2.webp', 1)) as v(url, sort)
where not exists (select 1 from public.product_images where product_id = 'p19');

insert into public.products (id, slug, name, subtitle, category, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, created_at)
values ('p20', 'ghost-rider-hoodie', 'Ghost Rider Hoodie', 'Back print, oversized fit', 'hoodies', 'apparel', 9450, 10950, '[{"name":"Sunburst","hex":"#e8b52a"},{"name":"Black","hex":"#0a0a0a"}]'::jsonb, 'A heavyweight hoodie with a large skull back print and a small Prime chest hit. Loud on the back, clean on the front.', '["400 GSM brushed fleece","Large screen-printed back graphic","Kangaroo pocket","Ribbed cuffs and hem"]'::jsonb, '["Oversized fit, size down for a regular look","Machine wash 30°C with similar colours","Reshape while damp and dry flat","Do not bleach"]'::jsonb, false, true, '2026-10-25')
on conflict (id) do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p20', 'XS', true, 0) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p20', 'S', true, 1) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p20', 'M', true, 2) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p20', 'L', true, 3) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p20', 'XL', true, 4) on conflict do nothing;
insert into public.product_sizes (product_id, size, in_stock, sort) values ('p20', 'XXL', true, 5) on conflict do nothing;
insert into public.product_images (product_id, url, sort)
select 'p20', v.url, v.sort from (values ('/products/ghost-rider-hoodie/1.webp', 0), ('/products/ghost-rider-hoodie/2.webp', 1)) as v(url, sort)
where not exists (select 1 from public.product_images where product_id = 'p20');

