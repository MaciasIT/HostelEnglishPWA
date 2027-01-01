import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { canUseAi, readRoleplayMode, saveRoleplayMode } from './roleplayMode';

beforeEach(() => {
  const data = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => data.set(k, v),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('modo del roleplay', () => {
  it('empieza siempre con guion: la IA se elige', () => {
    expect(readRoleplayMode()).toBe('script');
  });
  it('recuerda la elección e ignora valores raros', () => {
    saveRoleplayMode('ai');
    expect(readRoleplayMode()).toBe('ai');
    localStorage.setItem('hostel-roleplay-mode', 'otro');
    expect(readRoleplayMode()).toBe('script');
  });
  it('los casos de alergia van siempre con guion', () => {
    for (const key of ['pm03_nut_allergy', 'pm03_anaphylaxis_112', 'restaurant', 'tapas_allergens', 'twist:sudden_allergy']) {
      expect(canUseAi(key), key).toBe(false);
    }
    expect(canUseAi('checkin')).toBe(true);
    expect(canUseAi('twist:cold_plate')).toBe(true);
  });
});
