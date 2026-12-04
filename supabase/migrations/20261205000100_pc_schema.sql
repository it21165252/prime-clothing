-- Prime Clothing schema (shared Supabase project qkbndxinkkfqjsrkdvvx).
-- Every object is prefixed pc_ so it is easy to tell apart from the Athena
-- and StudyBuddy objects that live in the same project. Nothing here touches
-- auth.users triggers or any non-pc_ object.

-- ---------------------------------------------------------------------------
-- Admins and role helper
-- ---------------------------------------------------------------------------
create table if not exists public.pc_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  note text,
  created_at timestamptz not null default now()
);

create or replace function public.pc_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.pc_admins a where a.user_id = (select auth.uid())
  );
$$;

revoke all on function public.pc_is_admin() from public;
grant execute on function public.pc_is_admin() to anon, authenticated, service_role;

create or replace function public.pc_touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------------
create table if not exists public.pc_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]*$'),
  name text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pc_products (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]*$'),
  name text not null,
  subtitle text not null default '',
  category_id uuid references public.pc_categories (id) on delete set null,
  product_group text not null default 'apparel'
    check (product_group in ('apparel', 'riding-gear', 'accessories')),
  price numeric(12, 2) not null check (price >= 0),
  compare_at_price numeric(12, 2) check (compare_at_price is null or compare_at_price >= 0),
  colours jsonb not null default '[]'::jsonb,
  description text not null default '',
  details text[] not null default '{}',
  fit_care text[] not null default '{}',
  is_new boolean not null default false,
  is_best_seller boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pc_products_category_idx on public.pc_products (category_id);

create table if not exists public.pc_product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.pc_products (id) on delete cascade,
  url text not null,
  r2_key text,
  alt text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists pc_product_images_product_idx on public.pc_product_images (product_id, sort_order);

create table if not exists public.pc_product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.pc_products (id) on delete cascade,
  size text not null,
  sku text unique,
  stock integer not null default 0 check (stock >= 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, size)
);
create index if not exists pc_product_variants_product_idx on public.pc_product_variants (product_id, sort_order);

-- ---------------------------------------------------------------------------
-- Customers and orders
-- ---------------------------------------------------------------------------
create table if not exists public.pc_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create sequence if not exists public.pc_order_number_seq start 1001;

create table if not exists public.pc_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid references auth.users (id) on delete set null,
  email text not null,
  shipping jsonb not null,
  payment_method text not null check (payment_method in ('cod', 'bank_transfer', 'card')),
  notes text,
  subtotal numeric(12, 2) not null,
  delivery_fee numeric(12, 2) not null,
  total numeric(12, 2) not null,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pc_orders_customer_idx on public.pc_orders (customer_id, created_at desc);
create index if not exists pc_orders_created_idx on public.pc_orders (created_at desc);

create table if not exists public.pc_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.pc_orders (id) on delete cascade,
  product_id uuid references public.pc_products (id) on delete set null,
  variant_id uuid references public.pc_product_variants (id) on delete set null,
  slug text not null,
  name text not null,
  image text not null default '',
  colour text not null default '',
  size text not null,
  unit_price numeric(12, 2) not null,
  quantity integer not null check (quantity > 0)
);
create index if not exists pc_order_items_order_idx on public.pc_order_items (order_id);
create index if not exists pc_order_items_product_idx on public.pc_order_items (product_id);
create index if not exists pc_order_items_variant_idx on public.pc_order_items (variant_id);

create table if not exists public.pc_newsletter_subscribers (
  email text primary key check (email ~* '^\S+@\S+\.\S+$'),
  created_at timestamptz not null default now()
);

-- updated_at triggers (on pc_ tables only)
drop trigger if exists pc_categories_touch on public.pc_categories;
create trigger pc_categories_touch before update on public.pc_categories
  for each row execute function public.pc_touch_updated_at();
drop trigger if exists pc_products_touch on public.pc_products;
create trigger pc_products_touch before update on public.pc_products
  for each row execute function public.pc_touch_updated_at();
drop trigger if exists pc_product_variants_touch on public.pc_product_variants;
create trigger pc_product_variants_touch before update on public.pc_product_variants
  for each row execute function public.pc_touch_updated_at();
drop trigger if exists pc_profiles_touch on public.pc_profiles;
create trigger pc_profiles_touch before update on public.pc_profiles
  for each row execute function public.pc_touch_updated_at();
drop trigger if exists pc_orders_touch on public.pc_orders;
create trigger pc_orders_touch before update on public.pc_orders
  for each row execute function public.pc_touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.pc_admins enable row level security;
alter table public.pc_categories enable row level security;
alter table public.pc_products enable row level security;
alter table public.pc_product_images enable row level security;
alter table public.pc_product_variants enable row level security;
alter table public.pc_profiles enable row level security;
alter table public.pc_orders enable row level security;
alter table public.pc_order_items enable row level security;
alter table public.pc_newsletter_subscribers enable row level security;

-- pc_admins: a user can see whether they are an admin; admins see and manage the list.
create policy pc_admins_select on public.pc_admins for select to authenticated
  using (user_id = (select auth.uid()) or (select public.pc_is_admin()));
