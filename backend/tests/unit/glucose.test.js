import { estimateA1c, getStatus, withStatus } from '../../src/utils/glucose.js';

describe('getStatus', () => {
  it.each([
    ['morning', 69, 'low'],
    ['morning', 70, 'in_range'],
    ['morning', 130, 'in_range'],
    ['morning', 131, 'high'],
    ['after_breakfast', 131, 'in_range'], // after a meal the limit is higher
    ['after_lunch', 180, 'in_range'],
    ['after_dinner', 181, 'high'],
    ['after_dinner', 55, 'low'],
  ])('%s %i mg/dl is %s', (slot, value, expected) => {
    expect(getStatus(slot, value)).toBe(expected);
  });
});

describe('withStatus', () => {
  it('adds the status and keeps the other fields', () => {
    expect(withStatus({ id: 1, slot: 'morning', value: 150 })).toEqual({ id: 1, slot: 'morning', value: 150, status: 'high' });
  });
});

describe('estimateA1c', () => {
  it('uses the eAG formula, rounded to 1 decimal', () => {
    expect(estimateA1c(154)).toBe(7); // (154 + 46.7) / 28.7 = 6.99
    expect(estimateA1c(100)).toBe(5.1);
  });

  it('is null without data', () => {
    expect(estimateA1c(null)).toBeNull();
  });
});
