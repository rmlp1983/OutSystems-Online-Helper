/**
 * Generic, accessible tabs used for the All / Docs / Videos / Articles / Q&A
 * result groups. Controlled: the parent owns the selected tab and renders the
 * content of the single tab panel.
 */
import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import styles from './ResultTabs.module.css';

/** One tab: an id (also passed to `onSelect`), a visible label and a result count. */
export interface TabItem<T extends string> {
  id: T;
  label: string;
  count: number;
}

interface ResultTabsProps<T extends string> {
  tabs: readonly TabItem<T>[];
  /** Id of the selected tab. */
  selected: T;
  /** Called with the new tab id on click or keyboard navigation. */
  onSelect: (id: T) => void;
  /** Content of the panel for the selected tab. */
  children: ReactNode;
}

/**
 * Accessible tabs following the WAI-ARIA Authoring Practices: arrow keys move
 * between tabs, Home/End jump to the ends, and only the selected tab is tabbable.
 *
 * Uses automatic activation (moving focus also selects the tab), which suits
 * panels that render instantly. Only the selected tab has `tabIndex=0`
 * ("roving tabindex"), so Tab moves from the tab list straight into the panel.
 */
export function ResultTabs<T extends string>({
  tabs,
  selected,
  onSelect,
  children,
}: ResultTabsProps<T>) {
  // useId keeps the ids unique if several tab sets are ever on the page.
  const baseId = useId();
  // Tab buttons by id, so keyboard navigation can move focus to them.
  const tabRefs = useRef(new Map<T, HTMLButtonElement>());
  const tabId = (id: T) => `${baseId}-tab-${id}`;
  // One shared panel whose content changes with the selection.
  const panelId = `${baseId}-panel`;

  /** Selects and focuses the tab at `index`, wrapping around at both ends. */
  function focusTab(index: number) {
    const tab = tabs[(index + tabs.length) % tabs.length];
    if (!tab) return;
    onSelect(tab.id);
    tabRefs.current.get(tab.id)?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const index = tabs.findIndex((tab) => tab.id === selected);
    const actions: Record<string, () => void> = {
      ArrowRight: () => focusTab(index + 1),
      ArrowLeft: () => focusTab(index - 1),
      Home: () => focusTab(0),
      End: () => focusTab(tabs.length - 1),
    };
    const action = actions[event.key];
    if (action) {
      // Stop the page from scrolling on arrow, Home and End keys.
      event.preventDefault();
      action();
    }
  }

  return (
    <div className={styles.wrapper}>
      <div role="tablist" aria-label="Result types" className={styles.tablist}>
        {tabs.map((tab) => {
          const isSelected = tab.id === selected;
          return (
            <button
              key={tab.id}
              // Callback ref: register on mount, unregister on unmount.
              ref={(node) => {
                if (node) tabRefs.current.set(tab.id, node);
                else tabRefs.current.delete(tab.id);
              }}
              type="button"
              role="tab"
              id={tabId(tab.id)}
              aria-selected={isSelected}
              aria-controls={panelId}
              tabIndex={isSelected ? 0 : -1}
              className={styles.tab}
              onClick={() => onSelect(tab.id)}
              onKeyDown={handleKeyDown}
            >
              {tab.label}
              {/* The visible badge is hidden from assistive tech, and a
                  visually-hidden phrase gives the tab a reliable accessible
                  name such as "Docs, 2 results" (aria-label on a plain span
                  is ignored by many screen readers). */}
              <span className={styles.count} aria-hidden="true">
                {tab.count}
              </span>
              <span className="visually-hidden">
                , {tab.count} {tab.count === 1 ? 'result' : 'results'}
              </span>
            </button>
          );
        })}
      </div>
      {/* Labelled by the selected tab, so screen readers announce e.g. "Docs tab panel". */}
      <div role="tabpanel" id={panelId} aria-labelledby={tabId(selected)} className={styles.panel}>
        {children}
      </div>
    </div>
  );
}
