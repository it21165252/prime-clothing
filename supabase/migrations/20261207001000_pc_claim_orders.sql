-- Guests can save their orders to an account after checkout.
-- The browser that placed a guest order remembers its id (a random uuid only that
-- device knows). After sign-up or sign-in it calls pc_claim_orders with those ids.
-- An order is attached only if it is still a guest order and its email matches the
-- signed-in account's email, so knowing an email alone is not enough to take orders.

create or replace function public.pc_claim_orders(p_order_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_count integer;
begin
  if v_uid is null or p_order_ids is null or cardinality(p_order_ids) = 0 then
    return 0;
  end if;
  if cardinality(p_order_ids) > 50 then
    raise exception 'Too many orders.';
  end if;

  select lower(email) into v_email from auth.users where id = v_uid;
  if v_email is null then
    return 0;
  end if;

  update public.pc_orders
     set customer_id = v_uid
   where id = any(p_order_ids)
     and customer_id is null
     and lower(email) = v_email;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.pc_claim_orders(uuid[]) from public, anon;
grant execute on function public.pc_claim_orders(uuid[]) to authenticated;
