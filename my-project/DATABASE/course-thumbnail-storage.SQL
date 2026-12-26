-- Run in Supabase to enable public course cover images with admin-only uploads.

begin;

insert into storage.buckets (
  id, name, public, file_size_limit, allowed_mime_types
) values (
  'course-thumbnails',
  'course-thumbnails',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Course thumbnails are publicly readable" on storage.objects;
create policy "Course thumbnails are publicly readable"
  on storage.objects for select to public
  using (bucket_id = 'course-thumbnails');

drop policy if exists "Admins can upload course thumbnails" on storage.objects;
create policy "Admins can upload course thumbnails"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'course-thumbnails'
    and (select public.is_admin())
  );

drop policy if exists "Admins can update course thumbnails" on storage.objects;
create policy "Admins can update course thumbnails"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'course-thumbnails'
    and (select public.is_admin())
  )
  with check (
    bucket_id = 'course-thumbnails'
    and (select public.is_admin())
  );

drop policy if exists "Admins can delete course thumbnails" on storage.objects;
create policy "Admins can delete course thumbnails"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'course-thumbnails'
    and (select public.is_admin())
  );

commit;
