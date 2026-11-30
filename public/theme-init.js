// Applies the saved or system theme before React loads, to avoid a flash of the wrong theme.
// Kept as an external file (not inline) so the Content-Security-Policy can stay strict.
(function () {
  var theme = 'light';
  try {
    var preference = localStorage.getItem('osh-theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (preference === 'dark' || (preference !== 'light' && prefersDark)) theme = 'dark';
  } catch {
    // Storage can be blocked (private mode); fall back to light.
  }
  document.documentElement.dataset.theme = theme;
})();
