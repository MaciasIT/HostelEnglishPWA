import type { RoleplayScenario } from '@/features/roleplay/schema';
import { isDue, type ReviewItem } from '@/services/fsrsScheduler';
import type { Conversation, JobRole, Phrase } from '@/store/types';
import { getTargetText } from '@/utils/language';
import { roleMatchesCategory } from '@/utils/roleFilter';

export type ShiftLanguage = 'en' | 'eu';

/** Lo que entra en una ronda de «Mi turno». */
export interface ShiftPlan {
  phraseIds: string[];
  /** Una de las cinco frases, para el paso de escucha. */
  listeningId: string;
  /** Clave del escenario (inglés) o número del diálogo (euskera). */
  situationId: string;
}

export interface ShiftInput {
  phrases: readonly Phrase[];
  reviewItems: Readonly<Record<string, ReviewItem>>;
  scenarios: readonly RoleplayScenario[];
  conversations: readonly Conversation[];
  role: JobRole;
  language: ShiftLanguage;
  now: Date;
  /** Situaciones ya usadas; la última, al final. */
  recentSituations: readonly string[];
  random: () => number;
}

export const SHIFT_PHRASES = 5;
const MAX_LISTENING_WORDS = 12;
const MAX_REMEMBERED = 40;

const idOf = (phrase: Phrase) => String(phrase.id);

function shuffled<T>(list: readonly T[], random: () => number): T[] {
  return list
    .map((value) => ({ value, order: random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ value }) => value);
}

/** Primero lo que toca hoy (lo más atrasado delante), luego lo nuevo del puesto y luego lo general. */
function pickPhrases({ phrases, reviewItems, role, language, now, random }: ShiftInput): Phrase[] {
  const itemOf = (phrase: Phrase) => reviewItems[idOf(phrase)];
  const dueTime = (phrase: Phrase) => Date.parse(itemOf(phrase)?.dueDate ?? '');
  const doneToday = (phrase: Phrase) => {
    const last = itemOf(phrase)?.lastReview;
    return !!last && new Date(last).toDateString() === now.toDateString();
  };

  const mine = phrases.filter(
    (p) => p.es && getTargetText(p, language) && roleMatchesCategory(role, p.categoria) && !doneToday(p),
  );
  const studied = mine.filter((p) => (itemOf(p)?.reps ?? 0) > 0).sort((a, b) => dueTime(a) - dueTime(b));
  const fresh = shuffled(mine.filter((p) => !itemOf(p)?.reps), random);
  const isOwn = (p: Phrase) => role === 'general' || p.categoria !== 'General';

  return [
    ...studied.filter((p) => isDue(itemOf(p)!, now)),
    ...fresh.filter(isOwn),
    ...fresh.filter((p) => !isOwn(p)),
    ...studied.filter((p) => !isDue(itemOf(p)!, now)),
  ].slice(0, SHIFT_PHRASES);
}

function pickListening(chosen: Phrase[], { language, random }: ShiftInput): Phrase {
  const length = (phrase: Phrase) => getTargetText(phrase, language).split(/\s+/).length;
  const short = chosen.filter((phrase) => length(phrase) <= MAX_LISTENING_WORDS);
  if (short.length > 0) return short[Math.floor(random() * short.length)];
  return [...chosen].sort((a, b) => length(a) - length(b))[0];
}

/** «Quejas» mezcla huéspedes y mesas: en Recepción solo sirven las de huéspedes. */
const fitsRole = ({ categoria, dialogue }: Conversation, role: JobRole) =>
  roleMatchesCategory(role, categoria) &&
  (role !== 'recepcion' || dialogue.some((turn) => turn.speaker === 'Huésped'));

/** Una que no haya salido; si han salido todas, la que hace más que no sale. */
function pickSituation({ scenarios, conversations, role, language, recentSituations, random }: ShiftInput) {
  const ids =
    language === 'eu'
      ? conversations.filter((c) => fitsRole(c, role)).map((c) => String(c.id))
      : scenarios.filter((s) => role === 'general' || s.department === role).map((s) => s.key as string);
  const unseen = ids.filter((id) => !recentSituations.includes(id));
  if (unseen.length > 0) return unseen[Math.floor(random() * unseen.length)];
  return recentSituations.find((id) => ids.includes(id));
}

/** Prepara la ronda, o `null` si aún no hay contenido cargado. */
export function buildShift(input: ShiftInput): ShiftPlan | null {
  const chosen = pickPhrases(input);
  const situationId = pickSituation(input);
  if (chosen.length === 0 || !situationId) return null;
  return {
    phraseIds: chosen.map(idOf),
    listeningId: idOf(pickListening(chosen, input)),
    situationId,
  };
}

/** Anota la situación usada como la más reciente. */
export function rememberSituation(recent: readonly string[], id: string): string[] {
  return [...recent.filter((other) => other !== id), id].slice(-MAX_REMEMBERED);
}
