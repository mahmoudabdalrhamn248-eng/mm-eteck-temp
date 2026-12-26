import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';
import { supabase } from '../lib/supabase';

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('جاري التحقق من رابط الاستعادة...');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      if (error || !data.session) {
        setMessage('افتح رابط الاستعادة من بريدك الإلكتروني أو اطلب رابطاً جديداً.');
        return;
      }
      setReady(true);
      setMessage('');
    }).catch(() => setMessage('تعذر التحقق من الرابط.'));
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (password !== confirm) {
      setMessage('كلمتا المرور غير متطابقتين.');
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setReady(false);
      setMessage('تم تحديث كلمة المرور بنجاح.');
    } catch (error) {
      setMessage(error.message || 'تعذر تحديث كلمة المرور.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-wrap">
      <section className="auth-card">
        <ThemeToggle />
        <img src={`${import.meta.env.BASE_URL}images/logo-light.jpg`} alt="MMETECK" />
        <h1>تعيين كلمة مرور جديدة</h1>
        <p>اكتب كلمة مرور جديدة لا تقل عن 8 أحرف أو أرقام.</p>
        {message && <p className="msg">{message}</p>}
        {ready && (
          <form onSubmit={submit}>
            <div className="field">
              <label htmlFor="newPassword">كلمة المرور الجديدة</label>
              <input id="newPassword" type="password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="confirmPassword">تأكيد كلمة المرور</label>
              <input id="confirmPassword" type="password" minLength={8} required value={confirm} onChange={(event) => setConfirm(event.target.value)} />
            </div>
            <button className="auth-btn" type="submit" disabled={busy}>{busy ? 'جاري التحديث...' : 'حفظ كلمة المرور الجديدة'}</button>
          </form>
        )}
        <Link className="back" to="/">العودة إلى المنصة</Link>
      </section>
    </main>
  );
}