create policy pc_admins_admin_write on public.pc_admins for all to authenticated
  using ((select public.pc_is_admin())) with check ((select public.pc_is_admin()));

-- Catalogue: public read of active rows, admins do everything.
create policy pc_categories_public_read on public.pc_categories for select to anon, authenticated
  using (is_active or (select public.pc_is_admin()));
create policy pc_categories_admin_insert on public.pc_categories for insert to authenticated
  with check ((select public.pc_is_admin()));
create policy pc_categories_admin_update on public.pc_categories for update to authenticated
  using ((select public.pc_is_admin())) with check ((select public.pc_is_admin()));
create policy pc_categories_admin_delete on public.pc_categories for delete to authenticated
  using ((select public.pc_is_admin()));

create policy pc_products_public_read on public.pc_products for select to anon, authenticated
  using (is_active or (select public.pc_is_admin()));
create policy pc_products_admin_insert on public.pc_products for insert to authenticated
  with check ((select public.pc_is_admin()));
create policy pc_products_admin_update on public.pc_products for update to authenticated
  using ((select public.pc_is_admin())) with check ((select public.pc_is_admin()));
create policy pc_products_admin_delete on public.pc_products for delete to authenticated
  using ((select public.pc_is_admin()));

create policy pc_product_images_public_read on public.pc_product_images for select to anon, authenticated
  using (
    (select public.pc_is_admin())
    or exists (select 1 from public.pc_products p where p.id = product_id and p.is_active)
  );
create policy pc_product_images_admin_insert on public.pc_product_images for insert to authenticated
  with check ((select public.pc_is_admin()));
create policy pc_product_images_admin_update on public.pc_product_images for update to authenticated
  using ((select public.pc_is_admin())) with check ((select public.pc_is_admin()));
create policy pc_product_images_admin_delete on public.pc_product_images for delete to authenticated
  using ((select public.pc_is_admin()));

create policy pc_product_variants_public_read on public.pc_product_variants for select to anon, authenticated
  using (
    (select public.pc_is_admin())
    or exists (select 1 from public.pc_products p where p.id = product_id and p.is_active)
  );
create policy pc_product_variants_admin_insert on public.pc_product_variants for insert to authenticated
  with check ((select public.pc_is_admin()));
create policy pc_product_variants_admin_update on public.pc_product_variants for update to authenticated
  using ((select public.pc_is_admin())) with check ((select public.pc_is_admin()));
create policy pc_product_variants_admin_delete on public.pc_product_variants for delete to authenticated
  using ((select public.pc_is_admin()));

-- Profiles: customers manage their own row; admins can read all.
create policy pc_profiles_select on public.pc_profiles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.pc_is_admin()));
create policy pc_profiles_insert_own on public.pc_profiles for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy pc_profiles_update_own on public.pc_profiles for update to authenticated
  using (user_id = (select auth.uid()) or (select public.pc_is_admin()))
  with check (user_id = (select auth.uid()) or (select public.pc_is_admin()));

-- Orders: customers read their own; orders are created through pc_place_order()
-- (server-side prices and stock); only admins update or delete.
create policy pc_orders_select on public.pc_orders for select to authenticated
  using (customer_id = (select auth.uid()) or (select public.pc_is_admin()));
create policy pc_orders_admin_update on public.pc_orders for update to authenticated
  using ((select public.pc_is_admin())) with check ((select public.pc_is_admin()));
create policy pc_orders_admin_delete on public.pc_orders for delete to authenticated
  using ((select public.pc_is_admin()));

create policy pc_order_items_select on public.pc_order_items for select to authenticated
  using (
    (select public.pc_is_admin())
    or exists (select 1 from public.pc_orders o where o.id = order_id and o.customer_id = (select auth.uid()))
  );
create policy pc_order_items_admin_update on public.pc_order_items for update to authenticated
  using ((select public.pc_is_admin())) with check ((select public.pc_is_admin()));
create policy pc_order_items_admin_delete on public.pc_order_items for delete to authenticated
  using ((select public.pc_is_admin()));

-- Newsletter: anyone can sign up, only admins can read the list.
create policy pc_newsletter_insert on public.pc_newsletter_subscribers for insert to anon, authenticated
  with check (true);
create policy pc_newsletter_admin_read on public.pc_newsletter_subscribers for select to authenticated
  using ((select public.pc_is_admin()));
create policy pc_newsletter_admin_delete on public.pc_newsletter_subscribers for delete to authenticated
  using ((select public.pc_is_admin()));

-- Data API grants (RLS above decides which rows).
grant select on public.pc_categories, public.pc_products, public.pc_product_images, public.pc_product_variants to anon, authenticated;
grant insert, update, delete on public.pc_categories, public.pc_products, public.pc_product_images, public.pc_product_variants to authenticated;
grant select, insert, update on public.pc_profiles to authenticated;
grant select, update, delete on public.pc_orders, public.pc_order_items to authenticated;
grant select, insert, delete on public.pc_admins to authenticated;
grant insert on public.pc_newsletter_subscribers to anon, authenticated;
grant select, delete on public.pc_newsletter_subscribers to authenticated;
