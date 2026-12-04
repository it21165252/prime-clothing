-- Prime Clothing RPCs. Orders are placed through pc_place_order so prices,
-- totals and stock are always taken from the database, never from the browser.

create or replace function public.pc_ensure_profile(p_full_name text default null, p_phone text default null)
returns public.pc_profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.pc_profiles;
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  insert into public.pc_profiles (user_id, full_name, phone)
  values (
    v_uid,
    coalesce(nullif(trim(p_full_name), ''), (select coalesce(u.raw_user_meta_data ->> 'full_name', '') from auth.users u where u.id = v_uid), ''),
    nullif(trim(p_phone), '')
  )
  on conflict (user_id) do nothing;
  select * into v_row from public.pc_profiles where user_id = v_uid;
  return v_row;
end;
$$;

create or replace function public.pc_order_json(p_order_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', o.id,
    'orderNumber', o.order_number,
    'customerId', o.customer_id,
    'email', o.email,
    'shipping', o.shipping,
    'paymentMethod', o.payment_method,
    'notes', o.notes,
    'subtotal', o.subtotal,
    'deliveryFee', o.delivery_fee,
    'total', o.total,
    'status', o.status,
    'createdAt', o.created_at,
    'lines', coalesce((
      select jsonb_agg(jsonb_build_object(
        'productId', coalesce(i.product_id::text, ''),
        'slug', i.slug,
        'name', i.name,
        'image', i.image,
        'colour', i.colour,
        'size', i.size,
        'unitPrice', i.unit_price,
        'quantity', i.quantity
      ) order by i.name, i.size)
      from public.pc_order_items i where i.order_id = o.id
    ), '[]'::jsonb)
  )
  from public.pc_orders o
  where o.id = p_order_id;
$$;
revoke all on function public.pc_order_json(uuid) from public, anon, authenticated;

