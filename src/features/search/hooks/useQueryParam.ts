/**
 * URL-backed state for the search query (`?q=`), with no router library.
 *
 * `useSyncExternalStore` treats the URL as an external store: React re-reads
 * it whenever the browser navigates (popstate) or this hook pushes a new
 * entry (a custom event, because `pushState` fires no event of its own).
 */
import { useCallback, useSyncExternalStore } from 'react';

/** Custom event dispatched after `pushState`, so every subscriber re-reads the URL. */
const NAVIGATION_EVENT = 'osh:navigate';

/** Subscribes to back/forward navigation and to this app's own URL updates. */
function subscribe(onChange: () => void): () => void {
  window.addEventListener('popstate', onChange);
  window.addEventListener(NAVIGATION_EVENT, onChange);
  return () => {
    window.removeEventListener('popstate', onChange);
    window.removeEventListener(NAVIGATION_EVENT, onChange);
  };
}

/**
 * Keeps a single URL search parameter in sync with React state, so searches can be
 * bookmarked, shared and navigated with the browser's back and forward buttons.
 *
 * @param name Search parameter name, e.g. "q".
 * @returns `[value, setValue]`. `value` is `''` when the parameter is absent.
 *   `setValue('')` removes the parameter; each change adds a history entry.
 */
export function useQueryParam(name: string): [string, (value: string) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.search).get(name) ?? '',
    // Server snapshot (required by the API; there is no SSR here).
    () => '',
  );

  const setValue = useCallback(
    (next: string) => {
      const url = new URL(window.location.href);
      if (next) url.searchParams.set(name, next);
      else url.searchParams.delete(name);
      // Searching the same question again shouldn't add a duplicate history entry.
      if (url.href === window.location.href) return;
      window.history.pushState(null, '', url);
      window.dispatchEvent(new Event(NAVIGATION_EVENT));
    },
    [name],
  );

  return [value, setValue];
}
