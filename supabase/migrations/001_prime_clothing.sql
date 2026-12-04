-- Prime Clothing: core schema, RLS, RPCs and storage.
-- Run this once in the Supabase SQL editor of the dedicated Prime Clothing project
-- (never the Prime Racing project), then run 002_seed_products.sql.
-- The script is safe to re-run.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- user_profiles: extends auth.users with a role (admin | user)
-- ---------------------------------------------------------------------------

create table if not exists public.user_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text,
  role text not null default 'user' check (role in ('admin', 'user')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.user_profiles
    where user_id = auth.uid() and role = 'admin'
  );
$$;

-- Create the profile row when a new auth user is created.
create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_profiles (user_id, full_name, email, role)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data->>'full_name', ''),
      nullif(new.raw_user_meta_data->>'name', ''),
      split_part(coalesce(new.email, ''), '@', 1),
      'Customer'
    ),
    coalesce(new.email, ''),
    'user'
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_profile_created on auth.users;
create trigger on_auth_user_profile_created
  after insert on auth.users
  for each row execute function public.handle_new_user_profile();

-- Non-admins must never set or change their own role.
-- Dashboard / SQL editor contexts have no JWT (auth.uid() is null) and are allowed,
-- which is how the first admin is promoted.
create or replace function public.protect_user_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.role is distinct from 'user' and not public.is_admin() then
      new.role := 'user';
    end if;
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if new.role is distinct from old.role and not public.is_admin() then
      raise exception 'Only admins can change user role' using errcode = '42501';
    end if;
    return new;
  end if;

  return new;
end;
$$;

drop trigger if exists protect_user_profile_role on public.user_profiles;
create trigger protect_user_profile_role
  before insert or update on public.user_profiles
  for each row execute function public.protect_user_profile_role();

drop trigger if exists user_profiles_updated_at on public.user_profiles;
create trigger user_profiles_updated_at
  before update on public.user_profiles
  for each row execute function public.set_updated_at();

alter table public.user_profiles enable row level security;

drop policy if exists "Users can read own profile" on public.user_profiles;
create policy "Users can read own profile"
  on public.user_profiles for select
  using (auth.uid() = user_id);

drop policy if exists "Users can update own profile" on public.user_profiles;
create policy "Users can update own profile"
  on public.user_profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Admins can do all on user_profiles" on public.user_profiles;
create policy "Admins can do all on user_profiles"
  on public.user_profiles for all
  using (public.is_admin())
  with check (public.is_admin());

