(() => {
  let prefs = {};
  try { prefs = JSON.parse(localStorage.getItem('linkexpress-prefs-v3')) || {}; } catch (e) {}
  const root = document.documentElement;
  const dark = matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.mode = prefs.mode === 'light' || prefs.mode === 'dark' ? prefs.mode : dark ? 'dark' : 'light';
  root.lang = prefs.lang === 'en' ? 'en' : 'ar';
  root.dir = root.lang === 'en' ? 'ltr' : 'rtl';
  if (prefs.lastPigment) root.dataset.pigment = prefs.lastPigment;
  window.LX_PREFS = prefs;
})();
