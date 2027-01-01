import type { StateCreator } from 'zustand';
import { rememberSituation } from '@/features/shift/lib/buildShift';
import type { ShiftSession } from '@/features/shift/lib/session';

export interface ShiftSlice {
  shift: ShiftSession | null;
  recentSituations: string[];
  /** Guarda la ronda. Al terminarla, anota su situación para no repetirla pronto. */
  saveShift: (session: ShiftSession) => void;
}

export const createShiftSlice: StateCreator<ShiftSlice> = (set) => ({
  shift: null,
  recentSituations: [],
  saveShift: (session) =>
    set((state) => ({
      shift: session,
      recentSituations:
        session.step === 'done'
          ? rememberSituation(state.recentSituations, session.situationId)
          : state.recentSituations,
    })),
});
