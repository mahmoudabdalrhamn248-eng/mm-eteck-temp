import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import SiteHeader from '../components/SiteHeader';
import ThemeToggle from '../components/ThemeToggle';
import { getCurrentUser, supabase } from '../lib/supabase';
import { getCourseImage, handleCourseImageError } from '../lib/course-images';

function videoId(value) {
  const text = String(value || '').trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(text)) return text;
  try {
    const url = new URL(text);
    if (url.hostname === 'youtu.be') return url.pathname.split('/').filter(Boolean)[0] || '';
    return url.searchParams.get('v') || url.pathname.match(/\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})/)?.[1] || '';
  } catch {
    return '';
  }
}

export default function CoursePage() {
  const [params] = useSearchParams();
  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');
  const [activeLesson, setActiveLesson] = useState(null);
  const playerRef = useRef(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const id = params.get('id');
      if (!id) {
        setError('رابط الدورة غير مكتمل.');
        return;
      }
      const currentUser = await getCurrentUser();
      if (!active) return;
      setUser(currentUser);
      const { data, error: courseError } = await supabase
        .from('courses')
        .select('*')
        .eq('id', id)
        .eq('is_published', true)
        .maybeSingle();
      if (courseError || !data) {
        const demo = (window.MMETECK_COURSE_CATALOG || []).find((item) => item.id === id);
        if (demo) setCourse(demo);
        else setError('الدورة غير موجودة أو غير منشورة.');
        return;
      }
      setCourse(data);
      if (currentUser) {
        const { data: lessonData } = await supabase
          .from('course_lessons')
          .select('title,description,youtube_video_id,position')
          .eq('course_id', data.id)
          .order('position');
        if (active) setLessons(lessonData || []);
      }
    }
    load().catch(() => setError('تعذر تحميل تفاصيل الدورة.'));
    return () => {
      active = false;
    };
  }, [params]);

  function playLesson(lesson) {
    setActiveLesson(lesson);
    const id = videoId(lesson.youtube_video_id);
    if (playerRef.current && id) {
      playerRef.current.src = `https://www.youtube.com/embed/${id}?rel=0&controls=1&playsinline=1&autoplay=1`;
      playerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

  }

  if (error) {
    return (
      <>
        <SiteHeader /><ThemeToggle />
        <main className="container course-detail-page"><p className="course-error">{error}</p></main>
      </>
    );
  }
  if (!course) {
    return (
      <>
        <SiteHeader /><ThemeToggle />
        <main className="container course-detail-page"><p className="loading">جاري تحميل تفاصيل الدورة...</p></main>
      </>
    );
  }

  const free = course.is_free || Number(course.price) === 0;
  const loginReturn = `/login?returnTo=${encodeURIComponent(`/course?id=${course.id}`)}`;

  return (
    <>
      <SiteHeader /><ThemeToggle />
      <main className="course-detail-page container">
        <p className="course-breadcrumb"><Link to="/#courses">الدورات</Link> / {course.title}</p>
        <article className="course-detail-card">
          <div className="course-detail-image-wrap">
            <img
              className="course-detail-image"
              src={getCourseImage(course)}
              alt={course.title}
              onError={handleCourseImageError}
            />
          </div>
          <div className="course-detail-content">
            <span className="badge">{free ? 'دورة مجانية' : 'دورة مدفوعة'}</span>
            <h1>{course.title}</h1>
            <p className="course-detail-description">{course.description || ''}</p>
            <div className="course-facts">
              <div className="course-fact"><span>المجال</span><strong>{course.category}</strong></div>
              <div className="course-fact"><span>التقييم</span><strong>{Number(course.rating) > 0 ? `⭐ ${course.rating}` : 'جديد'}</strong></div>
              <div className="course-fact"><span>عدد الدروس</span><strong>{course.lessons_count || 0}</strong></div>
              <div className="course-fact"><span>المستوى</span><strong>{course.level || 'كل المستويات'}</strong></div>
            </div>
            <div className="course-detail-action">
              <strong className="course-detail-price">{free ? 'مجاني' : `${course.price} جنيه`}</strong>
              {user ? <a className="btn-primary" href="#courseContent">شاهد فيديوهات الدورة</a> : <Link className="btn-primary" to={loginReturn}>سجّل دخولك للبدء</Link>}
            </div>
          </div>
        </article>

        <section id="courseContent" className="course-video-content">
          <h2>فيديوهات الدورة</h2>
          {!user ? (
            <div className="course-access-gate">
              <p>سجّل دخولك لمشاهدة محاضرات الدورة.</p>
              <Link className="btn-primary" to={loginReturn}>تسجيل الدخول للمتابعة</Link>
            </div>
          ) : (
            <>
              {lessons.length === 0 && (
                <p className="loading">لا توجد دروس مضافة لهذه الدورة حالياً.</p>
              )}
              <div className="course-learning-layout">
                <div className="course-player-column">
                  <div className="course-player-wrap" hidden={!activeLesson}>
                    <div className="course-embed-wrap">
                      <iframe
                        ref={playerRef}
                        title="مشغل فيديو الدورة"
                        src={activeLesson ? `https://www.youtube.com/embed/${videoId(activeLesson.youtube_video_id)}?rel=0&controls=1` : ''}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  </div>
                  {activeLesson && (
                    <div className="course-active-lesson">
                      <span>الفيديو الحالي</span>
                      <h3>{activeLesson.title}</h3>
                      {activeLesson.description && <p>{activeLesson.description}</p>}
                    </div>
                  )}
                </div>

                {lessons.length > 0 && (
                  <div className="course-lesson-sidebar">
                    <div className="course-lesson-sidebar-heading">
                      <h3>قائمة الدروس</h3>
                      <span>{lessons.length} درس</span>
                    </div>
                    <ol className="course-lesson-card-list">
                      {lessons.map((lesson, index) => (
                        <li key={lesson.position}>
                          <button
                            type="button"
                            className={activeLesson?.position === lesson.position ? 'active' : ''}
                            aria-current={activeLesson?.position === lesson.position ? 'true' : undefined}
                            onClick={() => playLesson(lesson)}
                          >
                            <span className="course-lesson-number">{index + 1}</span>
                            <span className="course-lesson-card-copy">
                              <strong>{lesson.title}</strong>
                              {lesson.description && <small>{lesson.description}</small>}
                            </span>
                            <span className="course-lesson-play" aria-hidden="true">▶</span>
                          </button>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </main>
    </>
  );
}
