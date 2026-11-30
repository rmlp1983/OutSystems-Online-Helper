import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { ResultTabs } from './ResultTabs';

const TABS = [
  { id: 'all', label: 'All', count: 3 },
  { id: 'docs', label: 'Docs', count: 2 },
  { id: 'qa', label: 'Q&A', count: 1 },
] as const;

function Harness() {
  const [selected, setSelected] = useState<(typeof TABS)[number]['id']>('all');
  return (
    <ResultTabs tabs={TABS} selected={selected} onSelect={setSelected}>
      <p>Panel: {selected}</p>
    </ResultTabs>
  );
}

describe('ResultTabs', () => {
  it('selects tabs by click and links the panel to the selected tab', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole('tab', { name: /docs/i }));

    expect(screen.getByRole('tab', { name: /docs/i })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: /docs/i })).toHaveTextContent('Panel: docs');
  });

  it('supports arrow, Home and End keys with roving focus', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.tab();
    expect(screen.getByRole('tab', { name: /all/i })).toHaveFocus();

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: /docs/i })).toHaveFocus();

    await user.keyboard('{End}');
    expect(screen.getByRole('tab', { name: /q&a/i })).toHaveFocus();

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: /all/i })).toHaveFocus();

    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: /q&a/i })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: /all/i })).toHaveAttribute('tabindex', '-1');
  });
});
