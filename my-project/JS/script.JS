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

// الأقسام
let categories = [];

function renderCategories() {
  $('#catsGrid').innerHTML = categories.length
    ? categories.map((category) => `
      <a class="cat" href="category.html?id=${encodeURIComponent(category.id)}&amp;name=${encodeURIComponent(category.name)}">
        <span>${esc(category.icon || '📚')}</span>
        <h3>${esc(category.name)}</h3>
        <p>${esc(category.description || '')}</p>
      </a>`).join('')
    : '<p class="loading">لا توجد أقسام متاحة حالياً.</p>';
}

async function loadCategories() {
  if (!window.supabaseClient) {
    categories = window.MMETECK_CATEGORY_CATALOG || [];
    renderCategories();
    return;
  }

  const { data, error } = await window.supabaseClient
    .from('categories')
    .select('id,name,icon,description')
    .order('name', { ascending: true });
  if (error) {
    console.error('MMETECK: تعذر تحميل الأقسام', error);
    $('#catsGrid').innerHTML = '<p class="loading">تعذر تحميل الأقسام. حاول تحديث الصفحة.</p>';
    return;
  }

  categories = data || [];
  renderCategories();
}
loadCategories();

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
  searchText = $('#searchInput').value.trim();
  renderCourses();
  $('#courses').scrollIntoView({ behavior: 'smooth' });
});
$$('.tags button').forEach(btn => btn.addEventListener('click', () => {
  searchText = btn.dataset.search;
  $('#searchInput').value = searchText;
  renderCourses();
  $('#courses').scrollIntoView({ behavior: 'smooth' });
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