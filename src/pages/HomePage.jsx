import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';
import ThemeToggle from '../components/ThemeToggle';
import CourseCard from '../components/CourseCard';
import { supabase } from '../lib/supabase';

const FAQS = [
  { q: 'هل فيه دورات مجانية فعلاً؟', a: 'أيوه، فيه دورات مجانية بالكامل وتقدر تبدأها بمجرد إنشاء حساب، من غير كارت.' },
  { q: 'إزاي أدفع في الدورات المدفوعة؟', a: 'الدفع بالكارت البنكي من داخل الموقع، وبعد نجاح الدفع الكورس بيفتح عندك على طول.' },
  { q: 'هل هاخد شهادة بعد ما أخلص؟', a: 'أيوه، شهادة إتمام برقم تحقق وQR بعد إنهاء الدورة واجتياز الاختبارات.' },
  { q: 'أقدر أسترجع فلوسي؟', a: 'تقدر تطلب استرجاع كامل خلال 14 يوم من الشراء لو المحتوى معجبكش.' },
  { q: 'المحاضرات لايف ولا مسجلة؟', a: 'الاتنين، الدروس مسجلة تشوفها في أي وقت، وفيه جلسات مباشرة للأسئلة والمتابعة.' }
];

export default function HomePage() {
  const [categories, setCategories] = useState(
    () => window.MMETECK_CATEGORY_CATALOG || []
  );
  const [courses, setCourses] = useState(
    () => window.MMETECK_COURSE_CATALOG || []
  );
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [openFaq, setOpenFaq] = useState(null);
  const [countdown, setCountdown] = useState('--:--:--');

  useEffect(() => {
    let active = true;
    async function load() {
      const [categoryResult, courseResult] = await Promise.all([
        supabase.from('categories').select('id,name,icon,description').order('name'),
        supabase.from('courses').select('*').eq('is_published', true).order('created_at', { ascending: false })
      ]);
      if (!active) return;
      if (categoryResult.error || courseResult.error) {
        setCategories(window.MMETECK_CATEGORY_CATALOG || []);
        setCourses(window.MMETECK_COURSE_CATALOG || []);
        return;
      }
      setCategories(categoryResult.data || []);
      setCourses(courseResult.data || []);
    }
    load().catch(() => {
      setCategories(window.MMETECK_CATEGORY_CATALOG || []);
      setCourses(window.MMETECK_COURSE_CATALOG || []);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function tick() {
      const now = new Date();
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      const diff = Math.max(0, Math.floor((end - now) / 1000));
      const h = String(Math.floor(diff / 3600)).padStart(2, '0');
      const m = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
      const s = String(diff % 60).padStart(2, '0');
      setCountdown(`${h}:${m}:${s}`);
    }
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const visibleCourses = useMemo(() => courses.filter((course) => {
    const free = course.is_free || Number(course.price) === 0;
    const filterMatch = filter === 'all' || (filter === 'free' ? free : !free);
    const text = `${course.title} ${course.description || ''} ${course.category || ''}`.toLowerCase();
    return filterMatch && (!search || text.includes(search.toLowerCase()));
  }), [courses, filter, search]);

  function searchCourses(event) {
    event.preventDefault();
    document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <>
      <div className="topbar">
        <span>🔥 عرض محدود: خصم 50% على جميع الدورات المدفوعة</span>
        <span className="countdown">{countdown}</span>
        <a href="#courses">اشترك الآن</a>
      </div>
      <SiteHeader />
      <ThemeToggle />
      <section className="hero">
        <div className="container hero-flex">
          <div className="hero-text">
            <span className="badge">منصة تعليمية عربية متخصصة في التكنولوجيا</span>
            <h1>تعلّم، طوّر مهاراتك<br /><span>وابنِ مستقبلك</span></h1>
            <p>دورات عملية في أقسام تقنية متنوعة، مع مشاريع تطبيقية وشهادة معتمدة.</p>
            <form className="search" onSubmit={searchCourses}>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="ابحث عن دورة، مهارة أو مدرب..."
              />
              <button type="submit">ابحث</button>
            </form>
            <div className="tags">
              <span>شائع الآن:</span>
              {['برمجة', 'ذكاء اصطناعي', 'UI', 'أمن سيبراني'].map((tag) => (
                <button key={tag} type="button" onClick={() => setSearch(tag)}>{tag}</button>
              ))}
            </div>
            <div className="hero-stats">
              <div><strong>+25,000</strong><span>طالب</span></div>
              <div><strong>+120</strong><span>دورة تدريبية</span></div>
              <div><strong>4.9</strong><span>متوسط التقييم</span></div>
            </div>
          </div>
          <div className="hero-card">
            <h3>ابدأ أول درس مجاناً</h3>
            <p>من غير كارت ومن غير التزام، جرّب المنصة بنفسك.</p>
            <a href="#courses" className="btn-primary big">تصفح الدورات المجانية</a>
            <ul>
              <li>✓ وصول فوري بعد التسجيل</li>
              <li>✓ شهادة إتمام لكل دورة</li>
              <li>✓ مشاهدة من الموبايل والكمبيوتر</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section" id="categories">
        <div className="container">
          <h2 className="title">تصفح حسب <span>المجال</span></h2>
          <div className="grid cats">
            {categories.map((category) => (
              <Link
                key={category.id}
                className="cat"
                to={`/category?id=${encodeURIComponent(category.id)}&name=${encodeURIComponent(category.name)}`}
              >
                <span>{category.icon || '📚'}</span>
                <h3>{category.name}</h3>
                <p>{category.description || ''}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section alt" id="courses">
        <div className="container">
          <h2 className="title">الدورات <span>الأكثر طلباً</span></h2>
          <div className="filters">
            {[['all', 'الكل'], ['free', 'مجاني'], ['paid', 'مدفوع']].map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`filter ${filter === value ? 'active' : ''}`}
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="grid courses">
            {visibleCourses.map((course, index) => (
              <CourseCard key={course.id} course={course} index={index} />
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className="title">ليه تتعلم مع <span>MMETECK؟</span></h2>
          <div className="grid features">
            {[
              ['🎓', 'شهادة معتمدة', 'شهادة برقم تحقق وQR يقدر أي حد يتأكد منها.'],
              ['💻', 'مشاريع عملية', 'تطبيق عملي على مشاريع حقيقية مش شرح نظري بس.'],
              ['🔴', 'جلسات مباشرة', 'محاضرات لايف وأسئلة وأجوبة مع المدرب.'],
              ['🛡️', 'ضمان استرجاع', 'استرجاع كامل خلال 14 يوم لو المحتوى معجبكش.']
            ].map(([icon, title, text]) => (
              <div className="feature" key={title}>
                <span>{icon}</span><h3>{title}</h3><p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section alt" id="pricing">
        <div className="container">
          <h2 className="title">خطط <span>الاشتراك</span></h2>
          <div className="grid pricing">
            <div className="plan">
              <h3>المجانية</h3><p className="price">0 <small>جنيه</small></p>
              <ul><li>✓ الدورات المجانية</li><li>✓ شهادة إتمام</li><li>✓ مجتمع الطلاب</li></ul>
              <Link to="/login" className="btn-outline">ابدأ مجاناً</Link>
            </div>
            <div className="plan featured">
              <span className="plan-badge">الأكثر شيوعاً</span>
              <h3>الاحترافية</h3><p className="price">299 <small>جنيه / شهر</small></p>
              <ul><li>✓ كل الدورات المدفوعة</li><li>✓ الجلسات المباشرة</li><li>✓ مشاريع ومراجعة كود</li></ul>
              <Link to="/login" className="btn-primary">اشترك الآن</Link>
            </div>
            <div className="plan">
              <h3>الشركات</h3><p className="price">تواصل معنا</p>
              <ul><li>✓ حسابات للفريق</li><li>✓ تقارير متابعة</li><li>✓ مسارات مخصصة</li></ul>
              <a href="#footer" className="btn-outline">اطلب عرض سعر</a>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="faq">
        <div className="container narrow">
          <h2 className="title">الأسئلة <span>الشائعة</span></h2>
          {FAQS.map((faq, index) => (
            <div className={`faq-item ${openFaq === index ? 'open' : ''}`} key={faq.q}>
              <button className="faq-q" type="button" onClick={() => setOpenFaq(openFaq === index ? null : index)}>
                {faq.q}<span>{openFaq === index ? '−' : '＋'}</span>
              </button>
              <div className="faq-a">{faq.a}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="cta">
        <div className="container">
          <h2>جاهز تبدأ رحلتك التعليمية؟</h2>
          <p>سجل دلوقتي وابدأ أول درس مجاناً في دقائق.</p>
          <Link to="/login" className="btn-white">إنشاء حساب مجاني</Link>
        </div>
      </section>
      <SiteFooter />
    </>
  );
}
