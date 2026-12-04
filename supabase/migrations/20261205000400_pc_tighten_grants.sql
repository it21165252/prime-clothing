-- Defence in depth: this project grants every privilege on new public tables
-- to anon and authenticated by default. RLS already blocks writes, but drop
-- the privileges the storefront never needs (pc_ tables only).
revoke insert, update, delete, truncate, references, trigger on
  public.pc_admins, public.pc_categories, public.pc_products, public.pc_product_images,
  public.pc_product_variants, public.pc_profiles, public.pc_orders, public.pc_order_items
  from anon;
revoke select on public.pc_admins, public.pc_profiles, public.pc_orders, public.pc_order_items from anon;
revoke update, delete, truncate, references, trigger, select on public.pc_newsletter_subscribers from anon;
revoke truncate, references, trigger on
  public.pc_admins, public.pc_categories, public.pc_products, public.pc_product_images,
  public.pc_product_variants, public.pc_profiles, public.pc_orders, public.pc_order_items,
  public.pc_newsletter_subscribers
  from authenticated;
-- Orders and their lines are only ever created by pc_place_order().
revoke insert on public.pc_orders, public.pc_order_items from authenticated;
revoke delete on public.pc_profiles from authenticated;
revoke update on public.pc_newsletter_subscribers from authenticated;
revoke all on sequence public.pc_order_number_seq from anon, authenticated;
