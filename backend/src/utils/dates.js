// All dates are handled as 'YYYY-MM-DD' strings so there are no timezone surprises.

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const pad = (n) => String(n).padStart(2, '0');
const format = (year, month, day) => `${year}-${pad(month)}-${pad(day)}`;

/** True only for real calendar dates, e.g. '2026-02-30' is rejected. */
export function isValidDate(value) {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** Today's date (UTC) as 'YYYY-MM-DD'. */
export function utcToday() {
  const now = new Date();
  return format(now.getUTCFullYear(), now.getUTCMonth() + 1, now.getUTCDate());
}

const DAY_MS = 24 * 60 * 60 * 1000;
const toUtcMs = (iso) => Date.UTC(...iso.split('-').map((n, i) => (i === 1 ? Number(n) - 1 : Number(n))));

/**
 * The browser sends its own local date so "today" and "future" are right in every timezone.
 * Every real local date is within one day of the UTC date (UTC-12 .. UTC+14), so anything
 * further away is rejected - otherwise a client could claim a future date.
 */
export function isPlausibleClientDate(value, reference = utcToday()) {
  if (!isValidDate(value)) return false;
  return Math.abs(toUtcMs(value) - toUtcMs(reference)) <= DAY_MS;
}

/** Today's date (server local time) as 'YYYY-MM-DD'. */
export function today() {
  const now = new Date();
  return format(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/**
 * Date ranges used by the reports, relative to a selected date.
 *   daily        -> the selected date
 *   month-to-date -> 1st of the selected month .. selected date
 *   monthly      -> the whole previous month
 */
export function getReportRange(type, selectedDate) {
  const [year, month] = selectedDate.split('-').map(Number);

  switch (type) {
    case 'daily':
      return { from: selectedDate, to: selectedDate };
    case 'month-to-date':
      return { from: format(year, month, 1), to: selectedDate };
    case 'monthly': {
      const prevYear = month === 1 ? year - 1 : year;
      const prevMonth = month === 1 ? 12 : month - 1;
      const lastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate(); // day 0 = last day of prevMonth
      return { from: format(prevYear, prevMonth, 1), to: format(prevYear, prevMonth, lastDay) };
    }
    default:
      return null;
  }
}