-- Read one order. Owners and admins can read theirs; guest orders (no customer)
-- are readable by anyone holding the random order id from the confirmation link.
create or replace function public.pc_get_order(p_order_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_customer uuid;
  v_found boolean;
begin
  select true, o.customer_id into v_found, v_customer from public.pc_orders o where o.id = p_order_id;
  if not coalesce(v_found, false) then
    return null;
  end if;
  if v_customer is not null and v_customer is distinct from auth.uid() and not public.pc_is_admin() then
    return null;
  end if;
  return public.pc_order_json(p_order_id);
end;
$$;

create or replace function public.pc_place_order(p_order jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_shipping jsonb := coalesce(p_order -> 'shipping', '{}'::jsonb);
  v_email text := lower(trim(coalesce(v_shipping ->> 'email', '')));
  v_payment text := coalesce(p_order ->> 'paymentMethod', '');
  v_line jsonb;
  v_product public.pc_products;
  v_variant public.pc_product_variants;
  v_qty integer;
  v_pid text;
  v_image text;
  v_colour text;
  v_subtotal numeric(12, 2) := 0;
  v_delivery numeric(12, 2);
  v_order_id uuid := gen_random_uuid();
  v_items jsonb := '[]'::jsonb;
begin
  if jsonb_typeof(p_order -> 'lines') is distinct from 'array' or jsonb_array_length(p_order -> 'lines') = 0 then
    raise exception 'Your bag is empty.';
  end if;
  if jsonb_array_length(p_order -> 'lines') > 50 then
    raise exception 'Too many items in one order.';
  end if;
  if v_email !~* '^\S+@\S+\.\S+$' then
    raise exception 'Enter a valid email.';
  end if;
  if coalesce(trim(v_shipping ->> 'fullName'), '') = '' or coalesce(trim(v_shipping ->> 'addressLine1'), '') = ''
     or coalesce(trim(v_shipping ->> 'city'), '') = '' or coalesce(trim(v_shipping ->> 'phone'), '') = '' then
    raise exception 'Delivery details are incomplete.';
  end if;
  if v_payment not in ('cod', 'bank_transfer') then
    raise exception 'Choose cash on delivery or bank transfer.';
  end if;

  for v_line in select * from jsonb_array_elements(p_order -> 'lines') loop
    v_qty := coalesce((v_line ->> 'quantity')::integer, 0);
    if v_qty < 1 or v_qty > 20 then
      raise exception 'Invalid quantity.';
    end if;
    v_pid := coalesce(v_line ->> 'productId', '');
    v_product := null;
    if v_pid ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      select * into v_product from public.pc_products where id = v_pid::uuid and is_active;
    end if;
    if v_product.id is null then
      select * into v_product from public.pc_products where slug = coalesce(v_line ->> 'slug', '') and is_active;
    end if;
    if v_product.id is null then
      raise exception 'A product in your bag is no longer available.';
    end if;

    select * into v_variant from public.pc_product_variants
      where product_id = v_product.id and size = coalesce(v_line ->> 'size', '')
      for update;
    if v_variant.id is null then
      raise exception '% is not available in size %.', v_product.name, coalesce(v_line ->> 'size', '?');
    end if;
    if v_variant.stock < v_qty then
      raise exception 'Only % left of % in size %.', v_variant.stock, v_product.name, v_variant.size;
    end if;

    v_colour := coalesce(v_line ->> 'colour', '');
    if jsonb_array_length(v_product.colours) > 0
       and not exists (select 1 from jsonb_array_elements(v_product.colours) c where c ->> 'name' = v_colour) then
      v_colour := coalesce(v_product.colours -> 0 ->> 'name', '');
    end if;

    select url into v_image from public.pc_product_images
      where product_id = v_product.id order by sort_order, created_at limit 1;

    update public.pc_product_variants set stock = stock - v_qty where id = v_variant.id;

    v_subtotal := v_subtotal + v_product.price * v_qty;
    v_items := v_items || jsonb_build_object(
      'product_id', v_product.id, 'variant_id', v_variant.id, 'slug', v_product.slug, 'name', v_product.name,
      'image', coalesce(v_image, ''), 'colour', v_colour, 'size', v_variant.size,
      'unit_price', v_product.price, 'quantity', v_qty
    );
  end loop;

  -- Same rule as src/lib/format.ts: free delivery from LKR 15,000, otherwise LKR 450.
  v_delivery := case when v_subtotal >= 15000 then 0 else 450 end;

  insert into public.pc_orders (id, order_number, customer_id, email, shipping, payment_method, notes, subtotal, delivery_fee, total)
  values (
    v_order_id,
    'PC' || nextval('public.pc_order_number_seq')::text,
    v_uid,
    v_email,
    jsonb_build_object(
      'fullName', trim(v_shipping ->> 'fullName'),
      'email', v_email,
      'phone', trim(v_shipping ->> 'phone'),
      'addressLine1', trim(v_shipping ->> 'addressLine1'),
      'addressLine2', nullif(trim(coalesce(v_shipping ->> 'addressLine2', '')), ''),
      'city', trim(v_shipping ->> 'city'),
      'district', trim(coalesce(v_shipping ->> 'district', '')),
      'postalCode', nullif(trim(coalesce(v_shipping ->> 'postalCode', '')), '')
    ),
    v_payment,
    nullif(left(trim(coalesce(p_order ->> 'notes', '')), 1000), ''),
    v_subtotal,
    v_delivery,
    v_subtotal + v_delivery
  );

  insert into public.pc_order_items (order_id, product_id, variant_id, slug, name, image, colour, size, unit_price, quantity)
  select v_order_id, (x ->> 'product_id')::uuid, (x ->> 'variant_id')::uuid, x ->> 'slug', x ->> 'name', x ->> 'image',
         x ->> 'colour', x ->> 'size', (x ->> 'unit_price')::numeric, (x ->> 'quantity')::integer
  from jsonb_array_elements(v_items) x;

  return public.pc_order_json(v_order_id);
end;
$$;

-- Put stock back when an admin cancels an order (and take it again if un-cancelled).
create or replace function public.pc_orders_restock()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    update public.pc_product_variants v set stock = v.stock + i.quantity
      from public.pc_order_items i where i.order_id = new.id and i.variant_id = v.id;
  elsif old.status = 'cancelled' and new.status <> 'cancelled' then
    update public.pc_product_variants v set stock = greatest(0, v.stock - i.quantity)
      from public.pc_order_items i where i.order_id = new.id and i.variant_id = v.id;
  end if;
  return new;
end;
$$;
revoke all on function public.pc_orders_restock() from public, anon, authenticated;

drop trigger if exists pc_orders_restock on public.pc_orders;
create trigger pc_orders_restock after update of status on public.pc_orders
  for each row execute function public.pc_orders_restock();

revoke all on function public.pc_ensure_profile(text, text) from public, anon;
grant execute on function public.pc_ensure_profile(text, text) to authenticated;
revoke all on function public.pc_get_order(uuid) from public;
grant execute on function public.pc_get_order(uuid) to anon, authenticated;
revoke all on function public.pc_place_order(jsonb) from public;
grant execute on function public.pc_place_order(jsonb) to anon, authenticated;
revoke all on function public.pc_touch_updated_at() from public, anon, authenticated;
