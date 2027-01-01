import { describe, expect, it } from 'vitest';
import { matchesDictation } from './matchesDictation';

describe('matchesDictation', () => {
  it.each([
    ['would you like a table for two', true],
    ['Would you like a teble for two?', true],
    ['Would you like the bill?', false],
    ['', false],
  ])('«%s» → %s', (answer, ok) => {
    expect(matchesDictation(answer, 'Would you like a table for two?')).toBe(ok);
  });
});
