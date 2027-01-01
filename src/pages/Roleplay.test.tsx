import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MemoryRouter } from 'react-router';

import Roleplay from './Roleplay';
import { getCloudLLMClient } from '@/services/llm/cloudLLMClient';
import { useAudioManager } from '@/hooks/useAudioManager';
import useSpeechRecognition from '@/hooks/useSpeechRecognition';
import { CANONICAL_ROLEPLAY_SCENARIOS, resolveScenarioMeta } from '@/features/roleplay/scenarios';

vi.mock('@/hooks/useAudioManager');
vi.mock('@/hooks/useSpeechRecognition');

const mockSpeak = vi.fn();

const checkin = CANONICAL_ROLEPLAY_SCENARIOS[0];
const checkinTitle = resolveScenarioMeta(checkin.key).title;

beforeEach(() => {
  vi.clearAllMocks();

  vi.mocked(useAudioManager).mockReturnValue({
    speak: mockSpeak.mockResolvedValue({ engine: 'web-speech', ok: true, attempted: ['web-speech'] }),
    cancel: vi.fn(),
    preload: vi.fn(async () => {}),
    status: 'idle',
    waveformState: 'idle',
    engine: 'web-speech',
  } as unknown as ReturnType<typeof useAudioManager>);

  vi.mocked(useSpeechRecognition).mockReturnValue({
    isListening: false,
    transcript: '',
    startListening: vi.fn(),
    stopListening: vi.fn(),
    browserSupportsSpeechRecognition: true,
    error: null,
    requestingPermission: false,
  });
});

afterEach(() => cleanup());

const renderPage = () =>
  render(
    <MemoryRouter>
      <Roleplay />
    </MemoryRouter>,
  );

describe('<Roleplay />', () => {
  it('muestra la intro con el título del módulo', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: /Roleplay Conversacional/i })).toBeInTheDocument();
  });

  it('lista los 5 escenarios canónicos tras empezar', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /Empezar Ahora/i }));

    for (const scenario of CANONICAL_ROLEPLAY_SCENARIOS) {
      const meta = resolveScenarioMeta(scenario.key);
      expect(screen.getByRole('button', { name: new RegExp(meta.title, 'i') })).toBeInTheDocument();
    }
  });

  it('presenta el objetivo y permite comenzar la conversación', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /Empezar Ahora/i }));
    await user.click(screen.getByRole('button', { name: new RegExp(checkinTitle, 'i') }));

    expect(screen.getByRole('button', { name: /COMENZAR CONVERSACIÓN/i })).toBeInTheDocument();
    expect(screen.getByText(checkin.objective)).toBeInTheDocument();
  });

  it('arranca la conversación y muestra la apertura del cliente', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /Empezar Ahora/i }));
    await user.click(screen.getByRole('button', { name: new RegExp(checkinTitle, 'i') }));
    await user.click(screen.getByRole('button', { name: /COMENZAR CONVERSACIÓN/i }));

    expect(await screen.findByText(checkin.openingLine)).toBeInTheDocument();
    expect(screen.getByText('Cliente · Guion')).toBeInTheDocument();
    expect(mockSpeak).toHaveBeenCalledWith(
      checkin.openingLine,
      expect.objectContaining({ language: 'en' }),
    );
  });

  it('«Generar Situación Inesperada» muestra esqueleto y luego un escenario procedural', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /Empezar Ahora/i }));
    await user.click(screen.getByRole('radio', { name: /Australiano/i }));
    await user.click(screen.getByRole('button', { name: /Generar Situación Inesperada/i }));

    expect(screen.getByTestId('scenario-skeleton')).toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: /COMENZAR CONVERSACIÓN/i }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Acento: Australiano/i)).toBeInTheDocument();
  });

  it('el reto de cortesía (?reto=cortesia) lanza un escenario sin pasar por la intro', async () => {
    render(
      <MemoryRouter initialEntries={['/roleplay?reto=cortesia']}>
        <Roleplay />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('button', { name: /COMENZAR CONVERSACIÓN/i }),
    ).toBeInTheDocument();
  });

  it('muestra el panel de cortesía tras responder en un turno', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /Empezar Ahora/i }));
    await user.click(screen.getByRole('button', { name: new RegExp(checkinTitle, 'i') }));
    await user.click(screen.getByRole('button', { name: /COMENZAR CONVERSACIÓN/i }));
    await screen.findByText(checkin.openingLine);

    await user.type(screen.getByRole('textbox'), 'Wait.');
    await user.keyboard('{Enter}');

    expect(await screen.findByTestId('politeness-panel')).toBeInTheDocument();
  });

  describe('elegir quién hace de cliente', () => {
    const open = async (scenarioTitle: string) => {
      const user = userEvent.setup();
      renderPage();
      await user.click(screen.getByRole('button', { name: /Empezar Ahora/i }));
      await user.click(screen.getByRole('button', { name: scenarioTitle }));
      return user;
    };
    beforeEach(() => {
      vi.spyOn(getCloudLLMClient(), 'isConfigured', 'get').mockReturnValue(true);
    });
    afterEach(() => vi.restoreAllMocks());

    it('empieza en guion y avisa de qué se envía al elegir IA', async () => {
      const user = await open(checkinTitle);
      expect(screen.getByRole('radio', { name: 'Guion' })).toBeChecked();
      expect(screen.queryByRole('note')).toBeNull();

      await user.click(screen.getByRole('radio', { name: 'IA' }));
      expect(screen.getByRole('note')).toHaveTextContent(/Nous Research.*datos personales/i);
    });

    it('en los casos de alergia no deja elegir IA', async () => {
      await open(resolveScenarioMeta('restaurant').title);
      expect(screen.getByRole('radio', { name: 'IA' })).toBeDisabled();
      expect(screen.getByText(/siempre con guion/i)).toBeInTheDocument();
    });
  });
});
