import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

import { useAudioManager } from '@/hooks/useAudioManager';
import useSpeechRecognition from '@/hooks/useSpeechRecognition';

import { cleanAiReply, useRoleplayController } from './useRoleplayController';
import { getScenario } from './scenarios';
import { getCloudLLMClient } from '@/services/llm/cloudLLMClient';

vi.mock('@/hooks/useAudioManager');
vi.mock('@/hooks/useSpeechRecognition');

const mockSpeak = vi.fn();
const mockCancel = vi.fn();
const mockStartListening = vi.fn();
const mockStopListening = vi.fn();

const ownScenario = getScenario('checkin')!;
const lastTurn = <T,>(turns: readonly T[]): T | undefined => turns[turns.length - 1];

beforeEach(() => {
  vi.clearAllMocks();

  vi.mocked(useAudioManager).mockReturnValue({
    speak: mockSpeak.mockResolvedValue({ engine: 'web-speech', ok: true, attempted: ['web-speech'] }),
    cancel: mockCancel,
    preload: vi.fn(async () => {}),
    status: 'idle',
    waveformState: 'idle',
    engine: 'web-speech',
  } as unknown as ReturnType<typeof useAudioManager>);

  vi.mocked(useSpeechRecognition).mockReturnValue({
    isListening: false,
    transcript: '',
    startListening: mockStartListening,
    stopListening: mockStopListening,
    browserSupportsSpeechRecognition: true,
    error: null,
    requestingPermission: false,
  });
});

describe('useRoleplayController', () => {
  it('start presenta la apertura y la sintetiza, sin cargar nada', async () => {
    const { result } = renderHook(() => useRoleplayController(ownScenario));

    await act(async () => {
      await result.current.actions.start();
    });

    expect(result.current.phase).toBe('prompting');
    expect(result.current.turns[0]).toEqual({
      role: 'client',
      text: ownScenario.openingLine,
      source: 'script',
    });
    expect(mockSpeak).toHaveBeenCalledWith(
      ownScenario.openingLine,
      expect.objectContaining({ language: 'en' }),
    );
  });

  it('genera una respuesta del cliente cuando el objetivo aún no se cumple', async () => {
    const { result } = renderHook(() => useRoleplayController(ownScenario));
    await act(async () => {
      await result.current.actions.start();
    });

    await act(async () => {
      result.current.actions.submitText('Could I see your reservation and passport?');
    });

    // 2 términos (< 3): no completa, responde el guion y añade la respuesta del cliente.
    expect(result.current.phase).toBe('prompting');
    expect(lastTurn(result.current.turns)).toMatchObject({ role: 'client', source: 'script' });
  });

  it('completa la sesión al resolver en el mínimo de turnos con el vocabulario esperado', async () => {
    const { result } = renderHook(() => useRoleplayController(ownScenario));
    await act(async () => {
      await result.current.actions.start();
    });

    await act(async () => {
      result.current.actions.submitText('Could I see your reservation and passport?');
    });
    await act(async () => {
      result.current.actions.submitText('Let me check the availability of a room.');
    });
    await act(async () => {
      result.current.actions.submitText(
        "We have a room available and I apologise. Here is your confirmation.",
      );
    });

    expect(result.current.phase).toBe('completed');
    expect(result.current.result?.objectiveMet).toBe(true);
    expect(result.current.result?.turnsUsed).toBe(3);
    expect(result.current.result?.foundVocabulary).toEqual(
      expect.arrayContaining(['room', 'apologise', 'confirmation']),
    );
  });

  it('procesa la transcripción final del ASR como un turno del alumno', async () => {
    const { result, rerender } = renderHook(
      ({ scenario }) => useRoleplayController(scenario),
      { initialProps: { scenario: ownScenario } },
    );

    await act(async () => {
      await result.current.actions.start();
    });
    expect(result.current.phase).toBe('prompting');

    // El ASR "escucha" y entrega la transcripción final.
    vi.mocked(useSpeechRecognition).mockReturnValue({
      isListening: false,
      transcript: 'Could I see your reservation and passport?',
      startListening: mockStartListening,
      stopListening: mockStopListening,
      browserSupportsSpeechRecognition: true,
      error: null,
      requestingPermission: false,
    });
    rerender({ scenario: ownScenario });

    await waitFor(() => {
      expect(result.current.turns.some((t) => t.role === 'user')).toBe(true);
    });
    expect(lastTurn(result.current.turns)?.role).toBe('client');
  });

  it('toggleListening alterna entre iniciar y detener el reconocimiento', async () => {
    const { result, rerender } = renderHook(
      ({ scenario }) => useRoleplayController(scenario),
      { initialProps: { scenario: ownScenario } },
    );

    act(() => result.current.actions.toggleListening());
    expect(mockStartListening).toHaveBeenCalledTimes(1);

    vi.mocked(useSpeechRecognition).mockReturnValue({
      isListening: true,
      transcript: '',
      startListening: mockStartListening,
      stopListening: mockStopListening,
      browserSupportsSpeechRecognition: true,
      error: null,
      requestingPermission: false,
    });
    rerender({ scenario: ownScenario });

    act(() => result.current.actions.toggleListening());
    expect(mockStopListening).toHaveBeenCalledTimes(1);
  });
});

