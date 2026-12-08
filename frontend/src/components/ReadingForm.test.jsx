import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import toast, { Toaster } from 'react-hot-toast';
import { vi } from 'vitest';
import ReadingForm from './ReadingForm';

// Messages are shown as toasts, so the <Toaster /> must be rendered next to the form.
const setup = (onSubmit = vi.fn().mockResolvedValue()) => {
  render(
    <>
      <ReadingForm onSubmit={onSubmit} />
      <Toaster />
    </>
  );
  return { onSubmit, user: userEvent.setup() };
};

const valueInput = () => screen.getByLabelText(/value/i);
const submitButton = () => screen.getByRole('button', { name: /add reading/i });

beforeEach(() => toast.remove()); // toasts live in a global store: start every test with none

describe('ReadingForm', () => {
  it('asks for a value when it is empty and does not submit', async () => {
    const { onSubmit, user } = setup();
    await user.click(submitButton());

    expect(await screen.findByText('Please enter a glucose value.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each(['39', '601', '120.5'])('rejects %s as out of range', async (value) => {
    const { onSubmit, user } = setup();
    await user.type(valueInput(), value);
    await user.click(submitButton());

    expect(await screen.findByText('Value must be between 40 and 600 mg/dl.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects a future date', async () => {
    const { onSubmit, user } = setup();
    await user.type(valueInput(), '110');
    // Local date, like the form uses (toISOString() is UTC and can still be "today" late/early in the day).
    const next = new Date();
    next.setDate(next.getDate() + 1);
    const tomorrow = [next.getFullYear(), next.getMonth() + 1, next.getDate()]
      .map((n) => String(n).padStart(2, '0'))
      .join('-');
    const dateInput = screen.getByLabelText(/date/i);
    await user.clear(dateInput);
    await user.type(dateInput, tomorrow);
    await user.click(submitButton());

    expect(await screen.findByText('Date cannot be in the future.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits a valid reading with a numeric value and clears the value field', async () => {
    const { onSubmit, user } = setup();
    await user.selectOptions(screen.getByLabelText(/time slot/i), 'after_lunch');
    await user.type(valueInput(), '145');
    await user.click(submitButton());

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ slot: 'after_lunch', value: 145 }));
    expect(valueInput()).toHaveValue(null);
    expect(screen.queryByText(/glucose value|between 40 and 600|in the future/)).not.toBeInTheDocument();
  });

  it('shows the API error message in a toast when saving fails', async () => {
    const error = { response: { data: { message: 'You already have an After lunch reading for this date.' } } };
    const { user } = setup(vi.fn().mockRejectedValue(error));
    await user.type(valueInput(), '145');
    await user.click(submitButton());

    expect(await screen.findByText('You already have an After lunch reading for this date.')).toBeInTheDocument();
  });
});
