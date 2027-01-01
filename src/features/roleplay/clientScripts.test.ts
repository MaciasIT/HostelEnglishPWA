import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { normalizeText } from '@/utils/normalize';
import { PLOT_TWISTS } from '@/services/ai';
import { CLIENT_SCRIPTS, twistScriptKey } from './clientScripts';
import { generateCustomerReply } from './fallbackResponder';
import { assertsUnverifiedSafety, isAllergenScenario } from './allergenSafety';
import { isAllergyScript } from './roleplayMode';
import { parseScenarios } from './schema';

const catalog = parseScenarios(
  JSON.parse(readFileSync(resolve(__dirname, '../../../public/data/roleplays.json'), 'utf8')),
);
const byKey = (key: string) => catalog.find((s) => s.key === key)!;

/** Juega una conversación entera y devuelve lo que dice el cliente. */
function play(key: string, messages: string[], scriptKey: string = key): string[] {
  const replies: string[] = [];
  messages.forEach((message, i) => {
    replies.push(
      generateCustomerReply(byKey(key), message, i + 1, { scriptKey, previousReplies: replies }),
    );
  });
  return replies;
}

describe('guiones del cliente', () => {
  it('hay un guion para cada situación del catálogo y cada giro inesperado', () => {
    const expected = [
      ...catalog.filter((s) => !isAllergenScenario(s.key)).map((s) => s.key),
      ...PLOT_TWISTS.map((t) => twistScriptKey(t.id)),
    ];
    expect(Object.keys(CLIENT_SCRIPTS).sort()).toEqual([...expected].sort());
  });

  it.each(Object.entries(CLIENT_SCRIPTS))('%s está bien formado', (key, script) => {
    expect(script.intents.length).toBeGreaterThanOrEqual(2);
    expect(script.followUps.length).toBeGreaterThanOrEqual(4);
    const replies = [...script.intents.map((i) => i.reply), ...script.followUps];
    expect(new Set(replies).size).toBe(replies.length);
    for (const reply of replies) {
      expect(reply.length).toBeLessThanOrEqual(160);
      if (isAllergyScript(key)) expect(assertsUnverifiedSafety(reply)).toBe(false);
    }
    for (const intent of script.intents) {
      for (const term of intent.when) expect(term).toBe(normalizeText(term));
    }
  });

  it('el cliente no se repite en toda la conversación', () => {
    for (const s of catalog.filter((x) => !isAllergenScenario(x.key))) {
      const replies = play(s.key, ['Hello.', 'One moment, please.', 'Of course.', 'One moment, please.']);
      expect(new Set(replies).size, s.key).toBe(4);
    }
  });

  it('sin reserva confirmada, el cliente no enseña una confirmación que no tiene', () => {
    const [reply] = play('checkin', ['Could I see your booking confirmation, please?']);
    expect(reply).toMatch(/don't have/i);
    expect(reply).not.toMatch(/here is .*confirmation/i);
  });

  it('distingue palabras enteras: "did" no es "id"', () => {
    const [reply] = play('checkin', ['When did you arrive?']);
    expect(reply).not.toMatch(/passport/i);
  });

  it('en el ascensor habla de la avería, no de un técnico para el aire', () => {
    const replies = play('elevator_breakdown', ['Are you hurt?', 'The technician is coming.', 'Stay calm.']);
    expect(replies.join(' ')).not.toMatch(/room is very warm|room change/i);
    expect(replies[0]).toMatch(/not hurt|fine/i);
  });

  it('una situación inesperada usa el guion de lo que pasa, no el de check-in', () => {
    const [reply] = play('checkin', ['I am so sorry. I will replace it.'], twistScriptKey('cold_plate'));
    expect(reply).not.toMatch(/reservation|booking|room key/i);
  });

  it.each(['restaurant', 'tapas_allergens'])('%s: no acepta un «es seguro» sin comprobar', (key) => {
    const [reply] = play(key, ['Yes, it is safe.']);
    expect(reply).toMatch(/kitchen has confirmed/i);
  });
});
