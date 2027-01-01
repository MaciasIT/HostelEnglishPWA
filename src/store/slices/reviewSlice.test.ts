import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { create } from 'zustand';
import { createReviewSlice, type ReviewSlice } from '@/store/slices/reviewSlice';

const buildStore = () => create<ReviewSlice>()((...a) => createReviewSlice(...a));

describe('reviewSlice.reviewPhrase', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 1, 10, 0));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('crea la ficha la primera vez que se valora una frase', () => {
    const store = buildStore();
    expect(store.getState().reviewItems).toEqual({});
    const item = store.getState().reviewPhrase('7', 'good');
    expect(item).toMatchObject({ id: '7', reps: 1, state: 'review' });
    expect(store.getState().reviewItems['7']).toEqual(item);
    expect(Date.parse(item.dueDate)).toBeGreaterThan(Date.now());
  });

  it('acertar otra vez el mismo día no aleja la frase', () => {
    const store = buildStore();
    const first = store.getState().reviewPhrase('7', 'good');
    expect(store.getState().reviewPhrase('7', 'easy')).toBe(first);
  });

  it('fallar el mismo día sí cuenta, pero solo una vez', () => {
    const store = buildStore();
    store.getState().reviewPhrase('7', 'good');
    vi.setSystemTime(new Date(2026, 10, 1, 12, 0));
    const failed = store.getState().reviewPhrase('7', 'again');
    expect(failed.lapses).toBe(1);
    expect(store.getState().reviewPhrase('7', 'again')).toBe(failed);
    expect(store.getState().reviewPhrase('7', 'good')).toBe(failed);
  });

  it('otro día vuelve a programarla', () => {
    const store = buildStore();
    const first = store.getState().reviewPhrase('7', 'good');
    vi.setSystemTime(new Date(first.dueDate));
    const second = store.getState().reviewPhrase('7', 'good');
    expect(second.reps).toBe(2);
    expect(Date.parse(second.dueDate) - Date.now()).toBeGreaterThan(Date.parse(first.dueDate) - Date.parse(first.lastReview!));
  });
});
