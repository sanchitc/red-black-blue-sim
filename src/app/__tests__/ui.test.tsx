import { render, screen, fireEvent } from '@testing-library/react';
import App from '../App';
import { describe, it, expect } from 'vitest';

describe('UI critical flows', () => {
  it('Blue bet option disabled in BLUE_BARRIER preset', () => {
    render(<App />);
    // select Intermediate preset (BLUE_BARRIER)
    const select = screen.getByLabelText('Mode preset');
    fireEvent.change(select, { target: { value: 'Intermediate' } });

    // Blue radio should be disabled
    const blue = screen.getByLabelText('Bet on Blue', { selector: 'input[type="radio"]' }) as HTMLInputElement;
    expect(blue.disabled).toBe(true);
  });
});
