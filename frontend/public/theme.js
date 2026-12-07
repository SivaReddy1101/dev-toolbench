// Apply the saved theme before first paint so a reload never flashes the other theme.
// A file, not an inline script, so the Content-Security-Policy can forbid inline scripts.
(function () {
  var t;
  try { t = localStorage.getItem('dev-toolbench:theme'); } catch (e) {}
  if (t !== 'light' && t !== 'dark') t = window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', t);
})();
