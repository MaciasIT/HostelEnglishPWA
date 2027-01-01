import { describe, expect, it } from 'vitest';
import { afterRating, createSession, isCurrent, nextStep, readShiftState, type ShiftContext } from './session';

const context: ShiftContext = { day: '2027-01-15', role: 'bar', language: 'en' };
const session = createSession({ phraseIds: ['1', '2', '3'], listeningId: '2', situationId: 'order_taking' }, context);

describe('ronda de «Mi turno»', () => {
  it('una fallada vuelve una sola vez, al final', () => {
    let s = afterRating(session, 'again');
    expect(s.queue).toEqual(['2', '3', '1']);
    s = afterRating(afterRating(s, 'good'), 'easy');
    expect(s).toMatchObject({ queue: ['1'], step: 'phrases' });
    expect(afterRating(s, 'again')).toMatchObject({ queue: [], step: 'listening' });
  });

  it('recorre los pasos y se queda en el final', () => {
    const steps = ['listening', 'situation', 'done', 'done'];
    let s = session;
    for (const step of steps) {
      s = nextStep(s);
      expect(s).toMatchObject({ step, queue: [] });
    }
  });

  it('solo vale para el mismo día, puesto e idioma', () => {
    expect(isCurrent(session, context)).toBe(true);
    expect(isCurrent(session, { ...context, day: '2027-01-16' })).toBe(false);
    expect(isCurrent(session, { ...context, role: 'recepcion' })).toBe(false);
    expect(isCurrent(session, { ...context, language: 'eu' })).toBe(false);
    expect(isCurrent(null, context)).toBe(false);
  });

  it('lo guardado se recupera igual y lo roto se descarta', () => {
    const stored = { shift: JSON.parse(JSON.stringify(session)), recentSituations: ['checkin'] };
    expect(readShiftState(stored)).toEqual({ shift: session, recentSituations: ['checkin'] });
    expect(readShiftState({})).toEqual({ shift: null, recentSituations: [] });
    expect(readShiftState({ shift: { ...session, step: 'x' }, recentSituations: 'no' })).toEqual({
      shift: null,
      recentSituations: [],
    });
  });
});
