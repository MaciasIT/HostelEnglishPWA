import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { localDay } from './localDay';

const previous = process.env.TZ;
beforeAll(() => {
  process.env.TZ = 'Europe/Madrid';
});
afterAll(() => {
  if (previous === undefined) delete process.env.TZ;
  else process.env.TZ = previous;
});

describe('localDay en España', () => {
  it.each([
    ['invierno, 0:30', '2027-01-14T23:30:00Z', '2027-01-15'],
    ['invierno, 23:30', '2027-01-15T22:30:00Z', '2027-01-15'],
    ['verano, 0:30', '2027-07-14T22:30:00Z', '2027-07-15'],
    ['verano, 1:59', '2027-07-14T23:59:00Z', '2027-07-15'],
    ['verano, 23:30', '2027-07-15T21:30:00Z', '2027-07-15'],
    ['Nochevieja, 0:10', '2026-12-31T23:10:00Z', '2027-01-01'],
  ])('%s', (_name, utc, day) => {
    expect(localDay(new Date(utc))).toBe(day);
  });
});
