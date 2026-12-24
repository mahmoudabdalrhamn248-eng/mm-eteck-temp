-- Run this once in the Supabase SQL Editor after schema.SQL.

begin;

grant select on table public.profiles to service_role;

create or replace function public.list_admins()
returns table (
  id uuid,
  email text,
  full_name text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not public.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  return query
    select p.id, u.email::text, p.full_name, p.created_at
    from public.profiles as p
    join auth.users as u on u.id = p.id
    where p.role = 'admin'
    order by p.created_at;
end;
$$;

revoke all on function public.list_admins() from public, anon, authenticated;
grant execute on function public.list_admins() to authenticated;

drop function if exists public.list_admin_users();

create function public.list_admin_users()
returns table (
  id uuid,
  email text,
  full_name text,
  created_at timestamptz,
  is_banned boolean
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not public.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  return query
    select p.id, u.email::text, p.full_name, p.created_at,
      (u.banned_until is not null and u.banned_until > now())
    from public.profiles as p
    join auth.users as u on u.id = p.id
    where p.role = 'student'
    order by p.created_at desc;
end;
$$;

revoke all on function public.list_admin_users() from public, anon, authenticated;
grant execute on function public.list_admin_users() to authenticated;

create or replace function public.add_admin_by_email(target_email text)
returns table (
  id uuid,
  email text,
  full_name text,
  already_admin boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized_email text := lower(btrim(target_email));
  target_user_id uuid;
  current_role text;
  was_already_admin boolean;
begin
  if (select auth.uid()) is null or not public.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  if normalized_email is null or normalized_email !~
    '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' then
    raise exception 'invalid_email' using errcode = '22023';
  end if;

  select u.id into target_user_id
  from auth.users as u
  where lower(u.email) = normalized_email
  for update;

  if not found then
    raise exception 'user_not_found' using errcode = 'P0002';
  end if;

  select p.role into current_role
  from public.profiles as p
  where p.id = target_user_id
  for update;

  if not found then
    raise exception 'profile_not_found' using errcode = 'P0002';
  end if;

  was_already_admin := current_role = 'admin';
  update public.profiles as p
  set role = 'admin'
  where p.id = target_user_id;

  return query
    select p.id, u.email::text, p.full_name, was_already_admin
    from public.profiles as p
    join auth.users as u on u.id = p.id
    where p.id = target_user_id;
end;
$$;

revoke all on function public.add_admin_by_email(text) from public, anon, authenticated;
grant execute on function public.add_admin_by_email(text) to authenticated;

commit;
