import { Link } from 'react-router-dom';

const COURSE_IMAGES = [
  'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80'
];

export default function CourseCard({ course, index = 0 }) {
  const free = course.is_free || Number(course.price) === 0;
  const image = course.thumbnail_url || COURSE_IMAGES[index % COURSE_IMAGES.length];
  const lessonLabel = Number(course.lessons_count) > 0
    ? `${course.lessons_count} درس`
    : '0 درس';

  return (
    <article className="course">
      <div className="course-img">
        <img src={image} alt={course.title} loading="lazy" />
        <span className={`course-badge ${free ? 'free' : 'paid'}`}>
          {free ? 'مجاني' : 'مدفوع'}
        </span>
      </div>
      <div className="course-body">
        <h3>{course.title}</h3>
        <p>{course.description || ''}</p>
        <div className="course-meta">
          <span>{Number(course.rating) > 0 ? `⭐ ${Number(course.rating).toFixed(1)}` : 'جديد'}</span>
          <span>{course.category || 'دورات عامة'}</span>
          <span>🎬 {lessonLabel}</span>
          <span>📊 {course.level || 'كل المستويات'}</span>
        </div>
        <div className="course-foot">
          <span className={`price-now ${free ? 'free' : ''}`}>
            {free ? 'مجاني' : `${Number(course.price).toLocaleString('ar-EG')} جنيه`}
          </span>
          <Link className="btn-primary" to={`/course?id=${encodeURIComponent(course.id)}`}>
            ابدأ الآن
          </Link>
        </div>
      </div>
    </article>
  );
}
