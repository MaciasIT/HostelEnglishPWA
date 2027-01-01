import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Phrase } from '@/store/types';
import { getTargetText } from '@/utils/language';
import { normalizeText } from '@/utils/normalize';
import { buildExamOptions } from './examOptions';

const raw = (
  JSON.parse(
    readFileSync(resolve(__dirname, '../../../../public/data/hostelenglish_dataset_clean.json'), 'utf8'),
  ) as { phrases: Phrase[] }
).phrases;

const p = (id: number, es: string, en: string, categoria = 'Bar'): Phrase => ({ id, es, en, categoria });

describe('buildExamOptions', () => {
  it.each(['en', 'eu'])('con las frases reales (%s): 4 distintas, una correcta y falsas de su categoría', (lang) => {
    const problems: string[] = [];
    const byCategory = new Map<string | undefined, Set<string>>();
    for (const f of raw) {
      const texts = byCategory.get(f.categoria) ?? new Set<string>();
      byCategory.set(f.categoria, texts.add(getTargetText(f, lang)));
    }
    for (const target of raw) {
      const options = buildExamOptions(target, raw, lang);
      const correct = getTargetText(target, lang);
      const falses = options.filter((o) => o !== correct);
      const sameCategory = byCategory.get(target.categoria)!;
      if (new Set(options.map(normalizeText)).size !== 4) problems.push(`${target.id}: repetidas`);
      if (falses.length !== 3) problems.push(`${target.id}: ${falses.length} falsas`);
      if (!falses.every((o) => sameCategory.has(o))) problems.push(`${target.id}: otra categoría`);
    }
    expect(problems).toEqual([]);
  });

  it('las falsas se parecen en longitud a la correcta', () => {
    const word = (i: number) => String.fromCharCode(97 + (i % 26)).repeat(4);
    const text = (seed: number, length: number) =>
      Array.from({ length }, (_, i) => `${word(seed)}${word(seed + i)}`).join(' ');
    const short = Array.from({ length: 15 }, (_, i) => p(i, text(i, 1), text(i, 1)));
    const long = Array.from({ length: 15 }, (_, i) => p(100 + i, text(i, 8), text(i, 8)));
    const all = [...short, ...long];
    expect(buildExamOptions(long[0], all, 'en').every((o) => o.length > 40)).toBe(true);
    expect(buildExamOptions(short[0], all, 'en').every((o) => o.length < 20)).toBe(true);
  });

  it('si la correcta es una pregunta, prefiere falsas que también lo sean', () => {
    const target = p(1, '¿Algo más?', 'Anything else?');
    const phrases = [
      target,
      ...['Still water?', 'Red or white?', 'Cash or card?'].map((en, i) => p(10 + i, `pregunta ${en}`, en)),
      ...Array.from({ length: 20 }, (_, i) => p(50 + i, `frase ${i}`, `Statement ${i}x`)),
    ];
    for (let i = 0; i < 20; i++) {
      const options = buildExamOptions(target, phrases, 'en');
      expect(options.filter((o) => o.endsWith('?')).length).toBe(4);
    }
  });

  it('no ofrece como falsa otra traducción válida de la misma pregunta', () => {
    const target = p(1, '¿Quiere pagar con tarjeta?', 'Would you like to pay by card?');
    const phrases = [
      target,
      p(2, 'Quiere pagar con tarjeta', 'Do you want to pay by card?'),
      p(3, '¿Quiere pagar ahora con tarjeta?', 'Would you like to pay by card now?'),
      p(4, 'Una cerveza', 'A beer'),
      p(5, 'Dos cafés', 'Two coffees'),
      p(6, 'La cuenta', 'The bill'),
    ];
    expect(buildExamOptions(target, phrases, 'en').sort()).toEqual(
      ['A beer', 'The bill', 'Two coffees', 'Would you like to pay by card?'].sort(),
    );
  });

  it('completa con otras categorías solo si faltan', () => {
    const target = p(1, 'Una cerveza', 'A beer');
    const phrases = [target, p(2, 'Vino tinto', 'Red wine'), p(3, 'Toallas', 'Towels', 'Limpieza'), p(4, 'Llave', 'Key', 'Recepción')];
    expect(buildExamOptions(target, phrases, 'en').sort()).toEqual(['A beer', 'Key', 'Red wine', 'Towels']);
  });
});
