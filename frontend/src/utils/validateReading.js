import { MIN_VALUE, MAX_VALUE } from '../constants/readings';
import { todayIso } from './date';

/**
 * Quick checks in the browser so the user gets instant feedback.
 * The API repeats these rules (and the "one per slot / 4 per day" rules) - it is the source of truth.
 * Returns an error message, or '' when the input looks fine.
 */
export function validateReading({ date, value }) {
  if (value === '' || value === null || value === undefined) return 'Please enter a glucose value.';

  const number = Number(value);
  if (!Number.isInteger(number) || number < MIN_VALUE || number > MAX_VALUE) {
    return `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`;
  }

  if (!date) return 'Please enter a valid date.';
  if (date > todayIso()) return 'Date cannot be in the future.';

  return '';
}
