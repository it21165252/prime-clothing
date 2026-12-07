-- Gallery images can belong to one of the product's colours (pc_products.colours[].name).
-- colour null = shared by every colour (all existing images). On the product page,
-- picking a colour shows that colour's images, or the shared ones if it has none.
-- The 4-image limit now applies per colour. The thumbnail stays one per product.

alter table public.pc_product_images add column if not exists colour text;

create index if not exists pc_product_images_colour_idx
  on public.pc_product_images (product_id, colour, sort_order);

create or replace function public.pc_product_images_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role = 'thumbnail' then
    new.colour := null;
  end if;
  if new.role = 'gallery' and (
    select count(*) from public.pc_product_images
    where product_id = new.product_id and role = 'gallery'
      and colour is not distinct from new.colour and id <> new.id
  ) >= 4 then
    raise exception 'A colour can have at most 4 product images.';
  end if;
  return new;
end;
$$;

revoke all on function public.pc_product_images_limit() from public, anon, authenticated;

drop trigger if exists pc_product_images_limit on public.pc_product_images;
create trigger pc_product_images_limit before insert or update of role, product_id, colour on public.pc_product_images
  for each row execute function public.pc_product_images_limit();
