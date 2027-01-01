import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { buildCertification } from '@/services/certificationCalculator';
import ExamResults from './ExamResults';

const show = (correct: number, byRole: boolean) => {
  const certification = byRole
    ? buildCertification({
        studentName: 'Ana García',
        role: 'bar',
        questionResults: Array.from({ length: 10 }, (_, i) => ({
          phraseId: String(i),
          category: 'Bar',
          correct: i < correct,
          responseTimeMs: 1000,
        })),
      })
    : null;
  render(
    <ExamResults
      score={correct}
      total={10}
      incorrectIds={[]}
      phrases={[]}
      targetLanguage="en"
      onRestart={vi.fn()}
      onExit={vi.fn()}
      certification={certification}
    />,
  );
};
const download = () => screen.queryByRole('button', { name: 'Descargar diploma' });

describe('ExamResults', () => {
  it('por puesto, con 7 de 10 aprueba y ofrece el diploma', () => {
    show(7, true);
    expect(screen.getByText('¡APROBADO!')).toBeInTheDocument();
    expect(download()).toBeInTheDocument();
  });

  it('por puesto, con 6 de 10 no hay diploma', () => {
    show(6, true);
    expect(screen.getByText('CASI LO TIENES')).toBeInTheDocument();
    expect(download()).toBeNull();
  });

  it('el examen global pide 8 de 10 y nunca da diploma', () => {
    show(10, false);
    expect(screen.getByText('¡APROBADO!')).toBeInTheDocument();
    expect(download()).toBeNull();
  });

  it('en el examen global, 7 de 10 no basta', () => {
    show(7, false);
    expect(screen.getByText('CASI LO TIENES')).toBeInTheDocument();
  });
});