describe('useRoleplayController — asistencia (FC-04)', () => {
  it('muestra la pista pasados 8 segundos de inactividad en fase de espera', async () => {
    vi.useFakeTimers();
    try {
      const { result } = renderHook(() => useRoleplayController(ownScenario));
      await act(async () => {
        await result.current.actions.start();
      });

      expect(result.current.phase).toBe('prompting');
      expect(result.current.hintVisible).toBe(false);

      act(() => {
        vi.advanceTimersByTime(8000);
      });

      expect(result.current.hintVisible).toBe(true);
      expect(result.current.hint).not.toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('no muestra la pista antes de los 8 segundos', async () => {
    vi.useFakeTimers();
    try {
      const { result } = renderHook(() => useRoleplayController(ownScenario));
      await act(async () => {
        await result.current.actions.start();
      });

      act(() => {
        vi.advanceTimersByTime(3000);
      });

      expect(result.current.hintVisible).toBe(false);
      expect(result.current.hint).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('descartar la pista la oculta', async () => {
    vi.useFakeTimers();
    try {
      const { result } = renderHook(() => useRoleplayController(ownScenario));
      await act(async () => {
        await result.current.actions.start();
      });

      act(() => {
        vi.advanceTimersByTime(8000);
      });
      expect(result.current.hintVisible).toBe(true);

      act(() => result.current.actions.dismissHint());
      expect(result.current.hintVisible).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('oculta la pista al recibir un turno del alumno', async () => {
    vi.useFakeTimers();
    try {
      const { result } = renderHook(() => useRoleplayController(ownScenario));
      await act(async () => {
        await result.current.actions.start();
      });

      act(() => {
        vi.advanceTimersByTime(8000);
      });
      expect(result.current.hintVisible).toBe(true);

      act(() => {
        result.current.actions.submitText('Could I see your reservation?');
      });
      expect(result.current.hintVisible).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('detecta una descortesía y expone la corrección post-turno', async () => {
    const { result } = renderHook(() => useRoleplayController(ownScenario));
    await act(async () => {
      await result.current.actions.start();
    });

    await act(async () => {
      result.current.actions.submitText('Give me the menu.');
    });

    expect(result.current.turnFeedback).not.toBeNull();
    expect(result.current.turnFeedback?.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ label: 'give me' })]),
    );
  });

  it('no emite corrección cuando el turno es cortés', async () => {
    const { result } = renderHook(() => useRoleplayController(ownScenario));
    await act(async () => {
      await result.current.actions.start();
    });

    await act(async () => {
      result.current.actions.submitText('Could you please help me find my reservation?');
    });

    expect(result.current.turnFeedback).toBeNull();
  });

  it('calcula el resumen de feedback al completar la sesión', async () => {
    const { result } = renderHook(() => useRoleplayController(ownScenario));
    await act(async () => {
      await result.current.actions.start();
    });

    await act(async () => {
      result.current.actions.submitText('Could I see your reservation and passport?');
    });
    await act(async () => {
      result.current.actions.submitText('Let me check the availability of a room.');
    });
    await act(async () => {
      result.current.actions.submitText(
        "We have a room available and I apologise. Here is your confirmation.",
      );
    });

    expect(result.current.phase).toBe('completed');
    expect(result.current.feedbackSummary).not.toBeNull();
    expect(result.current.feedbackSummary?.technicalVocabularyUsed).toEqual(
      expect.arrayContaining(['room', 'apologise', 'confirmation', 'reservation', 'passport']),
    );
  });
});

describe('useRoleplayController — cliente con IA', () => {
  const client = getCloudLLMClient();
  const reply = (fullText: string) => ({ id: 'ai-1', fullText, elapsedMs: 200 });
  let generate: MockInstance<typeof client.generate>;

  beforeEach(() => {
    vi.spyOn(client, 'isConfigured', 'get').mockReturnValue(true);
    generate = vi.spyOn(client, 'generate').mockResolvedValue(reply('Yes, here is my passport.'));
  });
  afterEach(() => vi.restoreAllMocks());

  async function startWith(options: Parameters<typeof useRoleplayController>[1], scenario = ownScenario) {
    const view = renderHook(() => useRoleplayController(scenario, options));
    await act(async () => view.result.current.actions.start());
    return view;
  }

  it('si no se elige la IA, no se envía nada aunque el proxy esté disponible', async () => {
    const { result } = await startWith({});
    await act(async () => result.current.actions.submitText('May I have your ID, please?'));
    expect(generate).not.toHaveBeenCalled();
    expect(lastTurn(result.current.turns)?.source).toBe('script');
  });

  it('con IA, la respuesta es suya, se marca como tal y se dice en voz alta', async () => {
    const { result } = await startWith({ mode: 'ai' });
    await act(async () => result.current.actions.submitText('May I have your ID, please?'));
    expect(lastTurn(result.current.turns)).toEqual({
      role: 'client',
      text: 'Yes, here is my passport.',
      source: 'ai',
    });
    expect(mockSpeak).toHaveBeenCalledWith('Yes, here is my passport.', expect.anything());
    expect(result.current.aiNotice).toBeNull();
  });

  it('los casos de alergia no se envían a la IA ni pidiéndolo', async () => {
    const { result } = await startWith({ mode: 'ai' }, getScenario('restaurant')!);
    await act(async () => result.current.actions.submitText('Good evening.'));
    expect(generate).not.toHaveBeenCalled();
  });

  it('recorta los turnos muy largos', async () => {
    const { result } = await startWith({ mode: 'ai' });
    await act(async () => result.current.actions.submitText('a'.repeat(5000)));
    const sent = generate.mock.calls[0][0];
    expect(sent.find((m) => m.role === 'user')?.content).toHaveLength(500);
  });

  it.each([
    [{ code: 'HTTP_ERROR', message: '', status: 429 }, /límite de uso/],
    [{ code: 'NETWORK', message: '' }, /no ha respondido/],
  ])('si la IA falla, avisa, sigue con el guion y no vuelve a llamarla', async (error, notice) => {
    generate.mockRejectedValue(error);
    const { result } = await startWith({ mode: 'ai' });
    await act(async () => result.current.actions.submitText('Good evening.'));
    await act(async () => result.current.actions.submitText('Of course.'));

    expect(result.current.aiNotice).toMatch(notice);
    expect(lastTurn(result.current.turns)?.source).toBe('script');
    expect(result.current.phase).toBe('prompting');
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it('una respuesta vacía también pasa al guion', async () => {
    generate.mockResolvedValue(reply('  *sighs*  '));
    const { result } = await startWith({ mode: 'ai' });
    await act(async () => result.current.actions.submitText('Good evening.'));
    expect(lastTurn(result.current.turns)?.source).toBe('script');
  });

  it('si se sale mientras la IA piensa, su respuesta tardía se descarta', async () => {
    let finish!: (value: ReturnType<typeof reply>) => void;
    generate.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    const { result } = await startWith({ mode: 'ai' });
    act(() => result.current.actions.submitText('Good evening.'));
    await act(async () => result.current.actions.reset());
    mockSpeak.mockClear();
    await act(async () => finish(reply('Too late.')));

    expect(result.current.phase).toBe('idle');
    expect(result.current.turns).toEqual([]);
    expect(mockSpeak).not.toHaveBeenCalled();
  });
});

describe('cleanAiReply', () => {
  it.each([
    ['Customer: *smiles* Yes, please.', 'Yes, please.'],
    ['"I see. Thank you."', 'I see. Thank you.'],
    ["It's room 204.", "It's room 204."],
  ])('%s → %s', (input, expected) => expect(cleanAiReply(input)).toBe(expected));
});
