import { TARGETS } from './constants.js';

/** Upper limit of the target range for a time slot (the fasting slot is stricter). */
export const highLimit = (slot) => (slot === 'morning' ? TARGETS.highFasting : TARGETS.highAfterMeal);

/** 'low' | 'in_range' | 'high' for a reading. */
export function getStatus(slot, value) {
  if (value < TARGETS.low) return 'low';
  if (value > highLimit(slot)) return 'high';
  return 'in_range';
}

/** Adds the `status` field the UI uses for colour coding. */
export const withStatus = (reading) => ({ ...reading, status: getStatus(reading.slot, reading.value) });

/** Estimated A1c (%) from an average glucose in mg/dl: eAG formula, rounded to 1 decimal. */
export function estimateA1c(average) {
  if (average === null || average === undefined) return null;
  return Math.round(((average + 46.7) / 28.7) * 10) / 10;
}
