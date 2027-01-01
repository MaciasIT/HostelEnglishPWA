import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { del, set } from '@/db';
import { readPersistedState } from './persistStorage';
import { isDue, type ReviewItem } from '@/services/fsrsScheduler';

const KEY = 'test-review-persistence';
const good: ReviewItem = {
  id: '1', dueDate: '2099-01-01T10:00:00.000Z', lastReview: '2098-12-01T10:00:00.000Z',
  difficulty: 5, stability: 31, retrievability: 0.9, lapses: 0, reps: 4, state: 'review',
};
const load = async (state: object) => {
  await set(KEY, { state: { version: 1, ...state }, version: 0 });
  return JSON.parse((await readPersistedState(KEY))!).state;
};

describe('fichas de repaso al recargar', () => {
  beforeEach(() => del(KEY));

  it('conserva fecha y último repaso', async () => {
    const state = await load({ reviewItems: { '1': good } });
    expect(state.reviewItems).toEqual({ '1': good });
  });

  it('una ficha rota no se lleva por delante a las demás', async () => {
    const state = await load({
      reviewItems: { '1': good, '2': { ...good, id: '2', stability: null }, '3': { ...good, id: '3', dueDate: 'nope' } },
    });
    expect(state.reviewItems).toEqual({ '1': good });
  });

  it('quien ya tenía progreso recibe sus fichas', async () => {
    const state = await load({ progress: { '5': 2, '6': 0 } });
    expect(Object.keys(state.reviewItems)).toEqual(['5']);
    expect(isDue(state.reviewItems['5'])).toBe(true);
  });
});

describe('ronda de «Mi turno» al recargar', () => {
  beforeEach(() => del(KEY));
  const shift = {
    day: '2027-01-15', role: 'bar', language: 'en', step: 'phrases',
    phraseIds: ['1', '2'], listeningId: '1', situationId: 'order_taking', queue: ['2'], repeated: [],
  };

  it('sigue en la misma frase', async () => {
    const state = await load({ shift, recentSituations: ['checkin'] });
    expect(state.shift).toEqual(shift);
    expect(state.recentSituations).toEqual(['checkin']);
  });

  it('una ronda rota se descarta y lo demás queda intacto', async () => {
    const examHistory = [{ date: '2026-12-01', score: 8, total: 10 }];
    const state = await load({
      shift: { ...shift, queue: 7 }, reviewItems: { '1': good }, progress: { '1': 2 }, examHistory,
    });
    expect(state.shift).toBeNull();
    expect(state).toMatchObject({ reviewItems: { '1': good }, progress: { '1': 2 }, examHistory });
  });
});
