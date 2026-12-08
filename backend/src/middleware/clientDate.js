import { isPlausibleClientDate, today } from '../utils/dates.js';

/**
 * Sets req.today to the user's local date, sent by the browser in the X-Client-Date header.
 * Falls back to the server's date when the header is missing or not a plausible local date.
 */
export default function clientDate(req, res, next) {
  const header = req.get('x-client-date');
  req.today = isPlausibleClientDate(header) ? header : today();
  next();
}
