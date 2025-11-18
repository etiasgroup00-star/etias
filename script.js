document.addEventListener('DOMContentLoaded', () => {
  const getCodeBtn = document.getElementById('getCodeBtn');
  const codeBox = document.getElementById('pairingCode');
  const footerYear = document.getElementById('year');

  // Update year in footer
  footerYear.textContent = new Date().getFullYear();

  // Fetch pairing code from backend
  getCodeBtn.addEventListener('click', async () => {
    codeBox.textContent = '⏳ Generating...';

    try {
      const res = await fetch('/api/pairing-code');
      const data = await res.json();

      if (data.success) {
        codeBox.textContent = data.code;
      } else {
        codeBox.textContent = '❌ Failed to get code.';
      }
    } catch (error) {
      console.error(error);
      codeBox.textContent = '⚠️ Server error.';
    }
  });

  // Optional: fade-in animations
  const fadeIns = document.querySelectorAll('.fade-in');
  fadeIns.forEach((el, i) => {
    setTimeout(() => {
      el.classList.add('visible');
    }, (i + 1) * 300);
  });
});

