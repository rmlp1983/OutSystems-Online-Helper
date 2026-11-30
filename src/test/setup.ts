/**
 * Vitest setup file (configured in vite.config.ts), run before every test
 * file, both UI (jsdom) and server (`@vitest-environment node`).
 *
 * Adds the jest-dom matchers, resets browser state after each UI test and
 * polyfills `matchMedia`, which jsdom lacks but `ThemeProvider` needs.
 */
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

const isBrowserLike = typeof window !== 'undefined';
const noop = () => {};

// Server tests run in the Node environment; only set up the DOM when there is one.
if (isBrowserLike) {
  // Each test starts from a clean page: unmounted components, empty storage
  // (theme preference), the root URL (no ?q=) and no theme attribute.
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    delete document.documentElement.dataset.theme;
  });

  // jsdom has no matchMedia; default to a light system theme.
  if (!window.matchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: noop,
        removeEventListener: noop,
        // Deprecated listener API, included for completeness of MediaQueryList.
        addListener: noop,
        removeListener: noop,
        dispatchEvent: () => false,
      }),
    });
  }
}
