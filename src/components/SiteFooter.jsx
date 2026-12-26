import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { appUrl } from '../lib/urls';

export default function SiteFooter() {
  const [message, setMessage] = useState('');

  async function subscribe(event) {
    event.preventDefault();
    const email = event.currentTarget.email.value.trim().toLowerCase();
    const { error } = await supabase.from('newsletter').insert({ email });
    setMessage(error ? 'الإيميل ده مسجل قبل كده أو حصلت مشكلة' : 'تم الاشتراك بنجاح ✅');
    if (!error) event.currentTarget.reset();
  }

  return (
    <footer id="footer">
      <div className="container footer-grid">
        <div>
          <img src={`${import.meta.env.BASE_URL}images/logo-dark.jpg`} alt="MMETECK" className="footer-logo" />
          <p>منصة عربية لتعليم التكنولوجيا من الصفر حتى الاحتراف.</p>
        </div>
        <div>
          <h4>المنصة</h4>
          <a href={appUrl('/#categories')}>الأقسام</a>
          <a href={appUrl('/#courses')}>الدورات</a>
          <a href={appUrl('/#pricing')}>الأسعار</a>
        </div>
        <div>
          <h4>الدعم</h4>
          <a href={appUrl('/#faq')}>الأسئلة الشائعة</a>
          <a href={appUrl('/#footer')}>تواصل معنا</a>
          <a href={appUrl('/#faq')}>سياسة الاسترجاع</a>
        </div>
        <div>
          <h4>النشرة البريدية</h4>
          <p>اشترك ويوصلك جديد الدورات والعروض.</p>
          <form className="newsletter" onSubmit={subscribe}>
            <input name="email" type="email" required placeholder="بريدك الإلكتروني" />
            <button type="submit">اشترك</button>
          </form>
          <p className="form-msg">{message}</p>
        </div>
      </div>
      <div className="copyright">© 2026 MMETECK، جميع الحقوق محفوظة</div>
    </footer>
  );
}
