/**
 * App-wide context providers: the TanStack Query client and the theme.
 * Used by `main.tsx` and by `renderWithProviders` in tests, so tests run with
 * the same setup as the real app.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { ThemeProvider } from '../features/theme';

/**
 * Wraps `children` in `QueryClientProvider` and `ThemeProvider`.
 *
 * Window-focus refetching is off: search results don't change minute to
 * minute, and every refetch would spend free API quota.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  // One client per app instance (and per test render), created lazily.
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false } } }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>{children}</ThemeProvider>
    </QueryClientProvider>
  );
}
