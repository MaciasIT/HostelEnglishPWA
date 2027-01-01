import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { composeIpa, HAND_TRANSCRIBED } from '../../scripts/ipa/compose';

interface Row { id: number | string; es: string; en: string; eu: string; ipa?: string; source?: string }

const root = path.resolve(__dirname, '../..');
const read = (file: string) => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const phrases: Row[] = read('public/data/hostelenglish_dataset_clean.json').phrases;
const lexicon: Record<string, string> = read('scripts/ipa/lexicon.json');
const ids = (rows: Row[]) => rows.map((p) => p.id);

/** Textos en los que una lengua pregunta y otra afirma con el mismo sentido. */
const STATEMENT_IN_BASQUE = new Set<Row['id']>([705]);

describe('calidad de las frases', () => {
  it('la fonética coincide con el texto inglés (si falla: node scripts/ipa/generate.ts)', () => {
    const stale = phrases.filter((p) => !HAND_TRANSCRIBED.has(p.source ?? '') && p.ipa !== composeIpa(p.en, lexicon));
    expect(ids(stale)).toEqual([]);
  });

  it('la fonética no arrastra ortografía: sin consonantes dobles ni letras ajenas', () => {
    const LEFTOVERS = /([bdfɡhjklmnprstvwzθðʃʒŋ])\1|[cqxyo]|ɹ/;
    const bad = [
      ...phrases.flatMap((p) => (p.ipa ?? '').split(' ').map((w) => `${p.id}: ${w}`)),
      ...Object.entries(lexicon).flatMap(([word, ipa]) => ipa.split(' ').map((w) => `${word}: ${w}`)),
    ].filter((entry) => LEFTOVERS.test(entry.split(': ')[1]));
    expect(bad).toEqual([]);
  });

  it('las preguntas llevan signo en los tres idiomas', () => {
    const questions = phrases.filter((p) => p.en.trim().endsWith('?'));
    expect(ids(questions.filter((p) => !p.es.includes('?')))).toEqual([]);
    expect(ids(questions.filter((p) => !p.eu.includes('?') && !STATEMENT_IN_BASQUE.has(p.id)))).toEqual([]);
    const asks = /(^|[.!] )(what|where|when|who|how|which|why|can|could|would|do|does|did|is|are|may|have)('s|’s)? (you|i|we|it|there|many|much)\b/i;
    expect(ids(phrases.filter((p) => asks.test(p.en) && !p.en.includes('?')))).toEqual([]);
  });

  it('en español se abren y se cierran ¿? y ¡!', () => {
    const count = (s: string, mark: string) => s.split(mark).length;
    // Una contraseña puede llevar «!» propio: se ignora lo entrecomillado.
    const text = (p: Row) => p.es.replace(/‘[^’]*’/g, '');
    const unbalanced = phrases.filter(
      (p) => count(text(p), '¿') !== count(text(p), '?') || count(text(p), '¡') !== count(text(p), '!'),
    );
    expect(ids(unbalanced)).toEqual([]);
  });

  it('no hay frases inglesas repetidas', () => {
    const seen = new Map<string, Row['id']>();
    const repeated: string[] = [];
    for (const p of phrases) {
      const key = p.en.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      if (seen.has(key)) repeated.push(`${seen.get(key)} = ${p.id}`);
      seen.set(key, p.id);
    }
    expect(repeated).toEqual([]);
  });

  it('los huecos de las frases inglesas están en inglés', () => {
    expect(ids(phrases.filter((p) => /\[[^\]]*nombre/i.test(p.en)))).toEqual([]);
  });
});
