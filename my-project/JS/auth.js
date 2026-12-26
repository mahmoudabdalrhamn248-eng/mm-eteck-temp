// MMETECK - تسجيل الدخول وإنشاء الحساب

let mode = 'login'; // login أو signup

const tabLogin = document.getElementById('tabLogin');
const tabSignup = document.getElementById('tabSignup');
const nameField = document.getElementById('nameField');
const submitBtn = document.getElementById('submitBtn');
const msg = document.getElementById('msg');
const emailInput = document.getElementById('email');
const forgotLinkWrap = document.getElementById('forgotLinkWrap');
const authIntro = document.getElementById('authIntro');
const authEntry = document.getElementById('authEntry');
const forgotPanel = document.getElementById('forgotPanel');
const forgotEmail = document.getElementById('forgotEmail');
const forgotForm = document.getElementById('forgotForm');
const forgotSubmit = document.getElementById('forgotSubmit');
const forgotMsg = document.getElementById('forgotMsg');

function showForgotMsg(text, type = '') {
  forgotMsg.textContent = text;
  forgotMsg.className = `msg ${type}`.trim();
}

function setMode(newMode) {
  mode = newMode;
  tabLogin.classList.toggle('active', mode === 'login');
  tabSignup.classList.toggle('active', mode === 'signup');
  nameField.classList.toggle('hidden', mode === 'login');
  forgotLinkWrap.classList.toggle('hidden', mode !== 'login');
  submitBtn.textContent = mode === 'login' ? 'تسجيل الدخول' : 'إنشاء الحساب';
  msg.textContent = '';
  msg.className = 'msg';
}
tabLogin.addEventListener('click', () => setMode('login'));
tabSignup.addEventListener('click', () => setMode('signup'));

document.getElementById('showForgot').addEventListener('click', () => {
  forgotEmail.value = emailInput.value.trim();
  showForgotMsg('');
  authIntro.hidden = true;
  authEntry.hidden = true;
  forgotPanel.classList.remove('hidden');
  forgotEmail.focus();
});

document.getElementById('backToLogin').addEventListener('click', () => {
  forgotPanel.classList.add('hidden');
  authIntro.hidden = false;
  authEntry.hidden = false;
  setMode('login');
  emailInput.value = forgotEmail.value.trim();
  emailInput.focus();
});

forgotForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!window.supabaseClient) {
    showForgotMsg('خدمة استعادة كلمة المرور غير متصلة حالياً. حاول لاحقاً.', 'error');
    return;
  }

  const email = forgotEmail.value.trim().toLowerCase();
  forgotSubmit.disabled = true;
  forgotSubmit.textContent = 'جاري إرسال الرابط...';
  showForgotMsg('');

  try {
    const redirectTo = new URL('reset-password.HTML', window.location.href).href;
    const { error } = await window.supabaseClient.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw error;
    showForgotMsg('لو كان البريد مسجلاً، هيوصلك رابط استعادة. راجع الوارد والرسائل غير المرغوب فيها.', 'success');
  } catch (error) {
    console.error('MMETECK: تعذر إرسال رابط استعادة كلمة المرور', error);
    if (error.message?.includes('redirect_to_not_allowed')) {
      showForgotMsg('عنوان الاستعادة غير مضاف لقائمة الروابط المسموح بها في إعدادات Supabase.', 'error');
    } else if (error.status === 429) {
      showForgotMsg('تم طلب روابط استعادة عدة مرات. انتظر قليلاً ثم حاول مجدداً.', 'error');
    } else {
      showForgotMsg('تعذر إرسال الرابط حالياً. تحقق من البريد وإعدادات البريد الإلكتروني ثم حاول مجدداً.', 'error');
    }
  } finally {
    forgotSubmit.disabled = false;
    forgotSubmit.textContent = 'إرسال رابط الاستعادة';
  }
});

function showMsg(text, type) {
  msg.textContent = text;
  msg.className = 'msg ' + type;
}

function isBannedAuthError(error) {
  const code = String(error?.code || '').toLowerCase();
  const message = String(error?.message || '').toLowerCase();
  return code === 'user_banned' || message.includes('banned');
}

// بعد الدخول: الأدمن يروح الداش بورد، والطالب يروح الصفحة الرئيسية
async function redirectAfterLogin() {
  const admin = await window.isAdmin();
  if (admin) {
    window.location.href = 'dashboard.html';
    return;
  }

  const returnTo = new URLSearchParams(window.location.search).get('returnTo');
  if (returnTo) {
    try {
      const destination = new URL(returnTo, window.location.origin);
      const loginPath = new URL('login.html', window.location.href).pathname;
      if (destination.origin === window.location.origin && destination.pathname !== loginPath) {
        window.location.href = `${destination.pathname}${destination.search}${destination.hash}`;
        return;
      }
    } catch (error) {
      console.error('MMETECK: رابط العودة بعد تسجيل الدخول غير صالح', error);
    }
  }

  window.location.href = 'index.html';
}

// لو المستخدم مسجل دخوله أصلاً، ميدخلش صفحة الدخول تاني
(async function checkSession() {
  if (!window.supabaseClient) return;
  try {
    const user = await window.getCurrentUser();
    if (user) await redirectAfterLogin();
  } catch (error) {
    console.error('MMETECK: تعذر التحقق من جلسة المستخدم', error);
    showMsg('تعذر التحقق من تسجيل الدخول. حدّث الصفحة وحاول مرة أخرى.', 'error');
  }
})();

document.getElementById('authForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  if (!window.supabaseClient) {
    showMsg('لسه موصلناش قاعدة البيانات، حط بيانات Supabase في config.js الأول', 'error');
    return;
  }

  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim().toLowerCase();
  const password = document.getElementById('password').value;

  submitBtn.disabled = true;
  submitBtn.textContent = 'جاري التنفيذ...';
  showMsg('', '');

  try {
    if (mode === 'signup') {
      if (name.length < 3) {
        showMsg('اكتب اسمك بالكامل', 'error');
        return;
      }
      const { data, error } = await window.supabaseClient.auth.signUp({
        email,
        password,
        options: { data: { full_name: name } }
      });
      if (error) throw error;

      if (!data.session) {
        showMsg('تم إنشاء الحساب ✅ افتح إيميلك ودوس لينك التأكيد وبعدين سجل دخولك', 'success');
        setMode('login');
        return;
      }
      showMsg('تم إنشاء الحساب بنجاح ✅', 'success');
      await redirectAfterLogin();

    } else {
      const { error } = await window.supabaseClient.auth.signInWithPassword({
        email,
        password
      });
      if (error) throw error;
      showMsg('تم تسجيل الدخول ✅', 'success');
      await redirectAfterLogin();
    }
  } catch (err) {
    const messages = {
      'Invalid login credentials': 'الإيميل أو كلمة المرور غلط',
      'Email not confirmed': 'لسه مأكدتش إيميلك، افتح الرسالة اللي وصلتك ودوس لينك التأكيد',
      'User already registered': 'الإيميل ده مسجل قبل كده، سجل دخولك على طول',
      'Password should be at least 6 characters': 'كلمة المرور قصيرة، خليها 8 حروف أو أرقام على الأقل'
    };
    const errorMessage = mode === 'login' && isBannedAuthError(err)
      ? 'لقد تم حظرك من هذا الموقع، تواصل معنا لمعرفة السبب.'
      : messages[err.message] || 'حصلت مشكلة، حاول تاني';
    showMsg(errorMessage, 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = mode === 'login' ? 'تسجيل الدخول' : 'إنشاء الحساب';
  }
});