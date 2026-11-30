/**
 * Light / System / Dark switch shown in the header.
 *
 * Native radio buttons inside a fieldset give the expected keyboard model
 * (Tab into the group, arrow keys to move) and screen-reader semantics for
 * free; the inputs are visually hidden and the labels show icons instead.
 */
import type { ThemePreference } from './themeContext';
import { useTheme } from './useTheme';
import styles from './ThemeToggle.module.css';

/** The three choices, in display order, with their SVG icon paths (24×24 viewBox). */
const OPTIONS: { value: ThemePreference; label: string; icon: string }[] = [
  {
    value: 'light',
    label: 'Light',
    icon: 'M12 4V2m0 20v-2m8-8h2M2 12h2m13.66-5.66 1.41-1.41M4.93 19.07l1.41-1.41m0-11.32L4.93 4.93m14.14 14.14-1.41-1.41M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z',
  },
  {
    value: 'system',
    label: 'System',
    icon: 'M4 5h16v11H4zM8 20h8M12 16v4',
  },
  {
    value: 'dark',
    label: 'Dark',
    icon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z',
  },
];

/** Three-way theme switch built on native radio buttons for free keyboard support. */
export function ThemeToggle() {
  const { preference, setPreference } = useTheme();

  return (
    <fieldset className={styles.toggle}>
      {/* Group name for screen readers; the switch has no visible caption. */}
      <legend className="visually-hidden">Colour theme</legend>
      {OPTIONS.map((option) => (
        // `title` gives mouse users a tooltip; the hidden span is the accessible name.
        <label key={option.value} className={styles.option} title={`${option.label} theme`}>
          {/* Visually hidden but still focusable; the CSS styles the label from its state. */}
          <input
            type="radio"
            name="theme"
            value={option.value}
            checked={preference === option.value}
            onChange={() => setPreference(option.value)}
            className="visually-hidden"
          />
          <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.icon}>
            <path d={option.icon} />
          </svg>
          <span className="visually-hidden">{option.label}</span>
        </label>
      ))}
    </fieldset>
  );
}
