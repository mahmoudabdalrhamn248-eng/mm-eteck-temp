import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';
import ThemeToggle from '../components/ThemeToggle';
import CourseCard from '../components/CourseCard';
import { supabase } from '../lib/supabase';

export default function CategoryPage() {
  const [params] = useSearchParams();
  const [category, setCategory] = useState(null);
  const [courses, setCourses] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      const id = params.get('id');
      const name = params.get('name');
      if (!id && !name) {
        setError('رابط القسم غير مكتمل.');
        return;
      }
      let query = supabase
        .from('categories')
        .select('id,name,icon,description,path_title,path_description,path_steps');
      query = id ? query.eq('id', id) : query.eq('name', name);
      const { data, error: categoryError } = await query.maybeSingle();
      if (categoryError || !data) {
        const fallback = (window.MMETECK_CATEGORY_CATALOG || [])
          .find((item) => item.id === id || item.name === name);
        if (!fallback) {
          setError('القسم غير موجود أو غير متاح.');
          return;
        }
        if (!active) return;
        setCategory(fallback);
        setCourses((window.MMETECK_COURSE_CATALOG || [])
          .filter((course) => course.category === fallback.name));
        return;
      }
      if (!active) return;
      setCategory(data);
      const { data: courseData } = await supabase
        .from('courses')
        .select('*')
        .eq('category', data.name)
        .eq('is_published', true)
        .order('created_at', { ascending: false });
      if (active) setCourses(courseData || []);
    }
    load().catch(() => setError('تعذر تحميل بيانات القسم.'));
    return () => {
      active = false;
    };
  }, [params]);

  if (error) {
    return (
      <>
        <SiteHeader /><ThemeToggle />
        <main className="container category-detail-page">
          <p className="course-error">{error}</p>
          <Link to="/" className="btn-primary">العودة للمنصة</Link>
        </main>
      </>
    );
  }

  if (!category) {
    return (
      <>
        <SiteHeader /><ThemeToggle />
        <main className="container category-detail-page">
          <p className="loading">جاري تحميل القسم...</p>
        </main>
      </>
    );
  }

  return (
    <>
      <SiteHeader /><ThemeToggle />
      <main className="container category-detail-page">
        <p className="course-breadcrumb"><Link to="/#categories">الأقسام</Link> / {category.name}</p>
        <header className="category-detail-header">
          <span className="category-detail-icon">{category.icon || '📚'}</span>
          <div>
            <p className="category-detail-eyebrow">القسم</p>
            <h1>{category.name}</h1>
            <p>{category.description || ''}</p>
          </div>
        </header>
        <section className="section alt category-path-section">
          <div className="category-path-card">
            <p className="category-detail-eyebrow">المسار التعليمي</p>
            <h2>{category.path_title || 'المسار التعليمي'}</h2>
            <p>{category.path_description || ''}</p>
            <ol className="category-path-steps">
              {(category.path_steps || []).map((step) => <li key={step}>{step}</li>)}
            </ol>
          </div>
        </section>
        <section className="section category-courses-section">
          <h2 className="title">دورات قسم {category.name}</h2>
          <div className="grid courses">
            {courses.map((course, index) => <CourseCard key={course.id} course={course} index={index} />)}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
