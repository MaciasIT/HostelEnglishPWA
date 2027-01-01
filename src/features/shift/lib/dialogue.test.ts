import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import type { Conversation } from '@/store/types';
import { dialogueLines } from './dialogue';

const { conversations } = JSON.parse(
  readFileSync(resolve(__dirname, '../../../../public/data/conversations_extended_v4.json'), 'utf8'),
) as { conversations: Conversation[] };

it('en los 103 diálogos hay algo que decir y algo que escuchar, y nunca se hace de cliente', () => {
  const bad = conversations.filter((c) => {
    const lines = dialogueLines(c);
    const mine = lines.filter((l) => l.mine);
    return (
      mine.length === 0 ||
      mine.length === lines.length ||
      mine.some((l) => /Cliente|Huésped|Comensal/.test(l.turn.speaker)) ||
      lines.some((l) => !l.turn.eu || !l.turn.es)
    );
  });
  expect(bad.map((c) => c.id)).toEqual([]);
});
