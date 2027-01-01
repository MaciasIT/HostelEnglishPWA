import type { Conversation, ConversationTurn } from '@/store/types';

const CUSTOMERS = new Set(['Cliente', 'Huésped', 'Comensal']);

export interface DialogueLine {
  turn: ConversationTurn;
  /** La dice la persona que practica. */
  mine: boolean;
}

/** Reparte el diálogo: habla el cliente y responde quien practica. */
export function dialogueLines({ dialogue }: Conversation): DialogueLine[] {
  const speakers = [...new Set(dialogue.map((turn) => turn.speaker))];
  // En los diálogos entre compañeros no hay cliente: se practica el segundo que habla.
  const me = speakers.some((s) => CUSTOMERS.has(s)) ? speakers.find((s) => !CUSTOMERS.has(s)) : speakers[1];
  return dialogue.map((turn) => ({ turn, mine: turn.speaker === me }));
}
