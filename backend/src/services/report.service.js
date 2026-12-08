import * as readingRepository from '../repositories/reading.repository.js';
import { getReportRange, isValidDate } from '../utils/dates.js';
import { estimateA1c, withStatus } from '../utils/glucose.js';
import { SLOT_KEYS } from '../utils/constants.js';
import AppError from '../utils/AppError.js';

const toNumberOrNull = (v) => (v === null ? null : Number(v));

/**
 * Pivots readings into one row per day with a column per slot (null when that slot has no reading),
 * the shape a line chart needs: [{ date: '2026-10-01', morning: 98, after_breakfast: null, ... }, ...]
 */
function buildTrend(rows) {
  const byDate = new Map();
  for (const { date, slot, value } of rows) {
    if (!byDate.has(date)) byDate.set(date, { date, ...Object.fromEntries(SLOT_KEYS.map((key) => [key, null])) });
    byDate.get(date)[slot] = value;
  }
  return [...byDate.values()];
}

/**
 * Builds a report for the given type ('daily' | 'month-to-date' | 'monthly')
 * relative to the selected date. With no readings, stats are null and count is 0.
 *
 * Every report has count/highest/lowest/average and `inRangePercent` (share of readings inside
 * the target range). Daily adds the day's readings; the two month reports add a per-day `trend`
 * and an estimated A1c.
 */
export async function getReport(userId, type, selectedDate) {
  if (!isValidDate(selectedDate)) throw new AppError('Please provide a valid date (YYYY-MM-DD).');
  const range = getReportRange(type, selectedDate);
  if (!range) throw new AppError('Unknown report type.', 404);

  const stats = await readingRepository.getStats(userId, range.from, range.to);
  const average = toNumberOrNull(stats.average);
  const report = {
    type,
    from: range.from,
    to: range.to,
    count: stats.count,
    highest: toNumberOrNull(stats.highest),
    lowest: toNumberOrNull(stats.lowest),
    average,
    inRangePercent: stats.count === 0 ? null : Math.round((stats.in_range / stats.count) * 100),
  };

  if (type === 'daily') {
    report.readings = (await readingRepository.findByDate(userId, selectedDate)).map(withStatus);
  } else {
    report.estimatedA1c = estimateA1c(average);
    report.trend = buildTrend(await readingRepository.findInRange(userId, range.from, range.to));
  }
  return report;
}
