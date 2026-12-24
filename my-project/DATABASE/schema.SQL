-- Run this file, then admin-tools.SQL, catalog-data.SQL, and course-content.SQL in Supabase SQL Editor.

grant usage on schema public to anon, authenticated;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null default 'student' check (role in ('student', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) between 1 and 200),
  category text not null default 'البرمجة',
  description text not null default '',
  price numeric(10, 2) not null default 0 check (price >= 0),
  is_free boolean not null default true,
  is_published boolean not null default false,
  thumbnail_url text,
  rating numeric(2, 1) not null default 4.9 check (rating between 0 and 5),
  lessons_count integer not null default 0 check (lessons_count >= 0),
  level text not null default 'كل المستويات',
  created_at timestamptz not null default now(),
  constraint courses_free_price_match check (is_free = (price = 0))
);

alter table public.courses
  add column if not exists category text not null default 'البرمجة';

create table if not exists public.newsletter (
  email text primary key check (
    email = lower(btrim(email))
    and email ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
  ),
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'student'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

insert into public.profiles (id, email, full_name, role)
select
  users.id,
  coalesce(users.email, ''),
  coalesce(users.raw_user_meta_data ->> 'full_name', ''),
  'student'
from auth.users as users
on conflict (id) do nothing;

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.newsletter enable row level security;

drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

drop policy if exists "Published courses are visible to everyone" on public.courses;
create policy "Published courses are visible to everyone"
  on public.courses for select to anon, authenticated
  using (is_published or (select public.is_admin()));

drop policy if exists "Admins can manage courses" on public.courses;
create policy "Admins can manage courses"
  on public.courses for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Anyone can subscribe to the newsletter" on public.newsletter;
create policy "Anyone can subscribe to the newsletter"
  on public.newsletter for insert to anon, authenticated
  with check (true);

grant select on public.profiles to authenticated;
grant select on public.courses to anon, authenticated;
grant insert, update, delete on public.courses to authenticated;
grant insert on public.newsletter to anon, authenticated;

insert into public.courses (
  id, title, category, description, price, is_free, is_published,
  thumbnail_url, rating, lessons_count, level
) values
  (
    '00000000-0000-4000-8000-000000000001',
    'أساسيات البرمجة من الصفر',
    'البرمجة',
    'ابدأ رحلتك في البرمجة خطوة بخطوة وبأسلوب عملي بسيط.',
    0, true, true,
    'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80',
    4.9, 24, 'مبتدئ'
  ),
  (
    '00000000-0000-4000-8000-000000000002',
    'تطوير مواقع الويب الكامل',
    'البرمجة',
    'ابنِ مواقع كاملة من الواجهة لحد قاعدة البيانات والنشر.',
    499, false, true,
    'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80',
    4.9, 86, 'متوسط'
  ),
  (
    '00000000-0000-4000-8000-000000000003',
    'مدخل إلى الذكاء الاصطناعي',
    'الذكاء الاصطناعي',
    'افهم الذكاء الاصطناعي وطبّق أول نموذج ليك بنفسك.',
    699, false, true,
    'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80',
    4.9, 54, 'كل المستويات'
  )
on conflict (id) do nothing;

-- Promote a trusted account manually in the SQL Editor when needed:
-- update public.profiles set role = 'admin' where email = 'admin@example.com';
