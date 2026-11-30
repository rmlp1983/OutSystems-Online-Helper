import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

const isBrowserLike = typeof window !== 'undefined';
const noop = () => {};

// Server tests run in the Node environment; only set up the DOM when there is one.
if (isBrowserLike) {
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
        addListener: noop,
        removeListener: noop,
        dispatchEvent: () => false,
      }),
    });
  }
}
