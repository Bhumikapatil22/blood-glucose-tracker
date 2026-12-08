import { isValidDate, getReportRange, isPlausibleClientDate } from '../../src/utils/dates.js';

describe('isValidDate', () => {
  it('accepts real calendar dates', () => {
    expect(isValidDate('2026-10-15')).toBe(true);
    expect(isValidDate('2028-02-29')).toBe(true); // leap year
  });

  it('rejects wrong formats and impossible dates', () => {
    expect(isValidDate('2026-02-30')).toBe(false);
    expect(isValidDate('2027-02-29')).toBe(false);
    expect(isValidDate('15-10-2026')).toBe(false);
    expect(isValidDate('')).toBe(false);
    expect(isValidDate(undefined)).toBe(false);
  });
});

describe('getReportRange (selected date 15 Oct 2026)', () => {
  it('daily is the selected date only', () => {
    expect(getReportRange('daily', '2026-10-15')).toEqual({ from: '2026-10-15', to: '2026-10-15' });
  });

  it('month-to-date runs from the 1st to the selected date', () => {
    expect(getReportRange('month-to-date', '2026-10-15')).toEqual({ from: '2026-10-01', to: '2026-10-15' });
  });

  it('monthly is the whole previous month', () => {
    expect(getReportRange('monthly', '2026-10-15')).toEqual({ from: '2026-09-01', to: '2026-09-30' });
  });

  it('monthly handles January (previous month is December of last year)', () => {
    expect(getReportRange('monthly', '2027-01-10')).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });

  it('monthly handles a leap-year February', () => {
    expect(getReportRange('monthly', '2028-03-05')).toEqual({ from: '2028-02-01', to: '2028-02-29' });
  });

  it('returns null for an unknown report type', () => {
    expect(getReportRange('weekly', '2026-10-15')).toBeNull();
  });
});

describe('isPlausibleClientDate', () => {
  it('accepts the reference date and its neighbours (timezones ahead of / behind UTC)', () => {
    expect(isPlausibleClientDate('2026-10-15', '2026-10-15')).toBe(true);
    expect(isPlausibleClientDate('2026-10-16', '2026-10-15')).toBe(true);
    expect(isPlausibleClientDate('2026-10-14', '2026-10-15')).toBe(true);
    expect(isPlausibleClientDate('2026-11-01', '2026-10-31')).toBe(true); // across a month boundary
  });

  it('rejects dates that no timezone could have, and invalid input', () => {
    expect(isPlausibleClientDate('2026-10-17', '2026-10-15')).toBe(false);
    expect(isPlausibleClientDate('2026-10-12', '2026-10-15')).toBe(false);
    expect(isPlausibleClientDate('nope', '2026-10-15')).toBe(false);
    expect(isPlausibleClientDate(undefined, '2026-10-15')).toBe(false);
  });
});
