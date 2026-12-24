const root = document.documentElement;
root.classList.toggle('dark-theme', localStorage.getItem('mm-theme') === 'dark');

document.addEventListener('DOMContentLoaded', () => {
  const themeToggle = document.getElementById('themeToggle');
  function updateThemeLogos(isDark) {
    document.querySelectorAll('[data-light-src][data-dark-src]').forEach(logo => {
      logo.src = isDark ? logo.dataset.darkSrc : logo.dataset.lightSrc;
    });
  }

  updateThemeLogos(root.classList.contains('dark-theme'));
  if (!themeToggle) return;

  function updateThemeToggle() {
    const isDark = root.classList.contains('dark-theme');
    themeToggle.textContent = isDark ? '☀️' : '🌙';
    themeToggle.setAttribute(
      'aria-label',
      isDark ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الليلي'
    );
  }

  updateThemeToggle();
  themeToggle.addEventListener('click', () => {
    const isDark = root.classList.toggle('dark-theme');
    localStorage.setItem('mm-theme', isDark ? 'dark' : 'light');
    updateThemeLogos(isDark);
    updateThemeToggle();
  });
});
