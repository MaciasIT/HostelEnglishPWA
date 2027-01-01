import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Lo que un test de diez preguntas no puede prometer. */
const FILES = [
  'src/pages/MiTurno.tsx',
  'src/features/shift/components/ShiftSummary.tsx',
  'src/features/shift/components/ShiftLink.tsx',
  'src/pages/Examen.tsx',
  'src/pages/Equipo.tsx',
  'src/pages/Progreso.tsx',
  'src/features/exam/components/ExamSetup.tsx',
  'src/features/exam/components/ExamResults.tsx',
  'src/components/CertificationBadge.tsx',
  'src/services/certificationCalculator.ts',
  'src/features/equipo/equipoAudit.ts',
  'src/features/progress/lib/diploma.ts',
  'src/features/progress/components/DiplomaDownload.tsx',
];

const BANNED = [
  /nivel(es)? oral(es)?/i,
  /\baptas?\b/i,
  /oficial/i,
  /verificad[ao]/i,
  /al[eé]rgenos/i,
  /\b[AB][12]\b/,
  /se certifica|certificado (a|de|en)\b/i,
  /portfolio profesional/i,
  /certificación/i,
];

describe('textos honestos en examen, diploma y /equipo', () => {
  it.each(FILES)('%s no promete más de lo que mide', (file) => {
    const text = readFileSync(resolve(__dirname, '../..', file), 'utf8')
      // Decir que NO es oficial es justo lo que queremos.
      .split('sin validez oficial')
      .join('');
    expect(BANNED.filter((rule) => rule.test(text)).map(String)).toEqual([]);
  });
});
