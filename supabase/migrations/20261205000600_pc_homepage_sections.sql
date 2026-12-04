-- Admin-curated homepage rails (New Arrivals and Best Sellers).
-- Public can read the lists. Only pc_is_admin() can write them.
-- An empty section falls back: newest products for New Arrivals,
-- most ordered (then best-seller flag, then newest) for Best Sellers.

create table if not exists public.pc_homepage_sections (
  key text primary key,
  title text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pc_homepage_sections_key_chk check (key in ('new-arrivals', 'best-sellers'))
);

create table if not exists public.pc_homepage_section_items (
  section_key text not null references public.pc_homepage_sections(key) on delete cascade,
  product_id uuid not null references public.pc_products(id) on delete cascade,
  sort_order integer not null default 0,
  primary key (section_key, product_id)
);

create index if not exists pc_homepage_section_items_order_idx
  on public.pc_homepage_section_items (section_key, sort_order);

alter table public.pc_homepage_sections enable row level security;
alter table public.pc_homepage_section_items enable row level security;

drop policy if exists pc_homepage_sections_select on public.pc_homepage_sections;
create policy pc_homepage_sections_select
  on public.pc_homepage_sections
  for select
  to anon, authenticated
  using (true);

drop policy if exists pc_homepage_sections_write on public.pc_homepage_sections;
create policy pc_homepage_sections_write
  on public.pc_homepage_sections
  for all
  to authenticated
  using (public.pc_is_admin())
  with check (public.pc_is_admin());

drop policy if exists pc_homepage_section_items_select on public.pc_homepage_section_items;
create policy pc_homepage_section_items_select
  on public.pc_homepage_section_items
  for select
  to anon, authenticated
  using (true);

drop policy if exists pc_homepage_section_items_write on public.pc_homepage_section_items;
create policy pc_homepage_section_items_write
  on public.pc_homepage_section_items
  for all
  to authenticated
  using (public.pc_is_admin())
  with check (public.pc_is_admin());

grant select on public.pc_homepage_sections to anon, authenticated;
grant select, insert, update, delete on public.pc_homepage_sections to authenticated;

grant select on public.pc_homepage_section_items to anon, authenticated;
grant select, insert, update, delete on public.pc_homepage_section_items to authenticated;

insert into public.pc_homepage_sections (key, title)
values
  ('new-arrivals', 'New Arrivals'),
  ('best-sellers', 'Best Sellers')
on conflict (key) do nothing;

-- Seed the current homepage selection so the storefront does not change on day one.
insert into public.pc_homepage_section_items (section_key, product_id, sort_order)
select 'new-arrivals', id, (row_number() over (order by created_at desc) - 1)::int
from public.pc_products
where is_active and is_new
on conflict do nothing;

insert into public.pc_homepage_section_items (section_key, product_id, sort_order)
select 'best-sellers', id, (row_number() over (order by sort_order, created_at desc) - 1)::int
from public.pc_products
where is_active and is_best_seller
on conflict do nothing;

create or replace function public.pc_homepage_product_ids(p_key text)
returns table (product_id uuid, sort_order integer, source_kind text)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if p_key not in ('new-arrivals', 'best-sellers') then
    raise exception 'unknown homepage section';
  end if;

  if exists (
    select 1
    from public.pc_homepage_section_items i
    where i.section_key = p_key
  ) then
    return query
    select i.product_id, i.sort_order, 'curated'::text
    from public.pc_homepage_section_items i
    join public.pc_products p on p.id = i.product_id
    where i.section_key = p_key and p.is_active
    order by i.sort_order, p.created_at desc;
    return;
  end if;

  if p_key = 'new-arrivals' then
    return query
    select p.id, (row_number() over (order by p.created_at desc) - 1)::int, 'fallback'::text
    from public.pc_products p
    where p.is_active
    order by p.created_at desc
    limit 8;
    return;
  end if;

  -- Best Sellers: most units sold on non-cancelled orders, then the
  -- best-seller flag, then newest.
  return query
  with sales as (
    select oi.product_id, sum(oi.quantity)::int as qty
    from public.pc_order_items oi
    join public.pc_orders o on o.id = oi.order_id
    where o.status is distinct from 'cancelled'
    group by oi.product_id
  )
  select
    p.id,
    (row_number() over (order by coalesce(s.qty, 0) desc, p.is_best_seller desc, p.created_at desc) - 1)::int,
    'fallback'::text
  from public.pc_products p
  left join sales s on s.product_id = p.id
  where p.is_active
  order by coalesce(s.qty, 0) desc, p.is_best_seller desc, p.created_at desc
  limit 8;
end;
$$;

revoke all on function public.pc_homepage_product_ids(text) from public;
grant execute on function public.pc_homepage_product_ids(text) to anon, authenticated;
