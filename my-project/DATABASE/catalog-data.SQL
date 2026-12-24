-- Run this migration in the Supabase SQL Editor after schema.SQL.
-- It is safe to run again; seeded course IDs are stable.

begin;

alter table public.courses
  add column if not exists category text not null default 'البرمجة';

update public.courses
set category = case id
  when '00000000-0000-4000-8000-000000000001' then 'البرمجة'
  when '00000000-0000-4000-8000-000000000002' then 'البرمجة'
  when '00000000-0000-4000-8000-000000000003' then 'الذكاء الاصطناعي'
  else category
end
where id in (
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000003'
);

insert into public.courses (
  id, title, category, description, price, is_free, is_published,
  thumbnail_url, rating, lessons_count, level
) values
  (
    '00000000-0000-4000-8000-000000000004',
    'تصميم واجهات وتجربة المستخدم باستخدام Figma',
    'UI/UX',
    'تعلّم البحث عن احتياجات المستخدم، وبناء النماذج الأولية، وتصميم واجهات قابلة للاختبار.',
    599, false, true,
    'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80',
    0, 36, 'مبتدئ'
  ),
  (
    '00000000-0000-4000-8000-000000000005',
    'أساسيات الأمن السيبراني وحماية الأنظمة',
    'الأمن السيبراني',
    'افهم أساسيات الشبكات والتهديدات وممارسات الحماية والدفاع ضمن بيئات تدريبية آمنة.',
    749, false, true,
    'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80',
    0, 40, 'مبتدئ إلى متوسط'
  ),
  (
    '00000000-0000-4000-8000-000000000006',
    'الحوسبة السحابية ونشر التطبيقات',
    'الحوسبة السحابية',
    'تعلّم مبادئ Linux والشبكات، وانشر تطبيقاً سحابياً وتعرّف على مراقبته وإدارته.',
    799, false, true,
    'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80',
    0, 36, 'متوسط'
  ),
  (
    '00000000-0000-4000-8000-000000000007',
    'قواعد البيانات وSQL للمطورين',
    'قواعد البيانات',
    'صمّم الجداول والعلاقات، واكتب استعلامات SQL، واربط قاعدة بيانات بتطبيق عملي.',
    549, false, true,
    'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80',
    0, 32, 'مبتدئ'
  ),
  (
    '00000000-0000-4000-8000-000000000008',
    'تطوير تطبيقات الموبايل باستخدام Flutter',
    'تطبيقات الموبايل',
    'أنشئ تطبيقاً متعدد المنصات، وتعلّم التنقل بين الشاشات والتعامل مع البيانات وواجهات API.',
    699, false, true,
    'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80',
    0, 48, 'مبتدئ إلى متوسط'
  ),
  (
    '00000000-0000-4000-8000-000000000009',
    'التسويق الرقمي وصناعة المحتوى',
    'التسويق الرقمي',
    'خطط لمحتوى وحملات رقمية، وحدد الجمهور المناسب، وتعلّم قراءة مؤشرات الأداء وتحسينها.',
    499, false, true,
    'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80',
    0, 30, 'مبتدئ'
  )
on conflict (id) do nothing;

create index if not exists courses_category_published_idx
  on public.courses (category)
  where is_published;

commit;
