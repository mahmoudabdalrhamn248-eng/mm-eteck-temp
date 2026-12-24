// MMETECK - الصفحة الرئيسية

const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

// حماية: أي نص جاي من قاعدة البيانات يتعرض كنص مش كود
function esc(text) {
  const div = document.createElement('div');
  div.textContent = text ?? '';
  return div.innerHTML;
}

window.setupUserSessionControls({
  loginLinks: [$('#loginNavLink'), $('#signupNavLink')],
  logoutButton: $('#userLogoutBtn'),
  statusElement: $('#authActionMessage'),
  redirectTo: 'login.html'
});

// قائمة الموبايل
$('#menuBtn').addEventListener('click', () => {
  $('#nav').classList.toggle('open');
});
$$('#nav a').forEach(a => a.addEventListener('click', () => {
  $('#nav').classList.remove('open');
}));

async function addAdminDashboardLink() {
  try {
    if (await window.isAdmin()) {
      const link = document.createElement('a');
      link.href = 'dashboard.html';
      link.textContent = 'لوحة الإدارة';
      $('#nav').append(link);
      link.addEventListener('click', () => $('#nav').classList.remove('open'));
    }
  } catch (error) {
    console.error('MMETECK: تعذر التحقق من صلاحية عرض لوحة الإدارة', error);
  }
}
addAdminDashboardLink();

const backToTop = $('#backToTop');
function updateBackToTop() {
  backToTop.classList.toggle('visible', window.scrollY > 400);
}
window.addEventListener('scroll', updateBackToTop, { passive: true });
backToTop.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});
updateBackToTop();

// عداد العرض: بيخلص آخر اليوم
function tickCountdown() {
  const now = new Date();
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  let diff = Math.max(0, Math.floor((end - now) / 1000));
  const h = String(Math.floor(diff / 3600)).padStart(2, '0');
  const m = String(Math.floor(diff % 3600 / 60)).padStart(2, '0');
  const s = String(diff % 60).padStart(2, '0');
  $('#countdown').textContent = `${h}:${m}:${s}`;
}
tickCountdown();
setInterval(tickCountdown, 1000);

