import AppError from '../utils/AppError.js';
import { SLOT_KEYS, MIN_VALUE, MAX_VALUE } from '../utils/constants.js';
import { isValidDate, today } from '../utils/dates.js';

const isBlank = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

/**
 * Validates the fields of a reading and returns them in clean form.
 * Throws an AppError (400) with a user-friendly message on the first rule that fails.
 * The "one per slot" and "max 4 per day" rules need the database, so they live in the service.
 */
export function validateReading({ date, slot, value }, todayDate = today()) {
  if (isBlank(value)) throw new AppError('Please enter a glucose value.');

  const number = typeof value === 'string' ? Number(value) : value;
  if (typeof number !== 'number' || !Number.isFinite(number)) {
    throw new AppError('Value must be a whole number.');
  }
  if (!Number.isInteger(number) || number < MIN_VALUE || number > MAX_VALUE) {
    throw new AppError(`Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`);
  }

  if (!isValidDate(date)) throw new AppError('Please enter a valid date.');
  if (date > todayDate) throw new AppError('Date cannot be in the future.'); // ISO strings compare correctly

  if (!SLOT_KEYS.includes(slot)) throw new AppError('Please select a valid time slot.');

  return { date, slot, value: number };
}
