import { useCallback, useSyncExternalStore } from 'react';

const NAVIGATION_EVENT = 'osh:navigate';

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
 */
export function useQueryParam(name: string): [string, (value: string) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.search).get(name) ?? '',
    () => '',
  );

  const setValue = useCallback(
    (next: string) => {
      const url = new URL(window.location.href);
      if (next) url.searchParams.set(name, next);
      else url.searchParams.delete(name);
      if (url.href === window.location.href) return;
      window.history.pushState(null, '', url);
      window.dispatchEvent(new Event(NAVIGATION_EVENT));
    },
    [name],
  );

  return [value, setValue];
}
