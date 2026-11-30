/**
 * Tests for SearchBar in isolation (no providers needed): whitespace tidying
 * on submit, the accessible validation error, and the busy state.
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SearchBar } from './SearchBar';

describe('SearchBar', () => {
  it('submits the trimmed question', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn<(query: string) => void>();
    render(<SearchBar onSearch={onSearch} />);

    await user.type(
      screen.getByLabelText('Your OutSystems question'),
      '  Reactive   Web lifecycle {Enter}',
    );

    // Whitespace is tidied, but the casing is kept for display.
    expect(onSearch).toHaveBeenCalledWith('Reactive Web lifecycle');
  });

  it('shows an accessible error for too-short input', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn<(query: string) => void>();
    render(<SearchBar onSearch={onSearch} />);

    await user.type(screen.getByLabelText('Your OutSystems question'), 'a');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(onSearch).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('at least 2 characters');
    expect(screen.getByLabelText('Your OutSystems question')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  it('disables the button while searching', () => {
    render(<SearchBar onSearch={() => {}} isSearching />);
    expect(screen.getByRole('button', { name: /searching/i })).toBeDisabled();
  });
});
