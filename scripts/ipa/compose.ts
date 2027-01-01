/** Fonética (IPA, inglés británico) de una frase, palabra a palabra, desde `lexicon.json`. */

/** Bloques transcritos a mano: no se regeneran. */
export const HAND_TRANSCRIBED = new Set(['FD-02', 'PM-03']);

const STARTS_WITH_VOWEL_SOUND = /^[ˈˌ]?[aeiouæɑɒɔəɜɛɪʊʌ]/;

export function tokenize(text: string): string[] {
  const clean = text
    .toLowerCase()
    .replace(/\[[^\]]*\]/g, ' ') // huecos como [name]
    .replace(/[’‘]/g, "'")
    .replace(/p\.m\./g, 'pm');
  return clean.match(/[a-z0-9]+(?:'[a-z]+)*/g) ?? [];
}

/** Lanza un error si falta una palabra: mejor parar que inventar la pronunciación. */
export function composeIpa(text: string, lexicon: Record<string, string>): string {
  const words = tokenize(text);
  const missing = words.filter((w) => !lexicon[w]);
  if (missing.length > 0) throw new Error(`Faltan en scripts/ipa/lexicon.json: ${missing.join(', ')}`);

  return words
    .map((word, i) => {
      const next = words[i + 1];
      if (word === 'the' && next && STARTS_WITH_VOWEL_SOUND.test(lexicon[next])) return 'ði';
      return lexicon[word];
    })
    .join(' ');
}
