import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';
import { getCurrentUser, isAdmin, supabase } from '../lib/supabase';
import { appUrl } from '../lib/urls';

export default function AuthPage() {
  const [params] = useSearchParams();
  const [mode, setMode] = useState('login');
  const [forgot, setForgot] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    getCurrentUser().then(async (user) => {
      if (user) await redirectAfterLogin();
    }).catch(console.error);
  }, []);

  async function redirectAfterLogin() {
    if (await isAdmin()) {
      window.location.href = appUrl('/dashboard');
      return;
    }
    const returnTo = params.get('returnTo');
    if (returnTo && returnTo.startsWith('/')) {
      window.location.href = appUrl(returnTo);
      return;
    }
    window.location.href = appUrl('/');
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      if (mode === 'signup') {
        if (name.trim().length < 3) throw new Error('اكتب اسمك بالكامل');
        const { data, error } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: { data: { full_name: name.trim() } }
        });
        if (error) throw error;
        if (!data.session) {
          setMessage('تم إنشاء الحساب ✅ افتح إيميلك ودوس لينك التأكيد.');
          setMode('login');
          return;
        }
        await redirectAfterLogin();
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password
        });
        if (error) throw error;
        await redirectAfterLogin();
      }
    } catch (error) {
      const messages = {
        'Invalid login credentials': 'الإيميل أو كلمة المرور غلط',
        'Email not confirmed': 'لسه مأكدتش إيميلك',
        'User already registered': 'الإيميل ده مسجل قبل كده'
      };
      setMessage(messages[error.message] || error.message || 'حصلت مشكلة، حاول تاني');
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword(event) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: `${window.location.origin}${appUrl('/reset-password')}`
      });
      if (error) throw error;
      setMessage('لو كان البريد مسجلاً، هيوصلك رابط استعادة.');
    } catch (error) {
      setMessage(error.message || 'تعذر إرسال رابط الاستعادة.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <ThemeToggle />
        <img src={`${import.meta.env.BASE_URL}images/logo-light.jpg`} alt="MMETECK" />
        {forgot ? (
          <>
            <h1>استعادة كلمة المرور</h1>
            <p>اكتب بريدك الإلكتروني وسنرسل لك رابطاً آمناً.</p>
            <form onSubmit={resetPassword}>
              <div className="field">
                <label htmlFor="forgotEmail">البريد الإلكتروني</label>
                <input id="forgotEmail" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
              </div>
              <button className="auth-btn" type="submit" disabled={busy}>{busy ? 'جاري الإرسال...' : 'إرسال رابط الاستعادة'}</button>
              <p className="msg">{message}</p>
            </form>
            <button className="back" type="button" onClick={() => { setForgot(false); setMessage(''); }}>العودة لتسجيل الدخول</button>
          </>
        ) : (
          <>
            <h1>أهلاً بيك في MMETECK</h1>
            <p>سجل دخولك عشان تكمل تعليمك، أو اعمل حساب جديد وابدأ مجاناً.</p>
            <div className="tabs">
              <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>تسجيل الدخول</button>
              <button type="button" className={mode === 'signup' ? 'active' : ''} onClick={() => setMode('signup')}>حساب جديد</button>
            </div>
            <form onSubmit={submit}>
              {mode === 'signup' && (
                <div className="field">
                  <label htmlFor="name">الاسم بالكامل</label>
                  <input id="name" type="text" required value={name} onChange={(event) => setName(event.target.value)} />
                </div>
              )}
              <div className="field">
                <label htmlFor="email">البريد الإلكتروني</label>
                <input id="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="password">كلمة المرور</label>
                <div className="password-input">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                  <button
                    className="password-toggle"
                    type="button"
                    aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                    onClick={() => setShowPassword((value) => !value)}
                  >
                    👁
                  </button>
                </div>
              </div>
              {mode === 'login' && (
                <div className="auth-help">
                  <button type="button" onClick={() => setForgot(true)}>نسيت كلمة المرور؟</button>
                </div>
              )}
              <button className="auth-btn" type="submit" disabled={busy}>
                {busy ? 'جاري التنفيذ...' : mode === 'login' ? 'تسجيل الدخول' : 'إنشاء الحساب'}
              </button>
              <p className="msg">{message}</p>
            </form>
          </>
        )}
        <Link className="back" to="/">← الرجوع للصفحة الرئيسية</Link>
      </div>
    </div>
  );
}
