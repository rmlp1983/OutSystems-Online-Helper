// Applies the saved theme before React loads, to avoid a flash of the wrong theme.
// Kept as an external file (not inline) so the Content-Security-Policy can stay strict.
// Loaded as a blocking <script> in index.html's <head>. Served as-is from public/ (not
// bundled), so it is written in plain, dependency-free JavaScript.
// The storage key 'osh-theme' must match THEME_STORAGE_KEY in src/features/theme/themeContext.ts.
(function () {
  var preference = null;
  try {
    preference = localStorage.getItem('osh-theme');
  } catch {
    // Storage can be blocked (private mode, strict privacy settings). Treat it as
    // "no saved choice", which means light.
  }

  // Dark only when the user chose it; otherwise (first visit, or light chosen) light.
  // Same attribute ThemeProvider manages afterwards; tokens.css keys the colours off it.
  document.documentElement.dataset.theme = preference === 'dark' ? 'dark' : 'light';
})();
