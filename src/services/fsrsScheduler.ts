import { createEmptyCard, fsrs, Rating as FsrsRating, State, type Card, type Grade } from 'ts-fsrs';
import type { ReviewItem } from '@/models/schemas';

export type { ReviewItem };
export type Rating = 'again' | 'hard' | 'good' | 'easy';

export interface ReviewResult {
  item: ReviewItem;
  nextDueDate: Date;
}

const DAY_MS = 86_400_000;
/** Tope de un año (la librería separa Difícil/Bien/Fácil sumando un día). */
const MAXIMUM_INTERVAL_DAYS = 365;
/** Repasos por día al crear las fichas de quien ya tenía progreso. */
export const BACKFILL_PER_DAY = 20;

// Sin pasos de minutos: una frase vuelve, como pronto, al día siguiente.
const scheduler = fsrs({
  enable_fuzz: false,
  enable_short_term: false,
  maximum_interval: MAXIMUM_INTERVAL_DAYS,
});

const GRADES: Record<Rating, Grade> = {
  again: FsrsRating.Again,
  hard: FsrsRating.Hard,
  good: FsrsRating.Good,
  easy: FsrsRating.Easy,
};

/**
 * Último repaso de la ficha. Las guardadas antes de existir `lastReview` se
 * programaban a `stability` días vista, así que se deduce de la fecha prevista.
 */
function lastReviewOf(item: ReviewItem, now: Date): Date {
  const known = item.lastReview
    ? Date.parse(item.lastReview)
    : Date.parse(item.dueDate) - Math.max(1, Math.round(item.stability)) * DAY_MS;
  // Un reloj atrasado no debe dar tiempo transcurrido negativo.
  return new Date(Number.isNaN(known) ? now : Math.min(known, now.getTime()));
}

function toCard(item: ReviewItem, now: Date): Card {
  if (item.reps === 0) return createEmptyCard(now);
  return {
    ...createEmptyCard(now),
    due: new Date(item.dueDate),
    stability: Math.max(item.stability, 0.1),
    difficulty: item.difficulty,
    reps: item.reps,
    lapses: item.lapses,
    state: State.Review,
    last_review: lastReviewOf(item, now),
  };
}

export function scheduleNextReview(item: ReviewItem, rating: Rating, now: Date = new Date()): ReviewResult {
  const card = toCard(item, now);
  const next = scheduler.next(card, now, GRADES[rating]).card;

  return {
    item: {
      id: item.id,
      dueDate: next.due.toISOString(),
      lastReview: now.toISOString(),
      difficulty: next.difficulty,
      stability: next.stability,
      retrievability: item.reps === 0 ? 0 : scheduler.get_retrievability(card, now, false),
      lapses: next.lapses,
      reps: next.reps,
      state: rating === 'again' ? 'relearning' : 'review',
    },
    nextDueDate: next.due,
  };
}

/** Toca repasar si vence antes de que acabe el día local. Las nunca estudiadas no cuentan. */
export function isDue(item: Pick<ReviewItem, 'dueDate'> & { reps?: number }, now: Date = new Date()): boolean {
  if (item.reps === 0) return false;
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return Date.parse(item.dueDate) < tomorrow.getTime();
}

const LEGACY_LEVELS: Pick<ReviewItem, 'stability' | 'retrievability' | 'reps' | 'state'>[] = [
  { stability: 0.1, retrievability: 0, reps: 0, state: 'new' },
  { stability: 0.1, retrievability: 0, reps: 1, state: 'learning' },
  { stability: 7, retrievability: 0.9, reps: 2, state: 'review' },
  { stability: 21, retrievability: 0.9, reps: 3, state: 'review' },
];

/** Convierte un nivel de progreso (0-3) en una ficha de repaso. */
export function migrateFromProgress(phraseId: string, oldLevel: number, due: Date = new Date()): ReviewItem {
  const level = Math.min(Math.max(Math.trunc(oldLevel) || 0, 0), 3);
  return { id: phraseId, dueDate: due.toISOString(), difficulty: 5, lapses: 0, ...LEGACY_LEVELS[level] };
}

/**
 * Crea las fichas que faltan a partir del progreso ya guardado, repartidas en
 * varios días para no acumular todo hoy. Devuelve el mismo objeto si no falta nada.
 */
export function backfillFromProgress(
  progress: Record<string, number>,
  items: Record<string, ReviewItem>,
  now: Date = new Date(),
): Record<string, ReviewItem> {
  const missing = Object.entries(progress).filter(([id, level]) => level > 0 && !items[id]?.reps);
  if (missing.length === 0) return items;

  const result = { ...items };
  missing.forEach(([id, level], i) => {
    const due = new Date(now.getTime() + Math.floor(i / BACKFILL_PER_DAY) * DAY_MS);
    result[id] = migrateFromProgress(id, level, due);
  });
  return result;
}
