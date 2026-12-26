import { Link } from 'react-router-dom';
import { getCourseImage, handleCourseImageError } from '../lib/course-images';

export default function CourseCard({ course, index = 0 }) {
  const free = course.is_free || Number(course.price) === 0;
  const image = getCourseImage(course, index);
  const lessonLabel = Number(course.lessons_count) > 0
    ? `${course.lessons_count} درس`
    : '0 درس';

  return (
    <article className="course">
      <div className="course-img">
        <img src={image} alt={course.title} loading="lazy" onError={handleCourseImageError} />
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
