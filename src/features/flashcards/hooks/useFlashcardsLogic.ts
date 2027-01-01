import { useState, useEffect, useMemo, useCallback } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { roleMatchesCategory } from '@/utils/roleFilter';
import type { RoleScope } from '@/components/RoleScopeTabs';
import type { Phrase } from '@/store/types';
import type { Rating } from '@/services/fsrsScheduler';
import { useDuePhrases } from '@/features/review/useDuePhrases';
import { formatNextReview } from '@/features/review/formatNextReview';

/** `reviewMode`: recorre solo las frases que tocan hoy, hasta vaciar la lista. */
export function useFlashcardsLogic(reviewMode = false) {
  const { frases, loadFrases, frasesLoaded, categories, setPhraseSetting } = useAppStore();
  const phraseSettings = useAppStore((state) => state.prefs.phraseSettings);
  const targetLanguage = useAppStore(state => state.prefs.targetLanguage);

  const [currentPhraseIndex, setCurrentPhraseIndex] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const selectedRole = useAppStore((state) => state.prefs.selectedRole);
  const [scope, setScope] = useState<RoleScope>('role');

  const progress = useAppStore((state) => state.progress);
  const reviewPhrase = useAppStore((state) => state.reviewPhrase);
  const advancePhraseProgress = useAppStore((state) => state.advancePhraseProgress);
  const recordActivity = useAppStore((state) => state.recordActivity);
  const [isFlipped, setIsFlipped] = useState(false);
  const [ratedCount, setRatedCount] = useState(0);
  const [lastRatingMessage, setLastRatingMessage] = useState('');

  // La lista del día se fija al empezar: valorar una frase la saca de `duePhrases`.
  const duePhrases = useDuePhrases();
  const [queue, setQueue] = useState<Phrase[] | null>(null);
  if (reviewMode && queue === null && frasesLoaded) setQueue(duePhrases);

  useEffect(() => {
    if (!frasesLoaded) {
      loadFrases();
    }
  }, [frasesLoaded, loadFrases]);

  const filteredFrases = useMemo(() => {
    return frases.filter(phrase => {
      const hasText = phrase.es && (targetLanguage === 'eu' ? phrase.eu : phrase.en);
      const matchesCategory = selectedCategory === 'all' || phrase.categoria === selectedCategory;
      const matchesRole = scope === 'all' || roleMatchesCategory(selectedRole, phrase.categoria);
      return hasText && matchesCategory && matchesRole;
    });
  }, [frases, selectedCategory, targetLanguage, scope, selectedRole]);

  // Reset index when filtration changes
  const filterKey = `${filteredFrases.length}|${selectedCategory}`;
  const [appliedFilterKey, setAppliedFilterKey] = useState(filterKey);
  if (appliedFilterKey !== filterKey) {
    setAppliedFilterKey(filterKey);
    setCurrentPhraseIndex(0);
    setIsFlipped(false);
  }

  const handleNext = useCallback(() => {
    if (filteredFrases.length === 0) return;
    setIsFlipped(false);
    setCurrentPhraseIndex((prevIndex) => (prevIndex + 1) % filteredFrases.length);
  }, [filteredFrases.length]);

  const handlePrev = useCallback(() => {
    if (filteredFrases.length === 0) return;
    setIsFlipped(false);
    setCurrentPhraseIndex((prevIndex) =>
      prevIndex === 0 ? filteredFrases.length - 1 : prevIndex - 1
    );
  }, [filteredFrases.length]);

  const handleShuffle = useCallback(() => {
    if (filteredFrases.length === 0) return;
    const shuffledIndex = Math.floor(Math.random() * filteredFrases.length);
    setIsFlipped(false);
    setCurrentPhraseIndex(shuffledIndex);
  }, [filteredFrases.length]);

  const handleFlip = useCallback(() => setIsFlipped((flipped) => !flipped), []);

  const currentPhrase = (reviewMode ? queue?.[0] : filteredFrases[currentPhraseIndex]) ?? null;

  const handleRate = (rating: Rating) => {
    if (!currentPhrase) return;
    const id = String(currentPhrase.id);
    const item = reviewPhrase(id, rating);

    if ((rating === 'good' || rating === 'easy') && (progress[id] || 0) < 2) {
      advancePhraseProgress(id); // ya registra la actividad del día
    } else {
      recordActivity();
    }

    const repeats = reviewMode && rating === 'again';
    setLastRatingMessage(
      repeats
        ? 'La verás otra vez al final de este repaso.'
        : `Esta frase volverá ${formatNextReview(item.dueDate)}.`,
    );
    setRatedCount((n) => n + 1);

    if (reviewMode) {
      setIsFlipped(false);
      setQueue((q) => (q ? [...q.slice(1), ...(repeats ? [currentPhrase] : [])] : q));
    } else {
      handleNext();
    }
  };

  return {
    state: {
      frasesLoaded,
      categories,
      phraseSettings,
      targetLanguage,
      currentPhraseIndex,
      selectedCategory,
      selectedRole,
      scope,
      filteredFrases,
      currentPhrase,
      isFlipped,
      ratedCount,
      lastRatingMessage,
      remaining: queue?.length ?? 0,
      totalFrases: filteredFrases.length
    },
    actions: {
      setSelectedCategory,
      setScope,
      setCurrentPhraseIndex,
      handleNext,
      handlePrev,
      handleShuffle,
      handleFlip,
      handleRate,
      setPhraseSetting
    }
  };
}
