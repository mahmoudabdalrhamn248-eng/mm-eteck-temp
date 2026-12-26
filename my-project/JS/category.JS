const categoryLoading = document.getElementById('categoryLoading');
const categoryError = document.getElementById('categoryError');
const categoryContent = document.getElementById('categoryContent');
const categoryCourseImages = [
  '../IMGS/1d99596d-9741-4450-a28f-26af4f25e69e.jpg',
  'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80'
];

function showCategoryError(message) {
  categoryLoading.hidden = true;
  categoryError.textContent = message;
  categoryError.hidden = false;
}

function renderCategory(category) {
  document.title = `${category.name} | MMETECK`;
  document.getElementById('categoryBreadcrumb').textContent = category.name;
  document.getElementById('categoryIcon').textContent = category.icon || '📚';
  document.getElementById('categoryName').textContent = category.name;
  document.getElementById('categoryDescription').textContent = category.description || '';
  document.getElementById('categoryPathTitle').textContent = category.path_title || 'المسار التعليمي';
  document.getElementById('categoryPathDescription').textContent = category.path_description || '';
  document.getElementById('categoryCoursesTitle').textContent = `دورات قسم ${category.name}`;

  const stepsList = document.getElementById('categoryPathSteps');
  stepsList.replaceChildren();
  (Array.isArray(category.path_steps) ? category.path_steps : []).forEach((step) => {
    const item = document.createElement('li');
    item.textContent = step;
    stepsList.append(item);
  });
  categoryContent.hidden = false;
  categoryLoading.hidden = true;
}

function renderCategoryCourses(courses) {
  const coursesGrid = document.getElementById('categoryCourses');
  coursesGrid.replaceChildren();
  if (!courses.length) {
    const emptyMessage = document.createElement('p');
    emptyMessage.className = 'loading';
    emptyMessage.textContent = 'لا توجد دورات منشورة في هذا القسم حالياً.';
    coursesGrid.append(emptyMessage);
    return;
  }

  courses.forEach((course, index) => {
    const isFree = course.is_free || Number(course.price) === 0;
    const article = document.createElement('article');
    article.className = 'course';
    const imageWrap = document.createElement('div');
    imageWrap.className = 'course-img';
    const image = document.createElement('img');
    image.src = categoryCourseImages[index % categoryCourseImages.length];
    image.alt = course.title;
    image.loading = 'lazy';
    try {
      const thumbnail = new URL(course.thumbnail_url);
      if (thumbnail.protocol === 'https:') image.src = thumbnail.href;
    } catch {
      // Use the built-in course image when an optional thumbnail URL is absent or invalid.
    }
    const badge = document.createElement('span');
    badge.className = `course-badge ${isFree ? 'free' : 'paid'}`;
    badge.textContent = isFree ? 'مجاني' : 'مدفوع';
    imageWrap.append(image, badge);

    const body = document.createElement('div');
    body.className = 'course-body';
    const title = document.createElement('h3');
    title.textContent = course.title;
    const description = document.createElement('p');
    description.textContent = course.description || '';
    const metadata = document.createElement('div');
    metadata.className = 'course-meta';
    const rating = Number(course.rating) > 0
      ? `⭐ ${Number(course.rating).toFixed(1)}`
      : 'جديد';
    const lessonCount = Number(course.lessons_count) > 0
      ? `${Number(course.lessons_count)} درس`
      : '0 درس';
    [rating, lessonCount, course.level || 'كل المستويات'].forEach((value) => {
      const item = document.createElement('span');
      item.textContent = value;
      metadata.append(item);
    });

    const footer = document.createElement('div');
    footer.className = 'course-foot';
    const price = document.createElement('span');
    price.className = `price-now${isFree ? ' free' : ''}`;
    price.textContent = isFree ? 'مجاني' : `${Number(course.price).toLocaleString('ar-EG')} جنيه`;
    const link = document.createElement('a');
    link.className = 'btn-primary';
    link.href = `course.html?id=${encodeURIComponent(course.id)}`;
    link.textContent = 'ابدأ الآن';
    footer.append(price, link);
    body.append(title, description, metadata, footer);
    article.append(imageWrap, body);
    coursesGrid.append(article);
  });
}

async function loadCategoryPage() {
  const params = new URLSearchParams(window.location.search);
  const categoryId = params.get('id');
  const categoryName = params.get('name');
  if (!categoryId && !categoryName) {
    showCategoryError('رابط القسم غير مكتمل. ارجع للأقسام واختر قسماً.');
    return;
  }

  let category;
  let courses;
  if (!window.supabaseClient) {
    category = (window.MMETECK_CATEGORY_CATALOG || []).find((item) =>
      item.id === categoryId || item.name === categoryName
    );
    if (!category) {
      showCategoryError('القسم غير موجود.');
      return;
    }
    courses = (window.MMETECK_COURSE_CATALOG || [])
      .filter((course) => course.category === category.name);
  } else {
    let categoryQuery = window.supabaseClient
      .from('categories')
      .select('id,name,icon,description,path_title,path_description,path_steps');
    categoryQuery = categoryId
      ? categoryQuery.eq('id', categoryId)
      : categoryQuery.eq('name', categoryName);
    const { data, error } = await categoryQuery.maybeSingle();
    if (error) {
      console.error('MMETECK: تعذر تحميل بيانات القسم', error);
      showCategoryError('تعذر تحميل بيانات القسم. تأكد من إعداد الأقسام ثم حاول مرة أخرى.');
      return;
    }
    if (!data) {
      showCategoryError('القسم غير موجود أو غير متاح.');
      return;
    }
    category = data;
    renderCategory(category);

    const { data: courseData, error: coursesError } = await window.supabaseClient
      .from('courses')
      .select('*')
      .eq('category', category.name)
      .eq('is_published', true)
      .order('created_at', { ascending: false });
    if (coursesError) {
      console.error('MMETECK: تعذر تحميل دورات القسم', coursesError);
      renderCategoryCourses([]);
      document.getElementById('categoryCourses').firstElementChild.textContent =
        'تعذر تحميل دورات القسم. حاول تحديث الصفحة.';
      return;
    }
    courses = courseData || [];
  }

  renderCategory(category);
  renderCategoryCourses(courses || []);
}

loadCategoryPage();
