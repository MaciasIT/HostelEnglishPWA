import { normalizeText } from '@/utils/normalize';
import {
  assertsUnverifiedSafety,
  generateAllergenReply,
  isAllergenScenario,
} from './allergenSafety';
import { CLIENT_SCRIPTS } from './clientScripts';
import { isAllergyScript } from './roleplayMode';
import type { RoleplayScenario } from './schema';

export interface CustomerReplyOptions {
  /** Guion a usar; por defecto, el de la clave del escenario. */
  scriptKey?: string;
  /** Lo que el cliente ya ha dicho, para no repetirse. */
  previousReplies?: readonly string[];
}

/** Cuando el alumno pide un momento y el guion no dice nada más concreto. */
const WAITING_TERMS = ['moment', 'minute', 'second', 'wait', 'let me check', 'let me see'];
const WAITING_REPLY = 'Of course, take your time.';
const CLOSING_REPLY = 'Thank you very much for your help.';

function mentions(text: string, terms: readonly string[]): boolean {
  const padded = ` ${text} `;
  return terms.some((term) => padded.includes(` ${term} `));
}

/**
 * Respuesta del cliente sin IA: busca en el guion de la situación la primera
 * frase que encaje con lo que ha dicho el alumno; si no hay ninguna, sigue con
 * la conversación prevista.
 */
export function generateCustomerReply(
  scenario: RoleplayScenario,
  userMessage: string,
  _turnCount: number,
  { scriptKey = scenario.key, previousReplies = [] }: CustomerReplyOptions = {},
): string {
  // Seguridad alimentaria: nunca se acepta un «es seguro» sin confirmar en cocina.
  if (isAllergenScenario(scriptKey)) return generateAllergenReply(scriptKey, userMessage);
  if (isAllergyScript(scriptKey) && assertsUnverifiedSafety(userMessage)) {
    return generateAllergenReply('pm03_nut_allergy', userMessage);
  }

  const script = CLIENT_SCRIPTS[scriptKey];
  if (!script) return CLOSING_REPLY;

  const text = normalizeText(userMessage);
  const isNew = (reply: string) => !previousReplies.includes(reply);

  const intent = script.intents.find((i) => isNew(i.reply) && mentions(text, i.when));
  if (intent) return intent.reply;
  if (isNew(WAITING_REPLY) && mentions(text, WAITING_TERMS)) return WAITING_REPLY;

  // En orden: la última frase es una despedida.
  return script.followUps.find(isNew) ?? CLOSING_REPLY;
}
