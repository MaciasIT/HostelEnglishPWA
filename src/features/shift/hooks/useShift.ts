import { useCallback, useEffect, useMemo, useState } from 'react';
import { loadRoleplayCatalog } from '@/features/roleplay/catalog';
import type { RoleplayScenario } from '@/features/roleplay/schema';
import type { Rating } from '@/services/fsrsScheduler';
import { useAppStore, useShallow } from '@/store/useAppStore';
import type { JobRole } from '@/store/types';
import { localDay } from '@/utils/localDay';
import { buildShift } from '../lib/buildShift';
import { afterRating, createSession, isCurrent, nextStep, type ShiftContext } from '../lib/session';

/** La ronda de hoy: la prepara o la recupera, y guarda cada paso. */
export function useShift() {
  const data = useAppStore(
    useShallow((s) => ({
      frases: s.frases,
      conversations: s.conversations,
      shift: s.shift,
      saveShift: s.saveShift,
      role: s.prefs.selectedRole as JobRole | null | undefined,
      language: s.prefs.targetLanguage,
    })),
  );
  const { frases, conversations, shift, saveShift, role, language } = data;
  const [scenarios, setScenarios] = useState<RoleplayScenario[]>([]);
  // Fijo al entrar: a medianoche no debe cambiar la ronda que se está haciendo.
  const [day] = useState(() => localDay());

  useEffect(() => {
    let alive = true;
    void loadRoleplayCatalog().then((list) => {
      if (alive) setScenarios(list);
    });
    return () => {
      alive = false;
    };
  }, []);

  const context = useMemo<ShiftContext | null>(
    () => (role ? { day, role, language } : null),
    [day, role, language],
  );
  const byId = useMemo(() => new Map(frases.map((p) => [String(p.id), p])), [frases]);

  const session =
    context && isCurrent(shift, context) && shift.phraseIds.every((id) => byId.has(id)) ? shift : null;
  const ready = frases.length > 0 && scenarios.length > 0 && conversations.length > 0;

  const start = useCallback(() => {
    if (!context) return;
    const { reviewItems, recentSituations } = useAppStore.getState();
    const plan = buildShift({
      ...context,
      phrases: frases,
      reviewItems,
      scenarios,
      conversations,
      now: new Date(),
      recentSituations,
      random: Math.random,
    });
    if (plan) saveShift(createSession(plan, context));
  }, [context, frases, scenarios, conversations, saveShift]);

  useEffect(() => {
    if (ready && context && !session) start();
  }, [ready, context, session, start]);

  const rate = (rating: Rating) => {
    const id = session?.queue[0];
    if (!session || !id) return;
    const { reviewPhrase, progress, advancePhraseProgress, recordActivity } = useAppStore.getState();
    reviewPhrase(id, rating);
    if ((rating === 'good' || rating === 'easy') && (progress[id] || 0) < 2) advancePhraseProgress(id);
    else recordActivity();
    saveShift(afterRating(session, rating));
  };

  /** La escucha solo cuenta el primer intento. */
  const rateListening = (correct: boolean) => {
    if (!session) return;
    const { reviewPhrase, recordActivity } = useAppStore.getState();
    reviewPhrase(session.listeningId, correct ? 'good' : 'again');
    recordActivity();
  };

  const next = () => {
    if (session) saveShift(nextStep(session));
  };

  return { session, byId, scenarios, conversations, language, rate, rateListening, next, startAnother: start, ready };
}
