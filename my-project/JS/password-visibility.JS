document.querySelectorAll('[data-password-toggle]').forEach((toggle) => {
  const input = document.getElementById(toggle.getAttribute('aria-controls'));

  toggle.addEventListener('click', () => {
    const showPassword = input.type === 'password';
    const selectionStart = input.selectionStart;
    const selectionEnd = input.selectionEnd;

    input.type = showPassword ? 'text' : 'password';
    toggle.setAttribute('aria-pressed', String(showPassword));
    toggle.setAttribute(
      'aria-label',
      showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'
    );

    if (selectionStart !== null && selectionEnd !== null) {
      input.setSelectionRange(selectionStart, selectionEnd);
    }
  });
});
