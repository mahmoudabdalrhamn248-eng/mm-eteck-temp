const demoCourses = window.MMETECK_COURSE_CATALOG;

const courseImages = [
  'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1000&q=80'
];

window.setupUserSessionControls({
  loginLinks: [document.getElementById('courseLoginLink')],
  logoutButton: document.getElementById('courseLogoutBtn'),
  statusElement: document.getElementById('courseAuthMessage'),
  redirectTo: 'login.html'
});

function getCourseImageUrl(thumbnailUrl, courseIndex) {
  try {
    const url = new URL(thumbnailUrl);
    if (url.protocol === 'https:') return url.href;
  } catch {
    // Fall back to the built-in image when there is no valid thumbnail URL.
  }
  return courseImages[(courseIndex < 0 ? 0 : courseIndex) % courseImages.length];
}

function showCourseError(message) {
  document.getElementById('courseLoading').hidden = true;
  const error = document.getElementById('courseError');
  error.textContent = message;
  error.hidden = false;
}

function renderCourse(course) {
  const isFree = course.is_free || Number(course.price) === 0;
  const courseIndex = demoCourses.findIndex(item => item.id === course.id);
  const imageUrl = getCourseImageUrl(course.thumbnail_url, courseIndex);

  document.title = `${course.title} | MMETECK`;
  document.getElementById('courseBreadcrumbTitle').textContent = course.title;
  const image = document.getElementById('courseImage');
  image.src = imageUrl;
  image.alt = course.title;
  document.getElementById('courseBadge').textContent = isFree ? 'دورة مجانية' : 'دورة مدفوعة';
  document.getElementById('courseTitle').textContent = course.title;
  document.getElementById('courseDescription').textContent =
    course.description || 'تفاصيل هذه الدورة ستتوفر قريباً.';
  document.getElementById('courseCategory').textContent = course.category || 'دورات عامة';
  document.getElementById('courseRating').textContent = Number(course.rating) > 0
    ? `⭐ ${Number(course.rating).toFixed(1)}`
    : 'جديد';
  document.getElementById('courseLessons').textContent = Number(course.lessons_count) > 0
    ? `${course.lessons_count} درس`
    : course.youtube_playlist_id ? 'قائمة تشغيل' : '0 درس';
  document.getElementById('courseLevel').textContent = course.level || 'كل المستويات';
  document.getElementById('coursePrice').textContent = isFree
    ? 'مجاني'
    : `${Number(course.price).toLocaleString('ar-EG')} جنيه`;
  document.getElementById('courseLoading').hidden = true;
  document.getElementById('courseDetails').hidden = false;
}

function renderCourseContent(course, lessons) {
  const content = document.getElementById('courseContent');
  const playlist = document.getElementById('coursePlaylist');
  const playerWrap = document.getElementById('courseLessonPlayer');
  const player = document.getElementById('courseVideoPlayer');
  const lessonList = document.getElementById('courseLessonList');
  const startAction = document.getElementById('courseStartAction');
  playlist.replaceChildren();
  lessonList.replaceChildren();
  player.removeAttribute('src');
  playerWrap.hidden = true;

  if (course.youtube_playlist_id) {
    const playlistFrame = document.createElement('iframe');
    playlistFrame.src =
      `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(course.youtube_playlist_id)}`;
    playlistFrame.title = `قائمة تشغيل ${course.title}`;
    playlistFrame.allow =
      'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    playlistFrame.referrerPolicy = 'strict-origin-when-cross-origin';
    playlistFrame.allowFullscreen = true;
    playlistFrame.loading = 'lazy';
    playlist.append(playlistFrame);
  }

  lessons.forEach((lesson) => {
    if (!/^[A-Za-z0-9_-]{11}$/.test(lesson.youtube_video_id)) return;
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = lesson.title;
    button.addEventListener('click', () => {
      player.src =
        `https://www.youtube-nocookie.com/embed/${encodeURIComponent(lesson.youtube_video_id)}`;
      player.title = lesson.title;
      playerWrap.hidden = false;
    });
    item.append(button);
    lessonList.append(item);
  });

  const hasContent = Boolean(course.youtube_playlist_id || lessonList.childElementCount);
  content.hidden = !hasContent;
  if (hasContent) {
    startAction.href = '#courseContent';
    startAction.textContent = 'شاهد فيديوهات الدورة';
  }
}

async function loadCourse() {
  const courseId = new URLSearchParams(window.location.search).get('id');
  if (!courseId) {
    showCourseError('رابط الدورة غير مكتمل. ارجع لقائمة الدورات واختر دورة.');
    return;
  }

  if (!window.supabaseClient) {
    const course = demoCourses.find(item => item.id === courseId);
    if (course) {
      renderCourse(course);
    } else {
      showCourseError('الدورة غير موجودة. ارجع لقائمة الدورات واختر دورة أخرى.');
    }
    return;
  }

  try {
    const { data, error } = await window.supabaseClient
      .from('courses')
      .select('*')
      .eq('id', courseId)
      .eq('is_published', true)
      .maybeSingle();

    if (error) {
      console.error('MMETECK: تعذر تحميل تفاصيل الدورة', error);
      showCourseError('تعذر تحميل تفاصيل الدورة. حاول تحديث الصفحة.');
      return;
    }
    if (!data) {
      showCourseError('الدورة غير موجودة أو غير منشورة.');
      return;
    }
    const { data: lessons, error: lessonsError } = await window.supabaseClient
      .from('course_lessons')
      .select('title,youtube_video_id,position')
      .eq('course_id', data.id)
      .order('position', { ascending: true });
    if (lessonsError) {
      console.error('MMETECK: تعذر تحميل فيديوهات الدورة', lessonsError);
      showCourseError('تعذر تحميل فيديوهات الدورة. تأكد من إعداد محتوى الدورات ثم حاول مرة أخرى.');
      return;
    }
    renderCourse(data);
    renderCourseContent(data, lessons || []);
  } catch (error) {
    console.error('MMETECK: تعذر الاتصال لتحميل تفاصيل الدورة', error);
    showCourseError('تعذر الاتصال لتحميل تفاصيل الدورة. تحقق من الإنترنت وحاول مرة أخرى.');
  }
}

loadCourse();
