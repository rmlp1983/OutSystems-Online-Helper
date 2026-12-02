/**
 * Theme context, types and storage key.
 *
 * Kept apart from `ThemeProvider.tsx` because component files may export
 * only components (react-refresh lint rule).
 */
import { createContext } from 'react';

/** The user's choice. Light is the default when nothing is saved. */
export type ThemePreference = 'light' | 'dark';
/** The theme actually applied (`data-theme` on `<html>`). Same as the preference. */
export type ResolvedTheme = 'light' | 'dark';

/** Value provided by `ThemeProvider` and read with `useTheme`. */
export interface ThemeContextValue {
  /** What the user chose. */
  preference: ThemePreference;
  /** What is actually applied. Always equal to `preference`; kept for API stability. */
  resolvedTheme: ResolvedTheme;
  /** Applies a new preference and remembers it for the next visit. */
  setPreference: (preference: ThemePreference) => void;
}

/** `null` outside a provider, so `useTheme` can detect a missing `ThemeProvider`. */
export const ThemeContext = createContext<ThemeContextValue | null>(null);

/** Must match the key used by public/theme-init.js. */
export const THEME_STORAGE_KEY = 'osh-theme';
