import { useMemo } from 'react';
import { useAppStore } from '@/store/useAppStore';
import type { Phrase } from '@/store/types';
import { isDue } from '@/services/fsrsScheduler';

/** Frases que tocan repasar hoy. */
export function useDuePhrases(): Phrase[] {
  const frases = useAppStore((s) => s.frases);
  const reviewItems = useAppStore((s) => s.reviewItems);
  return useMemo(
    () =>
      frases.filter((p) => {
        const item = reviewItems?.[String(p.id)];
        return !!item && isDue(item);
      }),
    [frases, reviewItems],
  );
}
