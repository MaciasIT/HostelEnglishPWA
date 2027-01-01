import { StateCreator } from 'zustand';
import { migrateFromProgress, scheduleNextReview, type Rating, type ReviewItem } from '@/services/fsrsScheduler';

export interface ReviewSlice {
  reviewItems: Record<string, ReviewItem>;
  /** Registra un repaso (crea la ficha si no existe) y devuelve la ficha resultante. */
  reviewPhrase: (phraseId: string, rating: Rating) => ReviewItem;
}

const isSameDay = (iso: string | undefined, now: Date): boolean =>
  !!iso && new Date(iso).toDateString() === now.toDateString();

export const createReviewSlice: StateCreator<ReviewSlice> = (set, get) => ({
  reviewItems: {},

  reviewPhrase: (phraseId, rating) => {
    const now = new Date();
    const existing = get().reviewItems[phraseId];

    // Cada frase se programa una vez al día: repetirla en otro ejercicio no la
    // aleja más. La excepción es fallar algo que hoy se había acertado.
    if (existing && isSameDay(existing.lastReview, now)) {
      if (rating !== 'again' || existing.state === 'relearning') return existing;
    }

    const { item } = scheduleNextReview(existing ?? migrateFromProgress(phraseId, 0, now), rating, now);
    set((state) => ({ reviewItems: { ...state.reviewItems, [phraseId]: item } }));
    return item;
  },
});
