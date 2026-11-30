/** Hook to read and change the theme. */
import { useContext } from 'react';
import { ThemeContext, type ThemeContextValue } from './themeContext';

/**
 * Returns the current theme preference, the resolved theme and a setter.
 * @throws Error when used outside `<ThemeProvider>`, so a missing provider
 *   fails loudly instead of silently using a default.
 */
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside <ThemeProvider>.');
  return context;
}