// الفئات
const categories = [
  {
    icon: '💻', name: 'البرمجة', count: 'دورات في لغات وتطوير الويب',
    pathTitle: 'مسار مطور الويب الكامل',
    pathDescription: 'ابدأ بأساسيات التفكير البرمجي وابنِ مهاراتك خطوة بخطوة حتى تنشر مشروع ويب متكامل.',
    pathSteps: ['أساسيات البرمجة والتفكير المنطقي', 'HTML وCSS لبناء واجهات الويب', 'JavaScript والتفاعل مع المستخدم', 'مشروع ويب متكامل ونشره']
  },
  {
    icon: '🤖', name: 'الذكاء الاصطناعي', count: 'تعلم آلي وتحليل بيانات',
    pathTitle: 'مسار الذكاء الاصطناعي',
    pathDescription: 'تعلّم التعامل مع البيانات وبناء نماذج تعلم آلي بمشروعات تطبيقية.',
    pathSteps: ['أساسيات Python', 'تحليل البيانات ومبادئ الإحصاء', 'مفاهيم التعلم الآلي', 'تطبيق نموذج على مشروع عملي']
  },
  {
    icon: '🎨', name: 'UI/UX', count: 'تصميم واجهات وتجربة مستخدم',
    pathTitle: 'مسار مصمم UI/UX',
    pathDescription: 'انتقل من فهم احتياجات المستخدم إلى تصميم واجهات واختبارها وتجهيز ملف أعمال.',
    pathSteps: ['أساسيات تجربة المستخدم والبحث', 'بناء خرائط الرحلة والـ wireframes', 'تصميم واجهات باستخدام Figma', 'اختبار نموذج وتجهيز ملف الأعمال']
  },
  {
    icon: '🛡️', name: 'الأمن السيبراني', count: 'حماية واختبار اختراق',
    pathTitle: 'مسار أساسيات الأمن السيبراني',
    pathDescription: 'ابدأ بأساسيات الشبكات والأنظمة ثم تعلّم ممارسات الحماية والدفاع في بيئات تدريبية آمنة.',
    pathSteps: ['أساسيات الشبكات وأنظمة التشغيل', 'مبادئ أمن المعلومات وإدارة المخاطر', 'مراقبة الأنظمة والاستجابة للحوادث', 'مشروع تطبيقي لتقييم وتحسين الحماية']
  },
  {
    icon: '☁️', name: 'الحوسبة السحابية', count: 'سيرفرات ونشر التطبيقات',
    pathTitle: 'مسار الحوسبة السحابية',
    pathDescription: 'تعلّم تجهيز التطبيقات ونشرها وإدارتها ومراقبتها على الخدمات السحابية.',
    pathSteps: ['أساسيات Linux والشبكات', 'مفاهيم وخدمات الحوسبة السحابية', 'نشر التطبيقات وإدارة الحاويات', 'المراقبة والنسخ الاحتياطي لمشروع سحابي']
  },
  {
    icon: '🗄️', name: 'قواعد البيانات', count: 'SQL وإدارة البيانات',
    pathTitle: 'مسار قواعد البيانات',
    pathDescription: 'من كتابة استعلامات SQL إلى تصميم قاعدة بيانات آمنة وفعالة لتطبيق حقيقي.',
    pathSteps: ['مبادئ البيانات والجداول والعلاقات', 'SQL للاستعلام والإضافة والتحديث', 'تصميم قواعد البيانات وتحسينها', 'ربط قاعدة البيانات بتطبيق عملي']
  },
  {
    icon: '📱', name: 'تطبيقات الموبايل', count: 'أندرويد وآيفون',
    pathTitle: 'مسار تطوير تطبيقات الموبايل',
    pathDescription: 'صمّم تطبيقاً متكاملاً يبدأ من الواجهة وينتهي بتجهيزه للاختبار والنشر.',
    pathSteps: ['أساسيات Dart وFlutter', 'بناء الشاشات والتنقل بينها', 'التعامل مع البيانات وواجهات API', 'اختبار التطبيق وتجهيزه للنشر']
  },
  {
    icon: '📈', name: 'التسويق الرقمي', count: 'إعلانات وسوشيال ميديا',
    pathTitle: 'مسار التسويق الرقمي',
    pathDescription: 'خطط لحملات رقمية مبنية على الجمهور والمحتوى وقراءة النتائج.',
    pathSteps: ['أساسيات التسويق وتحديد الجمهور', 'إنشاء المحتوى وإدارة القنوات', 'إعداد الحملات الإعلانية', 'قياس النتائج وتحسين الحملة']
  }
];
$('#catsGrid').innerHTML = categories.map(c => `
  <div class="cat" data-cat="${esc(c.name)}">
    <span>${c.icon}</span>
    <h3>${esc(c.name)}</h3>
    <p>${esc(c.count)}</p>
  </div>`).join('');

// المسارات
$('#pathsGrid').innerHTML = categories.map(p => `
  <div class="path">
    <h3>${esc(p.pathTitle)}</h3>
    <p>${esc(p.pathDescription)}</p>
    <div class="steps">${p.pathSteps.length} مراحل تعليمية • ${esc(p.name)}</div>
  </div>`).join('');

function showCategoryPath(categoryName) {
  const category = categories.find(item => item.name === categoryName);
  if (!category) return;

  $('#categoryPathTitle').innerHTML = `المسار التعليمي في <span>${esc(category.name)}</span>`;
  $('#categoryPathCard').innerHTML = `
    <h3>${esc(category.pathTitle)}</h3>
    <p>${esc(category.pathDescription)}</p>
    <ol class="category-path-steps">
      ${category.pathSteps.map(step => `<li>${esc(step)}</li>`).join('')}
    </ol>
    <button class="btn-primary" id="viewPathCourses" type="button">اعرض كورسات المسار</button>`;
  $('#categoryPath').hidden = false;
  $('#viewPathCourses').addEventListener('click', () => {
    $('#courses').scrollIntoView({ behavior: 'smooth' });
  });
}

