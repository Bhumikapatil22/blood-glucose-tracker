// Slot values match the API / database; labels are what the user sees.
export const SLOTS = [
  { value: 'morning', label: 'Morning (fasting)', short: 'Fasting', color: '#0ea5e9' },
  { value: 'after_breakfast', label: 'After breakfast', short: 'Breakfast', color: '#f59e0b' },
  { value: 'after_lunch', label: 'After lunch', short: 'Lunch', color: '#10b981' },
  { value: 'after_dinner', label: 'After dinner', short: 'Dinner', color: '#8b5cf6' },
];

export const SLOT_LABELS = Object.fromEntries(SLOTS.map((s) => [s.value, s.label]));

export const STATUS_LABELS = { low: 'Low', in_range: 'In range', high: 'High' };

export const MIN_VALUE = 40;
export const MAX_VALUE = 600;
