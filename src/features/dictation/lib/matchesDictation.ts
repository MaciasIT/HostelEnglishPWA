import { levenshteinDistance, normalizeText } from '@/utils/normalize';

/** Parte de la frase que puede estar mal escrita sin contar como fallo. */
const TOLERANCE = 0.15;

/** Compara lo escrito con la frase, sin mirar mayúsculas, signos ni pequeñas erratas. */
export function matchesDictation(answer: string, correct: string): boolean {
  const expected = normalizeText(correct);
  return levenshteinDistance(normalizeText(answer), expected) <= Math.floor(expected.length * TOLERANCE);
}
