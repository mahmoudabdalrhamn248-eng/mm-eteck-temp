import { useEffect, useState } from 'react';

export default function ThemeToggle() {
  const [dark, setDark] = useState(() => localStorage.getItem('mm-theme') === 'dark');

  useEffect(() => {
    document.documentElement.classList.toggle('dark-theme', dark);
    localStorage.setItem('mm-theme', dark ? 'dark' : 'light');
  }, [dark]);

  return (
    <button
      className="theme-toggle"
      type="button"
      aria-label={dark ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الليلي'}
      onClick={() => setDark((value) => !value)}
    >
      {dark ? '☀️' : '🌙'}
    </button>
  );
}
