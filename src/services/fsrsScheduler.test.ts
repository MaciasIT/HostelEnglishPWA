import { describe, it, expect } from 'vitest';
import {
  scheduleNextReview,
  migrateFromProgress,
  backfillFromProgress,
  isDue,
  BACKFILL_PER_DAY,
  type ReviewItem,
  type Rating,
} from '@/services/fsrsScheduler';
import { ReviewItemSchema } from '@/models/schemas';

const DAY = 86_400_000;
const RATINGS: Rating[] = ['again', 'hard', 'good', 'easy'];

function makeItem(overrides: Partial<ReviewItem> = {}): ReviewItem {
  return {
    id: 'phrase-1',
    dueDate: '2026-11-01T10:00:00.000Z',
    lastReview: '2026-10-22T10:00:00.000Z',
    difficulty: 5,
    stability: 10,
    retrievability: 0.9,
    lapses: 0,
    reps: 1,
    state: 'review',
    ...overrides,
  };
}

const newItem = () => migrateFromProgress('p', 0);
const daysBetween = (from: Date, iso: string) => Math.round((Date.parse(iso) - from.getTime()) / DAY);

describe('scheduleNextReview', () => {
  it('repasando a tiempo, cada intervalo es mayor que el anterior', () => {
    let item = newItem();
    let now = new Date('2026-11-01T10:00:00Z');
    const intervals: number[] = [];
    for (let i = 0; i < 5; i++) {
      item = scheduleNextReview(item, 'good', now).item;
      intervals.push(daysBetween(now, item.dueDate));
      now = new Date(item.dueDate);
    }
    for (let i = 1; i < intervals.length; i++) expect(intervals[i]).toBeGreaterThan(intervals[i - 1]);
  });

  it('nunca produce NaN ni datos fuera de esquema: antes, a tiempo o muy tarde', () => {
    const due = Date.parse(makeItem().dueDate);
    for (const offset of [-30, -10, -5, -1, 0, 1, 400]) {
      for (const rating of RATINGS) {
        for (const stability of [0, 0.1, 10]) {
          const { item } = scheduleNextReview(makeItem({ stability }), rating, new Date(due + offset * DAY));
          expect(ReviewItemSchema.safeParse(item).success, `${offset}/${rating}/${stability}`).toBe(true);
          expect(Date.parse(item.dueDate)).toBeGreaterThan(due + offset * DAY);
        }
      }
    }
  });

  it('guarda fechas ISO que sobreviven a una recarga y dan el mismo resultado', () => {
    const now = new Date('2026-11-01T10:00:00Z');
    const { item } = scheduleNextReview(newItem(), 'good', now);
    expect(item.lastReview).toBe(now.toISOString());
    const reloaded = ReviewItemSchema.parse(JSON.parse(JSON.stringify(item)));
    expect(reloaded).toEqual(item);
    const later = new Date(item.dueDate);
    expect(scheduleNextReview(reloaded, 'good', later)).toEqual(scheduleNextReview(item, 'good', later));
  });

  it('fichas antiguas sin lastReview: lo deduce y el intervalo crece', () => {
    const old = makeItem({ lastReview: undefined });
    const now = new Date(old.dueDate);
    const { item } = scheduleNextReview(old, 'good', now);
    expect(daysBetween(now, item.dueDate)).toBeGreaterThan(10);
  });

  it('a mejor nota, más tarde vuelve; al fallar vuelve antes', () => {
    const now = new Date(makeItem().dueDate);
    const days = RATINGS.map((r) => daysBetween(now, scheduleNextReview(makeItem(), r, now).item.dueDate));
    expect(days).toEqual([...days].sort((a, b) => a - b));
    expect(new Set(days).size).toBe(4);
    expect(days[0]).toBeLessThan(10);
  });

  it('un fallo suma una caída; un acierto no', () => {
    const now = new Date(makeItem().dueDate);
    const failed = scheduleNextReview(makeItem(), 'again', now).item;
    expect(failed.lapses).toBe(1);
    expect(failed.state).toBe('relearning');
    for (const r of ['hard', 'good', 'easy'] as Rating[]) {
      const ok = scheduleNextReview(makeItem({ lapses: 1 }), r, now).item;
      expect(ok.lapses).toBe(1);
      expect(ok.state).toBe('review');
      expect(ok.reps).toBe(2);
    }
  });

  it('ninguna frase se aleja mucho más de un año', () => {
    const now = new Date(makeItem().dueDate);
    const { item } = scheduleNextReview(makeItem({ stability: 5000 }), 'easy', now);
    expect(daysBetween(now, item.dueDate)).toBeLessThanOrEqual(367); // 365 + 1 día de separación entre notas
  });
});

describe('isDue', () => {
  const now = new Date(2026, 10, 2, 9, 0);
  it('toca hoy aunque la hora sea más tarde, y no si es mañana', () => {
    expect(isDue(makeItem({ dueDate: new Date(2026, 10, 2, 23, 30).toISOString() }), now)).toBe(true);
    expect(isDue(makeItem({ dueDate: new Date(2026, 10, 1, 12, 0).toISOString() }), now)).toBe(true);
    expect(isDue(makeItem({ dueDate: new Date(2026, 10, 3, 0, 0).toISOString() }), now)).toBe(false);
  });
  it('una ficha nunca estudiada o con fecha rota no es un repaso pendiente', () => {
    expect(isDue(makeItem({ reps: 0, state: 'new' }), now)).toBe(false);
    expect(isDue(makeItem({ dueDate: 'nope' }), now)).toBe(false);
  });
});

describe('migración desde los niveles antiguos', () => {
  it('a más nivel, más estabilidad; el nivel 2 ya no se trata como nuevo', () => {
    const [l0, l1, l2, l3] = [0, 1, 2, 3].map((l) => migrateFromProgress('p', l));
    expect(l0).toMatchObject({ state: 'new', reps: 0 });
    expect(l1).toMatchObject({ state: 'learning', reps: 1 });
    expect(l2).toMatchObject({ state: 'review', reps: 2 });
    expect(l3).toMatchObject({ state: 'review', reps: 3, stability: 21 });
    expect(l2.stability).toBeGreaterThan(l1.stability);
    expect(l3.stability).toBeGreaterThan(l2.stability);
  });

  it('crea las fichas que faltan, repartidas por días, sin tocar las existentes', () => {
    const now = new Date('2026-11-01T10:00:00Z');
    const progress: Record<string, number> = { kept: 2, zero: 0, stale: 2 };
    for (let i = 0; i < BACKFILL_PER_DAY * 2; i++) progress[`p${i}`] = 1;
    const kept = makeItem({ id: 'kept' });
    const stale = { ...newItem(), id: 'stale' };
    const items = backfillFromProgress(progress, { kept, stale }, now);

    expect(items.kept).toBe(kept);
    expect(items.zero).toBeUndefined();
    expect(items.stale.reps).toBe(2);
    expect(Object.values(items).filter((i) => i !== kept && isDue(i, now))).toHaveLength(BACKFILL_PER_DAY);
    expect(backfillFromProgress(progress, items, now)).toBe(items);
  });
});
