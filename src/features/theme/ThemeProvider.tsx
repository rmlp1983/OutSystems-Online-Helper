/**
 * Theme state for the app: light or dark, light by default.
 *
 * `public/theme-init.js` sets `data-theme` on `<html>` before React loads (no
 * flash of the wrong theme); this provider then takes over, keeps the
 * attribute in sync and persists the user's choice in localStorage under the
 * same key. The colours themselves are CSS variables in `src/styles/tokens.css`.
 */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  THEME_STORAGE_KEY,
  ThemeContext,
  type ThemeContextValue,
  type ThemePreference,
} from './themeContext';

/**
 * Reads the saved preference. No saved value (first visit) means "light".
 * localStorage can throw (for example when storage is blocked), which also
 * falls back to "light".
 */
function readStoredPreference(): ThemePreference {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

/**
 * Provides `ThemeContextValue` to the tree and applies the theme as
 * `data-theme` on `<html>`.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  // Lazy initialiser: read storage once, on mount.
  const [preference, setPreferenceState] = useState<ThemePreference>(readStoredPreference);

  useEffect(() => {
    document.documentElement.dataset.theme = preference;
  }, [preference]);

  // Saves the choice so theme-init.js applies it on the next visit.
  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage unavailable: the choice still applies for this visit.
    }
  }, []);

  // Memoised so consumers re-render only when the theme actually changes.
  const value = useMemo<ThemeContextValue>(
    () => ({ preference, resolvedTheme: preference, setPreference }),
    [preference, setPreference],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
