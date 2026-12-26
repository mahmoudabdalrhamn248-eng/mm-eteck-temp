const demoCourses = window.MMETECK_COURSE_CATALOG;

const courseImages = [
  'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1000&q=80'
];

function getYouTubeEmbedUrl(value) {
  const trimmed = String(value || '').trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) {
    return `https://www.youtube.com/embed/${trimmed}?rel=0`;
  }
  try {
    const url = new URL(trimmed);
    if (url.hostname === 'youtu.be') {
      const videoId = url.pathname.split('/').filter(Boolean)[0];
      if (/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
        return `https://www.youtube.com/embed/${videoId}?rel=0`;
      }
    }
    if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)) {
      const videoId = url.searchParams.get('v') ||
        url.pathname.match(/\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})/)?.[1];
      if (/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
        return `https://www.youtube.com/embed/${videoId}?rel=0`;
      }
    }
  } catch {
    return '';
  }
  return '';
}

async function setYouTubeVideo(videoUrl, title) {
  const playerWrap = document.getElementById('courseLessonPlayer');
  playerWrap.hidden = false;
  const player = document.getElementById('courseVideoPlayer');
  const embedUrl = getYouTubeEmbedUrl(videoUrl);
  if (!embedUrl) return;
  player.title = title;
  player.src = `${embedUrl}&controls=1&playsinline=1`;
  playerWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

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

async function renderCourseContent(course, lessons, authenticatedUser) {
  const content = document.getElementById('courseContent');
  const playlist = document.getElementById('coursePlaylist');
  const accessGate = document.getElementById('courseAccessGate');
  const accessMessage = document.getElementById('courseAccessMessage');
  const accessLogin = document.getElementById('courseAccessLogin');
  const playerWrap = document.getElementById('courseLessonPlayer');
  const player = document.getElementById('courseVideoPlayer');
  const lessonList = document.getElementById('courseLessonList');
  const startAction = document.getElementById('courseStartAction');
  playlist.replaceChildren();
  lessonList.replaceChildren();
  player.removeAttribute('src');
  playerWrap.hidden = true;
  accessGate.hidden = true;
  accessLogin.hidden = false;

  const validLessons = lessons.filter((lesson) =>
    getYouTubeEmbedUrl(lesson.youtube_url || lesson.youtube_video_id)
  );
  const hasContent = Boolean(
    course.youtube_playlist_id || Number(course.lessons_count) > 0 || validLessons.length
  );
  content.hidden = true;
  if (!hasContent) return;

  const loginUrl = new URL('login.html', window.location.href);
  loginUrl.searchParams.set(
    'returnTo',
    `${window.location.pathname}${window.location.search}`
  );
  accessLogin.href = `${loginUrl.pathname}${loginUrl.search}`;
  startAction.href = accessLogin.href;
  startAction.textContent = 'سجّل دخولك لمشاهدة المحاضرات';
  startAction.onclick = null;

  let user;
  try {
    if (authenticatedUser !== undefined) {
      user = authenticatedUser;
    } else {
      user = window.supabaseClient && window.getCurrentUser
        ? await window.getCurrentUser()
        : null;
    }
  } catch (error) {
    console.error('MMETECK: تعذر التحقق من تسجيل الدخول لمشاهدة المحاضرات', error);
    content.hidden = false;
    accessGate.hidden = false;
    accessMessage.textContent = 'تعذر التحقق من حالة الدخول. حدّث الصفحة وحاول مرة أخرى.';
    accessLogin.hidden = true;
    startAction.href = '#courseContent';
    startAction.textContent = 'تعذر التحقق من الدخول';
    startAction.onclick = null;
    return;
  }

  content.hidden = false;
  if (!user) {
    accessGate.hidden = false;
    return;
  }

  accessGate.hidden = true;
  accessLogin.hidden = true;
  renderAuthorizedCourseLessons();

  function renderAuthorizedCourseLessons() {
  lessons.forEach((lesson) => {
    const youtubeUrl = lesson.youtube_url || lesson.youtube_video_id;
    if (!getYouTubeEmbedUrl(youtubeUrl)) return;
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = lesson.title;
    button.addEventListener('click', () => {
      setYouTubeVideo(youtubeUrl, lesson.title);
      lessonList.querySelectorAll('button').forEach((candidate) => {
        candidate.removeAttribute('aria-current');
      });
      button.setAttribute('aria-current', 'true');
    });
    item.append(button);
    if (lesson.description?.trim()) {
      const description = document.createElement('p');
      description.className = 'course-lesson-description';
      description.textContent = lesson.description;
      item.append(description);
    }
    lessonList.append(item);
  });

    startAction.href = '#courseContent';
    startAction.textContent = 'شاهد فيديوهات الدورة';
    startAction.onclick = (event) => {
      event.preventDefault();
      content.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const firstLessonButton = lessonList.querySelector('button');
      if (firstLessonButton) firstLessonButton.click();
    };
  }
}

async function loadCourse() {
  const courseId = new URLSearchParams(window.location.search).get('id');
  if (!courseId) {
    showCourseError('رابط الدورة غير مكتمل. ارجع لقائمة الدورات واختر دورة.');
    return;
  }

  function renderDemoCourseIfAvailable() {
    const course = demoCourses.find(item => item.id === courseId);
    if (!course) return false;
    renderCourse(course);
    renderCourseContent(course, []);
    return true;
  }

  if (!window.supabaseClient) {
    if (!renderDemoCourseIfAvailable()) {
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
      if (!renderDemoCourseIfAvailable()) {
        showCourseError('تعذر تحميل تفاصيل الدورة. حاول تحديث الصفحة.');
      }
      return;
    }
    if (!data) {
      if (!renderDemoCourseIfAvailable()) {
        showCourseError('الدورة غير موجودة أو غير منشورة.');
      }
      return;
    }
    renderCourse(data);
    const user = await window.getCurrentUser();
    if (!user) {
      await renderCourseContent(data, [], user);
      return;
    }

    const { data: lessons, error: lessonsError } = await window.supabaseClient
      .from('course_lessons')
      .select('title,description,youtube_video_id,position')
      .eq('course_id', data.id)
      .order('position', { ascending: true });
    if (lessonsError) {
      console.error('MMETECK: تعذر تحميل فيديوهات الدورة', lessonsError);
      if (!renderDemoCourseIfAvailable()) {
        showCourseError('تعذر تحميل فيديوهات الدورة. تأكد من إعداد محتوى الدورات ثم حاول مرة أخرى.');
      }
      return;
    }
    if (lessons?.length) {
      await renderCourseContent(data, lessons, user);
    } else {
      await renderCourseContent(data, [], user);
    }
  } catch (error) {
    console.error('MMETECK: تعذر الاتصال لتحميل تفاصيل الدورة', error);
    if (!renderDemoCourseIfAvailable()) {
      showCourseError('تعذر الاتصال لتحميل تفاصيل الدورة. تحقق من الإنترنت وحاول مرة أخرى.');
    }
  }
}

loadCourse();

document.getElementById('courseSimplePlayButton').addEventListener('click', () => {
  const player = document.getElementById('courseVideoPlayer');
  if (!player.src) return;
  const separator = player.src.includes('?') ? '&' : '?';
  player.src =
    `${player.src}${separator}autoplay=1&mute=1`;
});
