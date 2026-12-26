-- Run after schema.SQL to add public categories and their learning paths.

begin;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(btrim(name)) between 1 and 100),
  icon text not null default '📚' check (char_length(btrim(icon)) between 1 and 32),
  description text not null default '' check (char_length(description) <= 1000),
  path_title text not null check (length(btrim(path_title)) between 1 and 200),
  path_description text not null default '' check (char_length(path_description) <= 2000),
  path_steps text[] not null default '{}'::text[] check (cardinality(path_steps) <= 30),
  created_at timestamptz not null default now()
);

update public.courses
set category = 'البرمجة'
where lower(btrim(category)) = 'programming';

alter table public.categories enable row level security;

drop policy if exists "Categories are visible to everyone" on public.categories;
create policy "Categories are visible to everyone"
  on public.categories for select to anon, authenticated
  using (true);

drop policy if exists "Admins can manage categories" on public.categories;
create policy "Admins can manage categories"
  on public.categories for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;
revoke insert, update, delete on public.categories from anon;

insert into public.categories (
  name, icon, description, path_title, path_description, path_steps
) values
  (
    'البرمجة', '💻', 'دورات في لغات البرمجة وتطوير الويب.',
    'مسار مطور الويب الكامل',
    'ابدأ بأساسيات التفكير البرمجي وابنِ مهاراتك خطوة بخطوة حتى تنشر مشروع ويب متكامل.',
    array['أساسيات البرمجة والتفكير المنطقي', 'HTML وCSS لبناء واجهات الويب', 'JavaScript والتفاعل مع المستخدم', 'مشروع ويب متكامل ونشره']
  ),
  (
    'الذكاء الاصطناعي', '🤖', 'تعلم آلي وتحليل بيانات.',
    'مسار الذكاء الاصطناعي',
    'تعلّم التعامل مع البيانات وبناء نماذج تعلم آلي بمشروعات تطبيقية.',
    array['أساسيات Python', 'تحليل البيانات ومبادئ الإحصاء', 'مفاهيم التعلم الآلي', 'تطبيق نموذج على مشروع عملي']
  ),
  (
    'UI/UX', '🎨', 'تصميم واجهات وتجربة مستخدم.',
    'مسار مصمم UI/UX',
    'انتقل من فهم احتياجات المستخدم إلى تصميم واجهات واختبارها وتجهيز ملف أعمال.',
    array['أساسيات تجربة المستخدم والبحث', 'بناء خرائط الرحلة والـ wireframes', 'تصميم واجهات باستخدام Figma', 'اختبار نموذج وتجهيز ملف الأعمال']
  ),
  (
    'الأمن السيبراني', '🛡️', 'حماية واختبار اختراق.',
    'مسار أساسيات الأمن السيبراني',
    'ابدأ بأساسيات الشبكات والأنظمة ثم تعلّم ممارسات الحماية والدفاع في بيئات تدريبية آمنة.',
    array['أساسيات الشبكات وأنظمة التشغيل', 'مبادئ أمن المعلومات وإدارة المخاطر', 'مراقبة الأنظمة والاستجابة للحوادث', 'مشروع تطبيقي لتقييم وتحسين الحماية']
  ),
  (
    'الحوسبة السحابية', '☁️', 'سيرفرات ونشر التطبيقات.',
    'مسار الحوسبة السحابية',
    'تعلّم تجهيز التطبيقات ونشرها وإدارتها ومراقبتها على الخدمات السحابية.',
    array['أساسيات Linux والشبكات', 'مفاهيم وخدمات الحوسبة السحابية', 'نشر التطبيقات وإدارة الحاويات', 'المراقبة والنسخ الاحتياطي لمشروع سحابي']
  ),
  (
    'قواعد البيانات', '🗄️', 'SQL وإدارة البيانات.',
    'مسار قواعد البيانات',
    'من كتابة استعلامات SQL إلى تصميم قاعدة بيانات آمنة وفعالة لتطبيق حقيقي.',
    array['مبادئ البيانات والجداول والعلاقات', 'SQL للاستعلام والإضافة والتحديث', 'تصميم قواعد البيانات وتحسينها', 'ربط قاعدة البيانات بتطبيق عملي']
  ),
  (
    'تطبيقات الموبايل', '📱', 'أندرويد وآيفون.',
    'مسار تطوير تطبيقات الموبايل',
    'صمّم تطبيقاً متكاملاً يبدأ من الواجهة وينتهي بتجهيزه للاختبار والنشر.',
    array['أساسيات Dart وFlutter', 'بناء الشاشات والتنقل بينها', 'التعامل مع البيانات وواجهات API', 'اختبار التطبيق وتجهيزه للنشر']
  ),
  (
    'التسويق الرقمي', '📈', 'إعلانات وسوشيال ميديا.',
    'مسار التسويق الرقمي',
    'خطط لحملات رقمية مبنية على الجمهور والمحتوى وقراءة النتائج.',
    array['أساسيات التسويق وتحديد الجمهور', 'إنشاء المحتوى وإدارة القنوات', 'إعداد الحملات الإعلانية', 'قياس النتائج وتحسين الحملة']
  )
on conflict (name) do nothing;

commit;
