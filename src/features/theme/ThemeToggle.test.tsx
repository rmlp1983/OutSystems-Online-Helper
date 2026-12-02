/**
 * Tests for the theme switch and ThemeProvider together: light by default
 * (even when the OS is dark), applying and persisting a choice, and restoring
 * it on load.
 */
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../test/render';
import { THEME_STORAGE_KEY } from './themeContext';
import { ThemeToggle } from './ThemeToggle';

const originalMatchMedia = window.matchMedia;

describe('ThemeToggle', () => {
  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it('offers only light and dark, with light by default', () => {
    renderWithProviders(<ThemeToggle />);
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    expect(screen.queryByRole('radio', { name: 'System' })).toBeNull();
    expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked();
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('stays light by default when the OS prefers dark', () => {
    window.matchMedia = ((query: string) => ({
      ...originalMatchMedia(query),
      matches: true,
    })) as typeof window.matchMedia;
    renderWithProviders(<ThemeToggle />);
    expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked();
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('applies and remembers the chosen theme', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ThemeToggle />);

    await user.click(screen.getByRole('radio', { name: 'Dark' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    await user.click(screen.getByRole('radio', { name: 'Light' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('restores a saved preference', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    renderWithProviders(<ThemeToggle />);
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked();
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