-- Admin-only: remove a customer (auth user; profile goes with it via cascade).
create or replace function public.admin_delete_customer(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can delete users';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'You cannot delete your own account';
  end if;
  delete from auth.users where id = p_user_id;
end;
$$;

revoke all on function public.admin_delete_customer(uuid) from public;
grant execute on function public.admin_delete_customer(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Catalogue: products, images, per-size availability (no quantities)
-- ---------------------------------------------------------------------------

create table if not exists public.products (
  id text primary key default gen_random_uuid()::text,
  position bigint generated by default as identity,
  slug text not null unique,
  name text not null,
  subtitle text not null default '',
  category text not null,
  product_group text not null default 'apparel'
    check (product_group in ('apparel', 'riding-gear', 'accessories')),
  price numeric(12, 2) not null default 0,
  compare_at_price numeric(12, 2),
  colours jsonb not null default '[]'::jsonb,
  description text not null default '',
  details jsonb not null default '[]'::jsonb,
  fit_care jsonb not null default '[]'::jsonb,
  is_new boolean not null default false,
  is_best_seller boolean not null default false,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id text not null references public.products(id) on delete cascade,
  url text not null,
  sort integer not null default 0
);

create table if not exists public.product_sizes (
  product_id text not null references public.products(id) on delete cascade,
  size text not null,
  in_stock boolean not null default true,
  sort integer not null default 0,
  primary key (product_id, size)
);

create index if not exists idx_product_images_product on public.product_images(product_id, sort);
create index if not exists idx_product_sizes_product on public.product_sizes(product_id, sort);

drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_sizes enable row level security;

drop policy if exists "Anyone can read visible products" on public.products;
create policy "Anyone can read visible products"
  on public.products for select
  using (not hidden or public.is_admin());

drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Anyone can read product images" on public.product_images;
create policy "Anyone can read product images"
  on public.product_images for select
  using (true);

drop policy if exists "Admins manage product images" on public.product_images;
create policy "Admins manage product images"
  on public.product_images for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Anyone can read product sizes" on public.product_sizes;
create policy "Anyone can read product sizes"
  on public.product_sizes for select
  using (true);

drop policy if exists "Admins manage product sizes" on public.product_sizes;
create policy "Admins manage product sizes"
  on public.product_sizes for all
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------------

create sequence if not exists public.order_number_seq start with 102500;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('PC' || nextval('public.order_number_seq')::text),
  user_id uuid references auth.users(id) on delete set null,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  payment_method text not null default 'bank_transfer'
    check (payment_method in ('bank_transfer', 'whatsapp', 'card')),
  full_name text not null,
  email text not null,
  phone text not null,
  address_line1 text not null,
  address_line2 text,
  city text not null,
  district text not null,
  postal_code text,
  notes text,
  subtotal numeric(12, 2) not null default 0,
  delivery_fee numeric(12, 2) not null default 0,
  total numeric(12, 2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  line_no integer not null default 0,
  product_id text references public.products(id) on delete set null,
  slug text not null default '',
  name text not null,
  image text not null default '',
  colour text not null default '',
  size text not null default '',
  unit_price numeric(12, 2) not null,
  quantity integer not null default 1 check (quantity > 0)
);

create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_created on public.orders(created_at desc);
create index if not exists idx_order_items_order on public.order_items(order_id);

drop trigger if exists orders_updated_at on public.orders;
create trigger orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- No INSERT policies: orders are created only through public.create_order().
-- Guest orders (user_id null) are not readable through the table API at all.
drop policy if exists "Users read own orders" on public.orders;
create policy "Users read own orders"
  on public.orders for select
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Admins update orders" on public.orders;
create policy "Admins update orders"
  on public.orders for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins delete orders" on public.orders;
create policy "Admins delete orders"
  on public.orders for delete
  using (public.is_admin());

drop policy if exists "Read items of readable orders" on public.order_items;
create policy "Read items of readable orders"
  on public.order_items for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists "Admins manage order items" on public.order_items;
create policy "Admins manage order items"
  on public.order_items for all
  using (public.is_admin())
  with check (public.is_admin());

-- Atomic checkout. Prices and names come from the catalogue, never from the client
-- (admins may override a unit price when entering an order by hand).
create or replace function public.create_order(
  p_shipping jsonb,
  p_payment_method text,
  p_notes text,
  p_delivery_fee numeric,
  p_user_id uuid,
  p_lines jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin boolean := public.is_admin();
  v_user uuid;
  v_fee numeric;
  v_order public.orders;
  v_line jsonb;
  v_prod public.products;
  v_qty integer;
  v_size text;
  v_price numeric;
  v_image text;
  v_subtotal numeric := 0;
  v_no integer := 0;
begin
  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception 'Your bag is empty.';
  end if;

  v_user := case
    when p_user_id is null then null
    when p_user_id = auth.uid() or v_admin then p_user_id
    else null
  end;
  v_fee := greatest(0, least(coalesce(p_delivery_fee, 0), 10000));

  insert into public.orders (
    user_id, payment_method, full_name, email, phone, address_line1, address_line2,
    city, district, postal_code, notes, subtotal, delivery_fee, total
  ) values (
    v_user,
    coalesce(p_payment_method, 'bank_transfer'),
    coalesce(p_shipping->>'fullName', ''),
    coalesce(p_shipping->>'email', ''),
    coalesce(p_shipping->>'phone', ''),
    coalesce(p_shipping->>'addressLine1', ''),
    nullif(p_shipping->>'addressLine2', ''),
    coalesce(p_shipping->>'city', ''),
    coalesce(p_shipping->>'district', ''),
    nullif(p_shipping->>'postalCode', ''),
    nullif(p_notes, ''),
    0, v_fee, v_fee
  )
  returning * into v_order;

  for v_line in select * from jsonb_array_elements(p_lines) loop
    v_qty := coalesce((v_line->>'quantity')::integer, 0);
    if v_qty < 1 or v_qty > 20 then
      raise exception 'Invalid quantity.';
    end if;

    select * into v_prod
    from public.products
    where id = v_line->>'product_id' and (not hidden or v_admin);
    if not found then
      raise exception 'A product in your bag is no longer available.';
    end if;

    v_size := v_line->>'size';
    if not exists (
      select 1 from public.product_sizes
      where product_id = v_prod.id and size = v_size and in_stock
    ) then
      raise exception '% (size %) is out of stock.', v_prod.name, v_size;
    end if;

    v_price := case
      when v_admin and v_line ? 'unit_price' then (v_line->>'unit_price')::numeric
      else v_prod.price
    end;

    select url into v_image
    from public.product_images
    where product_id = v_prod.id
    order by sort
    limit 1;

    v_no := v_no + 1;
    insert into public.order_items (order_id, line_no, product_id, slug, name, image, colour, size, unit_price, quantity)
    values (
      v_order.id, v_no, v_prod.id, v_prod.slug, v_prod.name, coalesce(v_image, ''),
      coalesce(v_line->>'colour', ''), v_size, v_price, v_qty
    );

    v_subtotal := v_subtotal + v_price * v_qty;
  end loop;

  update public.orders
  set subtotal = v_subtotal, total = v_subtotal + v_fee
  where id = v_order.id;

  return jsonb_build_object('id', v_order.id, 'order_number', v_order.order_number);
end;
$$;

revoke all on function public.create_order(jsonb, text, text, numeric, uuid, jsonb) from public;
grant execute on function public.create_order(jsonb, text, text, numeric, uuid, jsonb) to anon, authenticated;

-- Order confirmation lookup. A guest order is reachable only with its (unguessable) id;
-- an order that belongs to an account is visible only to that account and admins.
create or replace function public.get_order(p_id uuid)
returns jsonb
language plpgsql
security definer
stable
set search_path = public
as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where id = p_id;
  if not found then
    return null;
  end if;

  if v_order.user_id is not null
     and v_order.user_id is distinct from auth.uid()
     and not public.is_admin() then
    return null;
  end if;

  return jsonb_build_object(
    'order', to_jsonb(v_order),
    'items', coalesce(
      (select jsonb_agg(to_jsonb(i) order by i.line_no) from public.order_items i where i.order_id = v_order.id),
      '[]'::jsonb
    )
  );
end;
$$;

revoke all on function public.get_order(uuid) from public;
grant execute on function public.get_order(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Newsletter
-- ---------------------------------------------------------------------------

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.newsletter_subscribers enable row level security;

drop policy if exists "Anyone can subscribe" on public.newsletter_subscribers;
create policy "Anyone can subscribe"
  on public.newsletter_subscribers for insert
  with check (true);

drop policy if exists "Admins read subscribers" on public.newsletter_subscribers;
create policy "Admins read subscribers"
  on public.newsletter_subscribers for select
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Storage: product images (public read, admin write)
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read product images" on storage.objects;
create policy "Public read product images"
  on storage.objects for select
  using (bucket_id = 'product-images');

drop policy if exists "Admins upload product images" on storage.objects;
create policy "Admins upload product images"
  on storage.objects for insert
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Admins update product images" on storage.objects;
create policy "Admins update product images"
  on storage.objects for update
  using (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Admins delete product images" on storage.objects;
create policy "Admins delete product images"
  on storage.objects for delete
  using (bucket_id = 'product-images' and public.is_admin());
