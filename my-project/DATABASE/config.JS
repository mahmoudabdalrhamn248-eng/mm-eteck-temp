// MMETECK - ربط Supabase
// حط Project URL و anon/public key من إعدادات Supabase هنا.
// شغّل schema.SQL في Supabase SQL Editor قبل توصيل المشروع.
const SUPABASE_URL = 'https://qzqxujdjytkevmxzpuxr.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_5dOi9YZKiuNhy_1MEQKbdw_JZZr6Wyy';

// المفتاح ده آمن يظهر في الموقع لأنه محمي بصلاحيات قاعدة البيانات
// اوعى تحط مفتاح service_role هنا أبداً، ده سري وبيفتح كل حاجة

if (
  SUPABASE_URL.includes('YOUR-PROJECT') ||
  SUPABASE_ANON_KEY.includes('YOUR-ANON')
) {
  console.warn('MMETECK: لسه محطتش بيانات Supabase في config.js');
  window.supabaseClient = null;
} else {
  window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    }
  );
}

// دالة مساعدة: هات المستخدم الحالي
window.getCurrentUser = async function () {
  if (!window.supabaseClient) return null;
  const { data, error } = await window.supabaseClient.auth.getUser();
  if (error && error.name !== 'AuthSessionMissingError') throw error;
  return data.user || null;
};

// دالة مساعدة: هل المستخدم الحالي أدمن؟
window.isAdmin = async function () {
  const user = await window.getCurrentUser();
  if (!user) return false;
  const { data, error } = await window.supabaseClient
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();
  if (error) throw error;
  return data.role === 'admin';
};

window.setupUserSessionControls = async function ({
  loginLinks,
  logoutButton,
  statusElement,
  redirectTo
}) {
  if (!window.supabaseClient) return;

  let user;
  try {
    user = await window.getCurrentUser();
  } catch (error) {
    console.error('MMETECK: تعذر التحقق من جلسة المستخدم', error);
    if (statusElement) statusElement.textContent = 'تعذر التحقق من تسجيل الدخول.';
    return;
  }

  loginLinks.forEach((link) => link.classList.toggle('hidden', Boolean(user)));
  logoutButton.classList.toggle('hidden', !user);
  if (!user) return;

  logoutButton.addEventListener('click', async () => {
    logoutButton.disabled = true;
    logoutButton.textContent = 'جاري تسجيل الخروج...';
    if (statusElement) statusElement.textContent = '';

    try {
      const { error } = await window.supabaseClient.auth.signOut();
      if (error) throw error;
      window.location.href = redirectTo;
    } catch (error) {
      console.error('MMETECK: تعذر تسجيل خروج المستخدم', error);
      if (statusElement) statusElement.textContent = 'تعذر تسجيل الخروج. حاول مرة أخرى.';
      logoutButton.disabled = false;
      logoutButton.textContent = 'تسجيل الخروج';
    }
  });
};