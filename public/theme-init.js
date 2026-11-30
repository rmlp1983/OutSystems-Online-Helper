// Applies the saved or system theme before React loads, to avoid a flash of the wrong theme.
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
    // "no saved choice" and still follow the OS below, so dark-mode users don't
    // get a light flash before ThemeProvider takes over.
  }

  var prefersDark = false;
  try {
    prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    // Very old browsers without matchMedia: default to light.
  }

  // An explicit choice wins; otherwise ("system", or nothing saved) follow the OS.
  var isDark = preference === 'dark' || (preference !== 'light' && prefersDark);

  // Same attribute ThemeProvider manages afterwards; tokens.css keys the colours off it.
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
})();
