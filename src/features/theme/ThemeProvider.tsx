/**
 * Theme state for the app: light, dark or follow the system.
 *
 * `public/theme-init.js` sets `data-theme` on `<html>` before React loads (no
 * flash of the wrong theme); this provider then takes over, keeps the
 * attribute in sync and persists the user's choice in localStorage under the
 * same key. The colours themselves are CSS variables in `src/styles/tokens.css`.
 */
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  THEME_STORAGE_KEY,
  ThemeContext,
  type ResolvedTheme,
  type ThemeContextValue,
  type ThemePreference,
} from './themeContext';

const DARK_QUERY = '(prefers-color-scheme: dark)';

/**
 * Reads the saved preference. No saved value means "system". localStorage can
 * throw (for example when storage is blocked), which also falls back to "system".
 */
function readStoredPreference(): ThemePreference {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch {
    return 'system';
  }
}

/** `useSyncExternalStore` subscription to OS theme changes. */
function subscribeToSystemTheme(onChange: () => void): () => void {
  const media = window.matchMedia(DARK_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

/** `useSyncExternalStore` snapshot: the OS theme right now. */
function getSystemTheme(): ResolvedTheme {
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';
}

/**
 * Provides `ThemeContextValue` to the tree and applies the resolved theme as
 * `data-theme` on `<html>`.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  // Lazy initialiser: read storage once, on mount.
  const [preference, setPreferenceState] = useState<ThemePreference>(readStoredPreference);
  // Re-renders when the OS theme changes, so "system" follows it live.
  // The third argument is the server snapshot, required by the API.
  const systemTheme = useSyncExternalStore<ResolvedTheme>(
    subscribeToSystemTheme,
    getSystemTheme,
    () => 'light',
  );
  const resolvedTheme: ResolvedTheme = preference === 'system' ? systemTheme : preference;

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
  }, [resolvedTheme]);

  // "system" removes the stored key instead of saving it, so theme-init.js
  // also falls back to the OS setting on the next visit.
  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    try {
      if (next === 'system') window.localStorage.removeItem(THEME_STORAGE_KEY);
      else window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage unavailable: the choice still applies for this visit.
    }
  }, []);

  // Memoised so consumers re-render only when the theme actually changes.
  const value = useMemo<ThemeContextValue>(
    () => ({ preference, resolvedTheme, setPreference }),
    [preference, resolvedTheme, setPreference],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
