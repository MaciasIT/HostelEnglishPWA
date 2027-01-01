/**
 * Regenera la fonética de las frases que no se transcribieron a mano.
 * Uso: node scripts/ipa/generate.ts   (Node 22.18 o superior)
 *
 * Si falta una palabra, añádela a `lexicon.json` comprobándola en un diccionario.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { composeIpa, HAND_TRANSCRIBED } from './compose.ts';

const read = (url: URL) => JSON.parse(readFileSync(url, 'utf8'));
const dataUrl = new URL('../../public/data/hostelenglish_dataset_clean.json', import.meta.url);
const lexicon: Record<string, string> = read(new URL('./lexicon.json', import.meta.url));
const data: { phrases: { en: string; ipa?: string; source?: string }[] } = read(dataUrl);

let changed = 0;
for (const phrase of data.phrases) {
  if (HAND_TRANSCRIBED.has(phrase.source ?? '')) continue;
  const ipa = composeIpa(phrase.en, lexicon);
  if (ipa !== phrase.ipa) changed += 1;
  phrase.ipa = ipa;
}
writeFileSync(dataUrl, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
console.log(`[ipa] ${changed} frases actualizadas de ${data.phrases.length}.`);
