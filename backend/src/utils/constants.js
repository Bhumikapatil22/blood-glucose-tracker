// Slot keys are stored in the database; labels are used in error messages.
export const SLOTS = {
  morning: 'Morning (fasting)',
  after_breakfast: 'After breakfast',
  after_lunch: 'After lunch',
  after_dinner: 'After dinner',
};

export const SLOT_KEYS = Object.keys(SLOTS);

export const MIN_VALUE = 40;
export const MAX_VALUE = 600;
export const MAX_READINGS_PER_DAY = 4;

// Target ranges in mg/dl (common ADA self-monitoring targets). This is guidance for the
// colour coding and the in-range statistic, not medical advice.
export const TARGETS = {
  low: 70, // below this is low (hypoglycaemia)
  highFasting: 130, // above this before breakfast is high
  highAfterMeal: 180, // above this after a meal is high
};
