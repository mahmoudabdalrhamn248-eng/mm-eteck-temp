-- Run this migration after schema.SQL to add YouTube playlists and lessons.

begin;

alter table public.courses
  add column if not exists youtube_playlist_id text;

create table if not exists public.course_lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 2000),
  youtube_video_id text not null check (youtube_video_id ~ '^[A-Za-z0-9_-]{11}$'),
  position integer not null check (position > 0),
  created_at timestamptz not null default now(),
  unique (course_id, position)
);

alter table public.course_lessons
  add column if not exists description text not null default ''
  check (char_length(description) <= 2000);

create index if not exists course_lessons_course_position_idx
  on public.course_lessons (course_id, position);

alter table public.course_lessons enable row level security;

drop policy if exists "Published course lessons are visible" on public.course_lessons;
create policy "Published course lessons are visible"
  on public.course_lessons for select to authenticated
  using (
    exists (
      select 1
      from public.courses
      where courses.id = course_lessons.course_id
        and (courses.is_published or (select public.is_admin()))
    )
  );

drop policy if exists "Admins can manage course lessons" on public.course_lessons;
create policy "Admins can manage course lessons"
  on public.course_lessons for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

grant select on public.course_lessons to authenticated;
grant insert, update, delete on public.course_lessons to authenticated;
revoke select on public.course_lessons from anon;

commit;
