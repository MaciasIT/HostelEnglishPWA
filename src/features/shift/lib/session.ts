import { z } from 'zod';
import type { JobRole } from '@/store/types';
import type { Rating } from '@/services/fsrsScheduler';
import type { ShiftLanguage, ShiftPlan } from './buildShift';

const STEPS = ['phrases', 'listening', 'situation', 'done'] as const;
export type ShiftStep = (typeof STEPS)[number];

/** La ronda en marcha, tal como se guarda en el dispositivo. */
export interface ShiftSession extends ShiftPlan {
  day: string;
  role: JobRole;
  language: ShiftLanguage;
  step: ShiftStep;
  /** Frases que faltan; la primera es la que se ve. */
  queue: string[];
  /** Las falladas vuelven una sola vez al final. */
  repeated: string[];
}

const SessionSchema: z.ZodType<ShiftSession> = z.object({
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  role: z.enum(['recepcion', 'bar', 'restaurante', 'limpieza', 'mantenimiento', 'general']),
  language: z.enum(['en', 'eu']),
  step: z.enum(STEPS),
  phraseIds: z.array(z.string()).min(1),
  listeningId: z.string(),
  situationId: z.string(),
  queue: z.array(z.string()),
  repeated: z.array(z.string()),
});

export interface ShiftContext {
  day: string;
  role: JobRole;
  language: ShiftLanguage;
}

/** Lo guardado, ya comprobado: lo que esté roto se descarta sin afectar al resto. */
export function readShiftState(stored: Record<string, unknown>) {
  const session = SessionSchema.safeParse(stored.shift);
  const recent = z.array(z.string()).safeParse(stored.recentSituations);
  return {
    shift: session.success ? session.data : null,
    recentSituations: recent.success ? recent.data : [],
  };
}

export function createSession(plan: ShiftPlan, context: ShiftContext): ShiftSession {
  return { ...plan, ...context, step: 'phrases', queue: [...plan.phraseIds], repeated: [] };
}

/** La ronda solo vale para el día, el puesto y el idioma con los que se empezó. */
export function isCurrent(session: ShiftSession | null, context: ShiftContext): session is ShiftSession {
  return (
    !!session &&
    session.day === context.day &&
    session.role === context.role &&
    session.language === context.language
  );
}

/** Pasa a la frase siguiente, o a la escucha si era la última. */
export function afterRating(session: ShiftSession, rating: Rating): ShiftSession {
  const [current, ...rest] = session.queue;
  if (session.step !== 'phrases' || !current) return session;
  const comesBack = rating === 'again' && !session.repeated.includes(current);
  const queue = comesBack ? [...rest, current] : rest;
  return {
    ...session,
    queue,
    repeated: comesBack ? [...session.repeated, current] : session.repeated,
    step: queue.length === 0 ? 'listening' : 'phrases',
  };
}

export function nextStep(session: ShiftSession): ShiftSession {
  const index = STEPS.indexOf(session.step);
  return { ...session, queue: [], step: STEPS[Math.min(index + 1, STEPS.length - 1)] };
}
