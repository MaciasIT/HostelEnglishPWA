/**
 * Compara una frase con el texto que ha reconocido el navegador, palabra a
 * palabra. No mide la pronunciación: solo dice qué palabras se han entendido.
 */
import { normalizeText } from '@/utils/normalize';

export type WordStatus = 'understood' | 'missed' | 'free';

export interface WordResult {
  /** Palabra tal como aparece en la frase. */
  text: string;
  /** `free`: hueco como «[name]» o signo suelto; no se comprueba. */
  status: WordStatus;
}

type Lang = 'en' | 'eu';

const UNITS =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');

const WHOLE: Record<string, string> = {
  "won't": 'will not',
  "can't": 'can not',
  cannot: 'can not',
  "shan't": 'shall not',
  "let's": 'let us',
  ok: 'okay',
};
const IS_CONTRACTION = /^(it|that|what|there|here|where|who|how|he|she|everything|something)'s$/;

function numberWords(n: string): string {
  const value = Number(n);
  if (n.length > 2) return n.split('').map((d) => UNITS[Number(d)]).join(' ');
  if (value < 20) return UNITS[value];
  const unit = value % 10;
  return TENS[Math.floor(value / 10) - 2] + (unit ? ` ${UNITS[unit]}` : '');
}

function expandEnglish(word: string): string {
  const w = word.replace(/^'+|'+$/g, '');
  if (WHOLE[w]) return WHOLE[w];
  if (IS_CONTRACTION.test(w)) return w.replace("'s", ' is');
  return w
    .replace(/n't$/, ' not')
    .replace(/'m$/, ' am')
    .replace(/'re$/, ' are')
    .replace(/'ll$/, ' will')
    .replace(/'ve$/, ' have')
    .replace(/'d$/, ' would')
    .replace(/\d+/g, (n) => ` ${numberWords(n)} `)
    // El navegador puede escribir en americano lo que la frase tiene en británico.
    .replace(/(\w{3,})our(s|ed|ite|ites)?$/, '$1or$2')
    .replace(/(\w{3,})tre(s)?$/, '$1ter$2');
}

/** Formas comparables de una palabra escrita (puede dar varias: «I'm» → i, am). */
function units(word: string, lang: Lang): string[] {
  const plain = word.toLowerCase().replace(/[’‘]/g, "'").replace(/[^\p{L}\p{N}']/gu, ' ');
  const words = plain.split(/\s+/).filter(Boolean);
  const expanded = lang === 'en' ? words.map(expandEnglish) : words;
  return normalizeText(expanded.join(' ')).split(' ').filter(Boolean);
}

/** Índices de `a` que forman la subsecuencia común más larga con `b`. */
function commonIndexes(a: string[], b: string[]): Set<number> {
  const len = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      len[i][j] = a[i] === b[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
    }
  }
  const found = new Set<number>();
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) {
      found.add(i++);
      j++;
    } else if (len[i + 1][j] >= len[i][j + 1]) i++;
    else j++;
  }
  return found;
}

export function compareSpoken(target: string, heard: string, lang: Lang): WordResult[] {
  const words = target.match(/\[[^\]]*\][^\s]*|\S+/g) ?? [];
  const parts = words.map((text) => (text.startsWith('[') ? [] : units(text, lang)));
  const matched = commonIndexes(parts.flat(), units(heard, lang));
  let index = 0;
  return words.map((text, i) => {
    if (parts[i].length === 0) return { text, status: 'free' };
    const understood = parts[i].map(() => matched.has(index++)).every(Boolean);
    return { text, status: understood ? 'understood' : 'missed' };
  });
}
