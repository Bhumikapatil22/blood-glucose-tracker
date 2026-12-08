import { validateReading } from '../../src/validators/reading.validator.js';

const TODAY = '2026-10-15';
const valid = { date: '2026-10-15', slot: 'morning', value: 110 };
const check = (overrides) => () => validateReading({ ...valid, ...overrides }, TODAY);

describe('validateReading', () => {
  it('returns clean data for a valid reading', () => {
    expect(validateReading(valid, TODAY)).toEqual(valid);
  });

  it('accepts a numeric string and converts it to a number', () => {
    expect(validateReading({ ...valid, value: '110' }, TODAY).value).toBe(110);
  });

  it.each([undefined, null, ''])('requires a value (%p)', (value) => {
    expect(check({ value })).toThrow('Please enter a glucose value.');
  });

  it.each([39, 601, 0, -5])('rejects %p as out of range', (value) => {
    expect(check({ value })).toThrow('Value must be between 40 and 600 mg/dl.');
  });

  it('accepts the boundary values 40 and 600', () => {
    expect(check({ value: 40 })).not.toThrow();
    expect(check({ value: 600 })).not.toThrow();
  });

  it('rejects decimals and non-numeric text', () => {
    expect(check({ value: 120.5 })).toThrow('Value must be between 40 and 600 mg/dl.');
    expect(check({ value: 'abc' })).toThrow('Value must be a whole number.');
  });

  it('rejects a date in the future but allows today and the past', () => {
    expect(check({ date: '2026-10-16' })).toThrow('Date cannot be in the future.');
    expect(check({ date: '2026-10-15' })).not.toThrow();
    expect(check({ date: '2020-01-01' })).not.toThrow();
  });

  it('rejects an invalid date', () => {
    expect(check({ date: '2026-02-30' })).toThrow('Please enter a valid date.');
    expect(check({ date: undefined })).toThrow('Please enter a valid date.');
  });

  it('rejects an unknown slot', () => {
    expect(check({ slot: 'midnight' })).toThrow('Please select a valid time slot.');
  });
});
