import { describe, it, expect } from 'vitest';
import { formatNextReview } from './formatNextReview';

describe('formatNextReview', () => {
  it('cuenta días de calendario, no bloques de 24 horas', () => {
    const now = new Date(2026, 10, 1, 23, 0);
    const at = (day: number, hour: number) => new Date(2026, 10, day, hour).toISOString();
    expect(formatNextReview(at(1, 10), now)).toBe('hoy');
    expect(formatNextReview(at(2, 1), now)).toBe('mañana');
    expect(formatNextReview(at(4, 23), now)).toBe('dentro de 3 días');
  });
});
