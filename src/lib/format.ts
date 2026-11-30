/** Small, framework-free formatting helpers for the UI. */

/**
 * Created once and reused (constructing an Intl formatter is relatively
 * costly). `undefined` locale means the browser's own locale.
 */
const dateFormatter = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short' });

/** Formats an ISO date as e.g. "Mar 2025"; returns undefined for missing or invalid input. */
export function formatMonthYear(iso: string | undefined): string | undefined {
  if (!iso) return undefined;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? undefined : dateFormatter.format(date);
}
