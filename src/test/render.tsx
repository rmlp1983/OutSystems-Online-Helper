/** Testing Library render helper for UI tests. */
import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement } from 'react';
import { AppProviders } from '../app/AppProviders';

/**
 * Renders with the same providers as the real app (fresh QueryClient per call).
 * A fresh client per render means no cached query leaks between tests.
 *
 * @param ui Element to render.
 * @param options Extra Testing Library render options.
 * @returns The usual Testing Library render result.
 */
export function renderWithProviders(ui: ReactElement, options?: RenderOptions) {
  return render(ui, { wrapper: AppProviders, ...options });
}
