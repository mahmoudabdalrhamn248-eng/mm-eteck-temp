import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCurrentUser, isAdmin, supabase } from '../lib/supabase';
import { appUrl } from '../lib/urls';

export default function SiteHeader({ admin = false }) {
  const [user, setUser] = useState(null);
  const [adminUser, setAdminUser] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then(async (currentUser) => {
        if (!active) return;
        setUser(currentUser);
        if (currentUser) setAdminUser(await isAdmin());
      })
      .catch(console.error);
    return () => {
      active = false;
    };
  }, []);

  async function logout() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error(error);
      return;
    }
    window.location.href = appUrl('/login');
  }

  return (
    <header className="header">
      <div className="container header-flex">
        <Link to="/" className="logo">
          <img src={`${import.meta.env.BASE_URL}images/logo-light.jpg`} alt="MMETECK" />
        </Link>
        {!admin && (
          <nav className={`nav ${menuOpen ? 'open' : ''}`} id="nav">
            <Link to="/" className="active">الرئيسية</Link>
            <a href={appUrl('/#categories')} onClick={() => setMenuOpen(false)}>الأقسام</a>
            <a href={appUrl('/#courses')} onClick={() => setMenuOpen(false)}>الدورات</a>
            <a href={appUrl('/#pricing')} onClick={() => setMenuOpen(false)}>الأسعار</a>
            <a href={appUrl('/#faq')} onClick={() => setMenuOpen(false)}>الأسئلة الشائعة</a>
            {adminUser && <Link to="/dashboard">لوحة الإدارة</Link>}
          </nav>
        )}
        <div className="header-btns">
          {admin ? (
            <>
              <Link to="/" className="btn-outline">العودة للمنصة</Link>
              <button className="btn-primary" type="button" onClick={logout}>تسجيل الخروج</button>
            </>
          ) : user ? (
            <button className="btn-outline" type="button" onClick={logout}>تسجيل الخروج</button>
          ) : (
            <>
              <Link to="/login" className="btn-login">تسجيل الدخول</Link>
              <Link to="/login" className="btn-primary">ابدأ مجاناً الآن</Link>
            </>
          )}
          {!admin && (
            <button
              className="menu-btn"
              type="button"
              aria-label="القائمة"
              onClick={() => setMenuOpen((value) => !value)}
            >
              ☰
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