function hideCategoryPath() {
  $('#categoryPath').hidden = true;
}

const instructors = [
  { icon: '💻', name: 'فريق البرمجة', role: 'تطوير الويب وبناء المشاريع العملية' },
  { icon: '🎨', name: 'فريق التصميم', role: 'تجربة المستخدم وتصميم الواجهات' },
  { icon: '🤖', name: 'فريق الذكاء الاصطناعي', role: 'Python وتحليل البيانات وتطبيقات الذكاء الاصطناعي' }
];
$('#instructorsGrid').innerHTML = instructors.map(i => `
  <div class="instructor">
    <div class="instructor-avatar" aria-hidden="true">${i.icon}</div>
    <h3>${esc(i.name)}</h3>
    <p>${esc(i.role)}</p>
    <span class="instructor-focus">مسارات عملية حسب المجال</span>
  </div>`).join('');

// الأسئلة الشائعة
const faqs = [
  { q: 'هل فيه دورات مجانية فعلاً؟', a: 'أيوه، فيه دورات مجانية بالكامل وتقدر تبدأها بمجرد إنشاء حساب، من غير كارت.' },
  { q: 'إزاي أدفع في الدورات المدفوعة؟', a: 'الدفع بالكارت البنكي من داخل الموقع، وبعد نجاح الدفع الكورس بيفتح عندك على طول.' },
  { q: 'هل هاخد شهادة بعد ما أخلص؟', a: 'أيوه، شهادة إتمام برقم تحقق وQR بعد إنهاء الدورة واجتياز الاختبارات.' },
  { q: 'أقدر أسترجع فلوسي؟', a: 'تقدر تطلب استرجاع كامل خلال 14 يوم من الشراء لو المحتوى معجبكش.' },
  { q: 'المحاضرات لايف ولا مسجلة؟', a: 'الاتنين، الدروس مسجلة تشوفها في أي وقت، وفيه جلسات مباشرة للأسئلة والمتابعة.' }
];
$('#faqList').innerHTML = faqs.map(f => `
  <div class="faq-item">
    <button class="faq-q">${esc(f.q)}<span>＋</span></button>
    <div class="faq-a">${esc(f.a)}</div>
  </div>`).join('');
$$('.faq-q').forEach(btn => btn.addEventListener('click', () => {
  const item = btn.parentElement;
  const wasOpen = item.classList.contains('open');
  $$('.faq-item').forEach(i => i.classList.remove('open'));
  if (!wasOpen) item.classList.add('open');
}));

// الكورسات
let allCourses = [];
let activeFilter = 'all';
let searchText = '';
const courseImages = [
  'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80'
];

function isCourseFree(course) {
  return course.is_free || Number(course.price) === 0;
}

function updatePricingVisibility() {
  const allCoursesAreFree = allCourses.length > 0 && allCourses.every(isCourseFree);
  $('#pricing').classList.toggle('hidden', allCoursesAreFree);
  $$('a[href="#pricing"]').forEach((link) => {
    link.classList.toggle('hidden', allCoursesAreFree);
  });
}

