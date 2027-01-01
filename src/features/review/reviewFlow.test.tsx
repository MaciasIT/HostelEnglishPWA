import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router';
import Flashcards from '@/pages/Flashcards';
import ReviewTodayCard from './ReviewTodayCard';
import { useAppStore } from '@/store/useAppStore';
import { migrateFromProgress } from '@/services/fsrsScheduler';
import { useQuizLogic } from '@/features/quiz/hooks/useQuizLogic';
import { useDictationLogic } from '@/features/dictation/hooks/useDictationLogic';
import { useExamLogic } from '@/features/exam/hooks/useExamLogic';

const frases = ['One', 'Two', 'Three', 'Four', 'Five'].map((en, i) => ({
  id: i + 1, es: `es-${en}`, en, eu: `eu-${en}`, categoria: 'Bar',
}));
const due = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, migrateFromProgress(id, 2)]));
const items = () => useAppStore.getState().reviewItems;

const open = (path: string, ui: React.ReactElement) =>
  render(<MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>);
const flip = () => fireEvent.click(screen.getByRole('button', { name: /Tarjeta de estudio/ }));
const rate = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }));

describe('repaso de principio a fin', () => {
  beforeEach(() => {
    useAppStore.setState({ frases, frasesLoaded: true, categories: ['Bar'], progress: {}, reviewItems: {}, dailyActivity: {} });
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('el panel dice cuántas frases tocan hoy y lleva a repasarlas', () => {
    useAppStore.setState({ reviewItems: due('1', '2') });
    open('/', <ReviewTodayCard />);
    expect(screen.getByRole('link', { name: /2 frases te esperan/ })).toHaveAttribute('href', '/flashcards?repaso=hoy');
  });

  it('sin repasos pendientes no ofrece un enlace vacío', () => {
    open('/', <ReviewTodayCard />);
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('repasa solo lo de hoy, repite lo fallado y termina', () => {
    useAppStore.setState({ reviewItems: due('2', '4') });
    open('/flashcards?repaso=hoy', <Flashcards />);

    expect(screen.getByText('"Two"')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: '¿Te la sabías?' })).toBeNull();
    flip();
    rate(/Otra vez/);
    expect(screen.getByText(/otra vez al final/)).toBeInTheDocument();

    expect(screen.getByText('"Four"')).toBeInTheDocument();
    flip();
    rate(/Bien/);
    expect(screen.getByText(/Esta frase volverá (mañana|dentro de)/)).toBeInTheDocument();

    expect(screen.getByText('"Two"')).toBeInTheDocument();
    flip();
    rate(/Fácil/);
    expect(screen.getByText('¡Has terminado los repasos de hoy!')).toBeInTheDocument();
    expect(items()['2'].state).toBe('relearning');
    expect(items()['4'].reps).toBe(3);
  });

  it('valorar en el modo libre crea la ficha y pasa a la siguiente', () => {
    open('/flashcards', <Flashcards />);
    fireEvent.click(screen.getByText(/Empezar Ahora/i));
    flip();
    rate(/Difícil/);
    expect(items()['1'].reps).toBe(1);
    expect(screen.getByText('"Two"')).toBeInTheDocument();
  });

  it('el quiz programa tanto aciertos como fallos', () => {
    const { result } = renderHook(() => useQuizLogic(null, 'multiple'));
    act(() => result.current.actions.startQuiz());
    const first = result.current.state.currentQuestion!.target;
    act(() => result.current.actions.handleAnswer('respuesta incorrecta'));
    expect(items()[String(first.id)].state).toBe('relearning');
    act(() => { useAppStore.setState({ reviewItems: {} }); });
    act(() => result.current.actions.handleNextQuestion());
    const second = result.current.state.currentQuestion!.target;
    act(() => result.current.actions.handleAnswer(second.en));
    expect(items()[String(second.id)].state).toBe('review');
  });

  it('en el dictado, copiar la solución tras fallar no cuenta como acierto', () => {
    const { result } = renderHook(() => useDictationLogic());
    act(() => result.current.actions.selectNewPhrase());
    const phrase = result.current.state.currentPhrase!;
    act(() => result.current.actions.setUserAnswer('zzzzzzzz'));
    act(() => result.current.actions.handleCheckAnswer());
    act(() => result.current.actions.setUserAnswer(phrase.en));
    act(() => result.current.actions.handleCheckAnswer());
    expect(result.current.state.feedback?.isCorrect).toBe(true);
    expect(items()[String(phrase.id)]).toMatchObject({ state: 'relearning', reps: 1 });
  });

  it('el examen programa cada pregunta respondida', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useExamLogic());
    act(() => result.current.actions.startExam({ limit: 2, role: '', studentName: '' }));
    const phrase = result.current.currentQuestion;
    act(() => result.current.actions.handleAnswer('mal'));
    act(() => { vi.advanceTimersByTime(700); });
    expect(items()[String(phrase.id)].state).toBe('relearning');
  });
});
