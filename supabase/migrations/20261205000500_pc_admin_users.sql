-- Admin users page: list pc_profiles (with email from auth.users) and
-- grant or revoke pc_admins. Both functions are security definer, gated
-- by pc_is_admin(), and executable only by authenticated users.

create or replace function public.pc_list_profiles()
returns table (
  user_id uuid,
  email text,
  full_name text,
  phone text,
  created_at timestamptz,
  is_admin boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.user_id,
    u.email,
    p.full_name,
    p.phone,
    p.created_at,
    exists (select 1 from public.pc_admins a where a.user_id = p.user_id) as is_admin
  from public.pc_profiles p
  left join auth.users u on u.id = p.user_id
  where public.pc_is_admin()
  order by p.created_at desc;
$$;

revoke all on function public.pc_list_profiles() from public;
grant execute on function public.pc_list_profiles() to authenticated;

create or replace function public.pc_set_admin(p_user_id uuid, p_is_admin boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin_count integer;
begin
  if not public.pc_is_admin() then
    raise exception 'Only Prime Clothing admins can change admin access.';
  end if;
  if p_user_id is null then
    raise exception 'User is required.';
  end if;

  if p_is_admin then
    insert into public.pc_admins (user_id, note)
    values (p_user_id, 'granted in admin users')
    on conflict (user_id) do nothing;
    return;
  end if;

  if p_user_id = auth.uid() then
    raise exception 'You cannot remove your own admin access.';
  end if;

  select count(*) into v_admin_count from public.pc_admins;
  if v_admin_count <= 1 then
    raise exception 'At least one admin is required.';
  end if;

  delete from public.pc_admins where user_id = p_user_id;
end;
$$;

revoke all on function public.pc_set_admin(uuid, boolean) from public;
grant execute on function public.pc_set_admin(uuid, boolean) to authenticated;
