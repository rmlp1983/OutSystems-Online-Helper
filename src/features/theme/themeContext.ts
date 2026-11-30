/**
 * Theme context, types and storage key.
 *
 * Kept apart from `ThemeProvider.tsx` because component files may export
 * only components (react-refresh lint rule).
 */
import { createContext } from 'react';

/** The user's choice. `system` follows `prefers-color-scheme`. */
export type ThemePreference = 'light' | 'dark' | 'system';
/** The theme actually applied (`data-theme` on `<html>`). */
export type ResolvedTheme = 'light' | 'dark';

/** Value provided by `ThemeProvider` and read with `useTheme`. */
export interface ThemeContextValue {
  /** What the user chose. */
  preference: ThemePreference;
  /** What is actually applied, after resolving "system". */
  resolvedTheme: ResolvedTheme;
  /** Applies a new preference and remembers it (or forgets it for `system`). */
  setPreference: (preference: ThemePreference) => void;
}

/** `null` outside a provider, so `useTheme` can detect a missing `ThemeProvider`. */
export const ThemeContext = createContext<ThemeContextValue | null>(null);

/** Must match the key used by public/theme-init.js. */
export const THEME_STORAGE_KEY = 'osh-theme';
