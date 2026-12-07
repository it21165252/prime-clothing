-- Product images get a role: one 'thumbnail' (listing cards, bag, orders) and up to
-- four 'gallery' images (product page: one large image with three below).
-- Existing images stay 'gallery'; the app uses the first gallery image as the
-- thumbnail until one is uploaded.

alter table public.pc_product_images add column if not exists role text not null default 'gallery';

alter table public.pc_product_images drop constraint if exists pc_product_images_role_chk;
alter table public.pc_product_images
  add constraint pc_product_images_role_chk check (role in ('thumbnail', 'gallery'));

create unique index if not exists pc_product_images_one_thumbnail_idx
  on public.pc_product_images (product_id) where role = 'thumbnail';

create or replace function public.pc_product_images_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role = 'gallery' and (
    select count(*) from public.pc_product_images
    where product_id = new.product_id and role = 'gallery' and id <> new.id
  ) >= 4 then
    raise exception 'A product can have at most 4 product images.';
  end if;
  return new;
end;
$$;

revoke all on function public.pc_product_images_limit() from public, anon, authenticated;

drop trigger if exists pc_product_images_limit on public.pc_product_images;
create trigger pc_product_images_limit before insert or update of role, product_id on public.pc_product_images
  for each row execute function public.pc_product_images_limit();

-- Orders snapshot the thumbnail when there is one.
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
      where product_id = v_product.id and size = coalesce(v_line ->> 'size', '');
    if v_variant.id is null or not v_variant.is_available then
      raise exception '% is not available in size %.', v_product.name, coalesce(v_line ->> 'size', '?');
    end if;

    v_colour := coalesce(v_line ->> 'colour', '');
    if jsonb_array_length(v_product.colours) > 0
       and not exists (select 1 from jsonb_array_elements(v_product.colours) c where c ->> 'name' = v_colour) then
      v_colour := coalesce(v_product.colours -> 0 ->> 'name', '');
    end if;

    select url into v_image from public.pc_product_images
      where product_id = v_product.id order by (role = 'thumbnail') desc, sort_order, created_at limit 1;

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