function courseCard(c, index) {
  const free = isCourseFree(c);
  const rating = Number(c.rating) > 0 ? `⭐ ${Number(c.rating).toFixed(1)}` : 'جديد';
  const price = free
    ? '<span class="price-now free">مجاني</span>'
    : `<span class="price-now">${Number(c.price).toLocaleString('ar-EG')} جنيه</span>`;
  let imageUrl = courseImages[index % courseImages.length];
  try {
    const thumbnailUrl = new URL(c.thumbnail_url);
    if (thumbnailUrl.protocol === 'https:') imageUrl = thumbnailUrl.href;
  } catch {
    // Use the built-in course image when an optional thumbnail URL is absent or invalid.
  }
  const lessonLabel = Number(c.lessons_count) > 0
    ? `${Number(c.lessons_count)} درس`
    : c.youtube_playlist_id ? 'قائمة تشغيل' : '0 درس';
  const img = `<img src="${esc(imageUrl)}" alt="${esc(c.title)}" loading="lazy">`;
  return `
  <article class="course">
    <div class="course-img">
      ${img}
      <span class="course-badge ${free ? 'free' : 'paid'}">${free ? 'مجاني' : 'مدفوع'}</span>
    </div>
    <div class="course-body">
      <h3>${esc(c.title)}</h3>
      <p>${esc(c.description || '')}</p>
      <div class="course-meta">
        <span>${esc(rating)}</span>
        <span>${esc(c.category || 'دورات عامة')}</span>
        <span>🎬 ${esc(lessonLabel)}</span>
        <span>📊 ${esc(c.level || 'كل المستويات')}</span>
      </div>
      <div class="course-foot">
        <div>${price}</div>
        <a class="btn-primary" href="course.html?id=${encodeURIComponent(c.id)}">ابدأ الآن</a>
      </div>
    </div>
  </article>`;
}

function renderCourses() {
  updatePricingVisibility();
  const list = allCourses.filter(c => {
    const free = isCourseFree(c);
    const matchFilter =
      activeFilter === 'all' ||
      (activeFilter === 'free' && free) ||
      (activeFilter === 'paid' && !free);
    const matchSearch =
      !searchText ||
      (c.title + ' ' + (c.description || '') + ' ' + (c.category || '')).toLowerCase()
        .includes(searchText.toLowerCase());
    return matchFilter && matchSearch;
  });
  $('#coursesGrid').innerHTML = list.length
    ? list.map((course, index) => courseCard(course, index)).join('')
    : '<p class="loading">لا توجد دورات مطابقة لبحثك حالياً</p>';
}

async function loadCourses() {
  // لو Supabase لسه متوصلش، نعرض بيانات تجريبية عشان تشوف الشكل
  if (!window.supabaseClient) {
    allCourses = window.MMETECK_COURSE_CATALOG;
    renderCourses();
    return;
  }
  const { data, error } = await window.supabaseClient
    .from('courses')
    .select('*')
    .eq('is_published', true)
    .order('created_at', { ascending: false });
  if (error) {
    $('#coursesGrid').innerHTML = '<p class="loading">حصلت مشكلة في تحميل الدورات، حدّث الصفحة</p>';
    return;
  }
  allCourses = data || [];
  renderCourses();
}
loadCourses();

// فلاتر مجاني ومدفوع
$$('.filter').forEach(btn => btn.addEventListener('click', () => {
  $$('.filter').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  activeFilter = btn.dataset.filter;
  renderCourses();
}));

// البحث
$('#searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  hideCategoryPath();
  searchText = $('#searchInput').value.trim();
  renderCourses();
  $('#courses').scrollIntoView({ behavior: 'smooth' });
});
$$('.tags button').forEach(btn => btn.addEventListener('click', () => {
  hideCategoryPath();
  searchText = btn.dataset.search;
  $('#searchInput').value = searchText;
  renderCourses();
  $('#courses').scrollIntoView({ behavior: 'smooth' });
}));
$$('.cat').forEach(cat => cat.addEventListener('click', () => {
  searchText = cat.dataset.cat;
  $('#searchInput').value = searchText;
  renderCourses();
  showCategoryPath(searchText);
  $('#categoryPath').scrollIntoView({ behavior: 'smooth' });
}));

// النشرة البريدية
$('#newsletterForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = e.target.querySelector('input').value.trim().toLowerCase();
  if (window.supabaseClient) {
    const { error } = await window.supabaseClient
      .from('newsletter').insert({ email });
    if (error) {
      $('#newsletterMsg').textContent = 'الإيميل ده مسجل قبل كده أو حصلت مشكلة';
      return;
    }
  }
  $('#newsletterMsg').textContent = 'تم الاشتراك بنجاح، أهلاً بيك في MMETECK ✅';
  e.target.reset();
});