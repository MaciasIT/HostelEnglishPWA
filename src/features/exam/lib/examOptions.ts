import type { Phrase } from '@/store/types';
import { getTargetText } from '@/utils/language';
import { normalizeText } from '@/utils/normalize';
import { shuffle } from '@/utils/shuffle';

const WRONG_OPTIONS = 3;
/** Se sortea entre las más parecidas, para que no salgan siempre las mismas. */
const POOL_SIZE = 12;
/** Parte de palabras en común a partir de la cual dos frases dicen casi lo mismo. */
const SAME_MEANING = 0.6;

const words = (text: string) => new Set(normalizeText(text).split(' ').filter(Boolean));

function overlap(a: Set<string>, b: Set<string>): number {
  const common = [...a].filter((word) => b.has(word)).length;
  return common / Math.max(1, a.size + b.size - common);
}

/**
 * La respuesta correcta y tres falsas creíbles: de la misma categoría, de
 * longitud parecida y que no sean otra forma de decir lo mismo.
 */
export function buildExamOptions(target: Phrase, phrases: readonly Phrase[], language: string): string[] {
  const correct = getTargetText(target, language);
  const targetEs = words(target.es);
  const targetAnswer = words(correct);
  // Entre una pregunta y tres afirmaciones, la correcta se adivina sin saber idiomas.
  const sameKind = (text: string) => text.includes('?') === correct.includes('?');
  const byResemblance = (a: string, b: string) =>
    Number(sameKind(b)) - Number(sameKind(a)) ||
    Math.abs(a.length - correct.length) - Math.abs(b.length - correct.length);

  const used = new Set([normalizeText(correct)]);
  const wrong: string[] = [];

  const saysTheSame = (phrase: Phrase, text: string) =>
    overlap(targetEs, words(phrase.es)) >= SAME_MEANING || overlap(targetAnswer, words(text)) >= SAME_MEANING;

  const addFrom = (group: readonly Phrase[]) => {
    const sorted = group
      .map((phrase) => ({ phrase, text: getTargetText(phrase, language) }))
      .sort((a, b) => byResemblance(a.text, b.text));

    // Van de más a menos parecidas: basta con mirar hasta llenar el sorteo.
    const best: string[] = [];
    for (const { phrase, text } of sorted) {
      if (best.length === POOL_SIZE) break;
      const key = normalizeText(text);
      if (!key || used.has(key) || saysTheSame(phrase, text)) continue;
      used.add(key);
      best.push(text);
    }
    const missing = WRONG_OPTIONS - wrong.length;
    const sameKindOnly = best.filter(sameKind);
    const pool = sameKindOnly.length >= missing ? sameKindOnly : best.slice(0, missing);
    wrong.push(...shuffle(pool).slice(0, missing));
  };

  const others = phrases.filter((phrase) => phrase.id !== target.id);
  addFrom(others.filter((phrase) => phrase.categoria === target.categoria));
  if (wrong.length < WRONG_OPTIONS) {
    addFrom(others.filter((phrase) => phrase.categoria !== target.categoria));
  }

  return shuffle([correct, ...wrong]);
}
