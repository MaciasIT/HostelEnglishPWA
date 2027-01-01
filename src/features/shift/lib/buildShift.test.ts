import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Conversation, JobRole, Phrase } from '@/store/types';
import { parseScenarios } from '@/features/roleplay/schema';
import { migrateFromProgress, scheduleNextReview, type ReviewItem } from '@/services/fsrsScheduler';
import { roleMatchesCategory } from '@/utils/roleFilter';
import { buildShift, rememberSituation, type ShiftInput } from './buildShift';

const data = (file: string) => JSON.parse(readFileSync(resolve(__dirname, '../../../../public/data', file), 'utf8'));
const phrases = (data('hostelenglish_dataset_clean.json') as { phrases: Phrase[] }).phrases;
const scenarios = parseScenarios(data('roleplays.json'));
const conversations = (data('conversations_extended_v4.json') as { conversations: Conversation[] }).conversations;

const NOW = new Date(2027, 0, 15, 7, 55);
const DAY = 86_400_000;
const daysFromNow = (days: number) => new Date(NOW.getTime() + days * DAY);
const byId = new Map(phrases.map((p) => [String(p.id), p]));
const ownOf = (role: JobRole) =>
  phrases.filter((p) => roleMatchesCategory(role, p.categoria) && p.categoria !== 'General');

const due = (phrase: Phrase, days: number): ReviewItem => ({
  ...migrateFromProgress(String(phrase.id), 2, daysFromNow(days)),
  lastReview: daysFromNow(days - 7).toISOString(),
});
const items = (...list: ReviewItem[]) => Object.fromEntries(list.map((i) => [i.id, i]));
const input = (over: Partial<ShiftInput> = {}): ShiftInput => ({
  phrases,
  reviewItems: {},
  scenarios,
  conversations,
  role: 'recepcion',
  language: 'en',
  now: NOW,
  recentSituations: [],
  random: () => 0.37,
  ...over,
});

const ROLES: JobRole[] = ['recepcion', 'bar', 'restaurante', 'limpieza', 'mantenimiento', 'general'];

describe('buildShift', () => {
  it.each(ROLES.flatMap((role) => (['en', 'eu'] as const).map((language) => ({ role, language }))))(
    'con los datos reales, $role en $language: 5 frases distintas de su puesto, 1 escucha y 1 situación',
    ({ role, language }) => {
      const shift = buildShift(input({ role, language }))!;
      expect(new Set(shift.phraseIds).size).toBe(5);
      expect(shift.phraseIds.every((id) => roleMatchesCategory(role, byId.get(id)!.categoria))).toBe(true);
      expect(shift.phraseIds).toContain(shift.listeningId);
      if (language === 'en') {
        const scenario = scenarios.find((s) => s.key === shift.situationId)!;
        if (role !== 'general') expect(scenario.department).toBe(role);
      } else {
        const dialogue = conversations.find((c) => String(c.id) === shift.situationId)!;
        expect(roleMatchesCategory(role, dialogue.categoria)).toBe(true);
      }
    },
  );

  it('con 8 pendientes salen las 5 más atrasadas, en orden', () => {
    const own = ownOf('bar').slice(0, 8);
    const shift = buildShift(input({ role: 'bar', reviewItems: items(...own.map((p, i) => due(p, -i))) }))!;
    expect(shift.phraseIds).toEqual([7, 6, 5, 4, 3].map((i) => String(own[i].id)));
  });

  it('con 2 pendientes, esas 2 y 3 nuevas de la categoría propia', () => {
    const [a, b, later] = ownOf('limpieza');
    const shift = buildShift(
      input({ role: 'limpieza', reviewItems: items(due(a, -1), due(b, 0), due(later, 9)) }),
    )!;
    expect(shift.phraseIds.slice(0, 2)).toEqual([String(a.id), String(b.id)]);
    expect(shift.phraseIds).not.toContain(String(later.id));
    expect(shift.phraseIds.every((id) => byId.get(id)!.categoria === 'Limpieza')).toBe(true);
  });

  it('las pendientes de otro puesto no entran', () => {
    const other = ownOf('mantenimiento')[0];
    const shift = buildShift(input({ role: 'bar', reviewItems: items(due(other, -3)) }))!;
    expect(shift.phraseIds).not.toContain(String(other.id));
  });

  it('sin nuevas propias, tira de las generales', () => {
    const studied = ownOf('mantenimiento').map((p) => due(p, 20));
    const shift = buildShift(input({ role: 'mantenimiento', reviewItems: items(...studied) }))!;
    expect(shift.phraseIds.every((id) => byId.get(id)!.categoria === 'General')).toBe(true);
  });

  it('con todo el puesto estudiado, adelanta lo que antes vence', () => {
    const all = phrases.filter((p) => roleMatchesCategory('mantenimiento', p.categoria));
    const shift = buildShift(
      input({ role: 'mantenimiento', reviewItems: items(...all.map((p, i) => due(p, 30 - (i % 25)))) }),
    )!;
    expect(new Set(shift.phraseIds).size).toBe(5);
  });

  it('otra ronda el mismo día no repite las frases ya hechas', () => {
    const first = buildShift(input({ role: 'bar' }))!;
    const done = first.phraseIds.map(
      (id) => scheduleNextReview(migrateFromProgress(id, 0, NOW), 'again', NOW).item,
    );
    const second = buildShift(input({ role: 'bar', reviewItems: items(...done) }))!;
    expect(second.phraseIds.filter((id) => first.phraseIds.includes(id))).toEqual([]);
  });

  it('la escucha es corta si hay alguna corta', () => {
    const long = phrases.filter((p) => p.categoria === 'Recepción' && p.en.split(' ').length > 12).slice(0, 4);
    const short = phrases.find((p) => p.categoria === 'Recepción' && p.en.split(' ').length < 6)!;
    const shift = buildShift(input({ reviewItems: items(...[...long, short].map((p) => due(p, -1))) }))!;
    expect(shift.listeningId).toBe(String(short.id));
  });

  it('en diez rondas, Recepción recorre sus 4 situaciones antes de repetir', () => {
    let recentSituations: string[] = [];
    const seen: string[] = [];
    for (let i = 0; i < 10; i++) {
      const { situationId } = buildShift(input({ recentSituations, random: () => (i * 0.31) % 1 }))!;
      seen.push(situationId);
      recentSituations = rememberSituation(recentSituations, situationId);
    }
    expect(new Set(seen.slice(0, 4)).size).toBe(4);
    for (let i = 1; i < seen.length; i++) expect(seen[i]).not.toBe(seen[i - 1]);
  });

  it('en euskera, Recepción atiende a huéspedes y no quejas de la comida', () => {
    for (let i = 0; i < 40; i++) {
      const { situationId } = buildShift(input({ language: 'eu', random: () => i / 40 }))!;
      const { dialogue } = conversations.find((c) => String(c.id) === situationId)!;
      expect(dialogue.map((t) => t.speaker)).toContain('Huésped');
    }
  });

  it('sin frases o sin situaciones cargadas, no hay ronda', () => {
    expect(buildShift(input({ phrases: [] }))).toBeNull();
    expect(buildShift(input({ scenarios: [] }))).toBeNull();
  });
});
