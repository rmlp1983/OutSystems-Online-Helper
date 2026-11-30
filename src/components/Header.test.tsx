/**
 * Tests for the brand link in Header: a plain click returns to the home screen
 * without a reload, while modified clicks (for example Ctrl+click for a new
 * tab) are left to the browser.
 */
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../test/render';
import { Header } from './Header';

const brandLink = () => screen.getByRole('link', { name: /online helper/i });

describe('Header brand link', () => {
  it('handles a plain click in the app', () => {
    const onHome = vi.fn<() => void>();
    renderWithProviders(<Header onHome={onHome} />);

    // fireEvent returns false when the default action was prevented.
    expect(fireEvent.click(brandLink())).toBe(false);
    expect(onHome).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['Ctrl', { ctrlKey: true }],
    ['Cmd', { metaKey: true }],
    ['Shift', { shiftKey: true }],
    ['Alt', { altKey: true }],
  ])('lets the browser handle %s+click (open in a new tab or window)', (_key, modifiers) => {
    const onHome = vi.fn<() => void>();
    renderWithProviders(<Header onHome={onHome} />);

    expect(fireEvent.click(brandLink(), modifiers)).toBe(true);
    expect(onHome).not.toHaveBeenCalled();
  });
});
