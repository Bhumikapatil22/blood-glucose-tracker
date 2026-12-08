import * as readingRepository from '../repositories/reading.repository.js';
import { validateReading } from '../validators/reading.validator.js';
import AppError from '../utils/AppError.js';
import { withStatus } from '../utils/glucose.js';
import { today } from '../utils/dates.js';
import { SLOTS, MAX_READINGS_PER_DAY } from '../utils/constants.js';

const MAX_PER_DAY_MESSAGE = `You can add only ${MAX_READINGS_PER_DAY} readings per day.`;
const duplicateMessage = (slot) => {
  const label = SLOTS[slot];
  const article = /^[aeiou]/i.test(label) ? 'an' : 'a';
  return `You already have ${article} ${label} reading for this date.`;
};

/**
 * Rules that need the database. `excludeId` is the reading being edited (if any),
 * so it doesn't count against itself.
 */
async function assertCanSave(userId, { date, slot }, excludeId = null) {
  if ((await readingRepository.countByDate(userId, date, excludeId)) >= MAX_READINGS_PER_DAY) {
    throw new AppError(MAX_PER_DAY_MESSAGE, 409);
  }
  if (await readingRepository.slotExists(userId, date, slot, excludeId)) {
    throw new AppError(duplicateMessage(slot), 409);
  }
}

/** The unique constraint is the safety net if two requests slip past the checks above. */
function translateDbError(err, slot) {
  if (err.code === '23505') return new AppError(duplicateMessage(slot), 409);
  return err;
}

export async function list(userId, { page, limit }) {
  const { readings, total } = await readingRepository.findAll(userId, { limit, offset: (page - 1) * limit });
  return { readings: readings.map(withStatus), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

/** `todayDate` is the user's local date (see middleware/clientDate.js). */
export async function create(userId, input, todayDate = today()) {
  const reading = validateReading(input, todayDate);
  await assertCanSave(userId, reading);
  try {
    return withStatus(await readingRepository.create(userId, reading));
  } catch (err) {
    throw translateDbError(err, reading.slot);
  }
}

export async function update(userId, id, input, todayDate = today()) {
  const existing = await readingRepository.findById(userId, id);
  if (!existing) throw new AppError('Reading not found.', 404);

  // Fields that are not sent keep their current value.
  const reading = validateReading({ ...existing, ...input }, todayDate);
  await assertCanSave(userId, reading, id);
  try {
    return withStatus(await readingRepository.update(userId, id, reading));
  } catch (err) {
    throw translateDbError(err, reading.slot);
  }
}

export async function remove(userId, id) {
  const deleted = await readingRepository.remove(userId, id);
  if (!deleted) throw new AppError('Reading not found.', 404);
}
