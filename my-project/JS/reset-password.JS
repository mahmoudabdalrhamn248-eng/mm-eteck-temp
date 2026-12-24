const resetForm = document.getElementById('resetForm');
const resetState = document.getElementById('resetState');
const resetMsg = document.getElementById('resetMsg');
const resetSubmit = document.getElementById('resetSubmit');
const returnLink = document.getElementById('returnLink');
const newPassword = document.getElementById('newPassword');
const confirmPassword = document.getElementById('confirmPassword');
const callbackParams = new URLSearchParams(window.location.hash.slice(1));
const queryParams = new URLSearchParams(window.location.search);
const recoveryType = callbackParams.get('type') || queryParams.get('type');
const callbackError = callbackParams.get('error_description') ||
  queryParams.get('error_description');

function showResetState(text, type = 'error') {
  resetState.textContent = text;
  resetState.className = `msg ${type}`.trim();
  returnLink.classList.remove('hidden');
}

function clearCallbackUrl() {
  window.history.replaceState(null, document.title, window.location.pathname);
}

async function initializePasswordReset() {
  if (!window.supabaseClient) {
    showResetState('خدمة استعادة كلمة المرور غير متصلة حالياً. حاول لاحقاً.');
    return;
  }
  if (callbackError) {
    clearCallbackUrl();
    showResetState('رابط الاستعادة غير صالح أو انتهت صلاحيته. ارجع واطلب رابطاً جديداً.');
    return;
  }

  try {
    const { data, error } = await window.supabaseClient.auth.getSession();
    if (error) throw error;
    if (recoveryType !== 'recovery' || !data.session) {
      clearCallbackUrl();
      showResetState('افتح رابط الاستعادة من بريدك الإلكتروني أو اطلب رابطاً جديداً.');
      return;
    }

    clearCallbackUrl();
    resetState.hidden = true;
    resetForm.classList.remove('hidden');
    newPassword.focus();
  } catch (error) {
    console.error('MMETECK: تعذر التحقق من رابط استعادة كلمة المرور', error);
    clearCallbackUrl();
    showResetState('تعذر التحقق من الرابط. اطلب رابط استعادة جديداً وحاول مرة أخرى.');
  }
}

resetForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (newPassword.value !== confirmPassword.value) {
    resetMsg.textContent = 'كلمتا المرور غير متطابقتين.';
    resetMsg.className = 'msg error';
    confirmPassword.focus();
    return;
  }

  resetSubmit.disabled = true;
  resetSubmit.textContent = 'جاري تحديث كلمة المرور...';
  resetMsg.textContent = '';
  resetMsg.className = 'msg';

  try {
    const { error } = await window.supabaseClient.auth.updateUser({
      password: newPassword.value
    });
    if (error) throw error;

    resetForm.classList.add('hidden');
    showResetState('تم تحديث كلمة المرور بنجاح. يمكنك الآن العودة إلى المنصة.', 'success');
  } catch (error) {
    console.error('MMETECK: تعذر تحديث كلمة المرور', error);
    resetMsg.textContent = error.message?.includes('different from the old password')
      ? 'اختار كلمة مرور مختلفة عن كلمة المرور الحالية.'
      : 'تعذر تحديث كلمة المرور. قد يكون الرابط انتهى؛ اطلب رابط استعادة جديداً.';
    resetMsg.className = 'msg error';
  } finally {
    resetSubmit.disabled = false;
    resetSubmit.textContent = 'حفظ كلمة المرور الجديدة';
  }
});

initializePasswordReset();
