import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSession, type ShiftStep } from '@/features/shift/lib/session';
import { useAppStore } from '@/store/useAppStore';
import { localDay } from '@/utils/localDay';
import { canSpeak, playAudio, stopAudio } from '@/utils/audio';
import ShiftLink from '@/features/shift/components/ShiftLink';
import MiTurno from './MiTurno';

vi.mock('@/utils/audio', () => ({ playAudio: vi.fn(async () => {}), stopAudio: vi.fn(), canSpeak: vi.fn(async () => true) }));

const data = (file: string) => JSON.parse(readFileSync(resolve(__dirname, '../../public/data', file), 'utf8'));
const phrases = data('hostelenglish_dataset_clean.json').phrases;
const conversations = data('conversations_extended_v4.json').conversations;
const roleplays = data('roleplays.json');

const open = () => render(<MemoryRouter><MiTurno /></MemoryRouter>);
const state = () => useAppStore.getState();

beforeEach(() => {
  // Chrome reciente devuelve una promesa; React rompe la página si un efecto la deja escapar.
  vi.spyOn(window, 'scrollTo').mockImplementation((() => Promise.resolve()) as never);
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => roleplays })));
  useAppStore.setState((s) => ({
    frases: phrases,
    conversations,
    shift: null,
    recentSituations: [],
    reviewItems: {},
    progress: {},
    dailyActivity: {},
    prefs: { ...s.prefs, selectedRole: 'bar', targetLanguage: 'en' },
  }));
});

async function answer(user: ReturnType<typeof userEvent.setup>, rating: RegExp) {
  await user.click(await screen.findByRole('button', { name: 'Ver cómo se dice' }));
  await user.click(screen.getByRole('button', { name: rating }));
}

describe('Mi turno · cinco frases', () => {
  it('enseña el español, destapa la frase y guarda el repaso', async () => {
    const user = userEvent.setup();
    open();
    expect(await screen.findByText('Frase 1 de 5')).toBeInTheDocument();
    const phrase = phrases.find((p: { id: number }) => String(p.id) === state().shift!.queue[0]);
    expect(screen.getByRole('heading', { name: phrase.es })).toHaveFocus();
    expect(screen.queryByText(phrase.en)).toBeNull();

    await answer(user, /^Bien/);
    expect(state().reviewItems[String(phrase.id)].reps).toBe(1);
    expect(state().dailyActivity[localDay()]).toBe(1);
    expect(screen.getByText('Frase 2 de 5')).toBeInTheDocument();
  });

  it('al cerrar y volver sigue en la misma frase y no apunta dos veces', async () => {
    const user = userEvent.setup();
    const first = open();
    await answer(user, /^Bien/);
    const saved = JSON.stringify([state().shift, state().reviewItems]);
    first.unmount();
    expect(stopAudio).toHaveBeenCalled();
    open();
    expect(await screen.findByText('Frase 2 de 5')).toBeInTheDocument();
    expect(JSON.stringify([state().shift, state().reviewItems])).toBe(saved);
  });

  it('una fallada vuelve una vez y luego se pasa a la escucha', async () => {
    const user = userEvent.setup();
    open();
    await answer(user, /^Otra vez/);
    for (let i = 0; i < 4; i++) await answer(user, /^Fácil/);
    expect(screen.getByText('Otra vez', { selector: 'p' })).toBeInTheDocument();
    await answer(user, /^Otra vez/);
    expect(screen.getByText(/Paso 2 de 3/)).toBeInTheDocument();
  });

  it('una ronda de ayer no se retoma', async () => {
    open();
    await screen.findByText('Frase 1 de 5');
    const yesterday = { ...state().shift!, day: '2020-01-01', queue: state().shift!.queue.slice(3) };
    useAppStore.setState({ shift: yesterday });
    await waitFor(() => expect(state().shift!.day).toBe(localDay()));
    expect(state().shift!.queue).toHaveLength(5);
  });

  it('en euskera enseña la frase en euskera', async () => {
    useAppStore.setState((s) => ({ prefs: { ...s.prefs, targetLanguage: 'eu' } }));
    const user = userEvent.setup();
    open();
    await user.click(await screen.findByRole('button', { name: 'Ver cómo se dice' }));
    const phrase = phrases.find((p: { id: number }) => String(p.id) === state().shift!.queue[0]);
    expect(screen.getByText(phrase.eu)).toHaveAttribute('lang', 'eu');
  });

  it('sin puesto elegido espera, no inventa una ronda', async () => {
    useAppStore.setState((s) => ({ prefs: { ...s.prefs, selectedRole: null } }));
    open();
    await new Promise((r) => setTimeout(r, 50));
    expect(state().shift).toBeNull();
  });
});

/** Coloca la ronda directamente en un paso. */
function at(step: ShiftStep, situationId = 'order_taking', language: 'en' | 'eu' = 'en') {
  const bar = phrases.filter((p: { categoria: string }) => p.categoria === 'Bar').slice(0, 5);
  const ids = bar.map((p: { id: number }) => String(p.id));
  const context = { day: localDay(), role: 'bar' as const, language };
  useAppStore.setState((s) => ({
    prefs: { ...s.prefs, targetLanguage: language },
    shift: { ...createSession({ phraseIds: ids, listeningId: ids[1], situationId }, context), step, queue: [] },
  }));
  return bar[1] as { id: number; es: string; en: string; eu: string };
}

describe('Mi turno · escucha', () => {
  const write = async (user: ReturnType<typeof userEvent.setup>, text: string) => {
    await user.click(screen.getByLabelText('Escribe lo que has oído'));
    await user.paste(text);
    await user.click(screen.getByRole('button', { name: 'Comprobar' }));
  };

  it('suena normal y más despacio, y acertar deja seguir', async () => {
    const phrase = at('listening');
    const user = userEvent.setup();
    open();
    await user.click(await screen.findByRole('button', { name: 'Escuchar' }));
    await user.click(screen.getByRole('button', { name: 'Más despacio' }));
    const calls = vi.mocked(playAudio).mock.calls.slice(-2);
    expect(calls.map((c) => c[0])).toEqual([phrase.en, phrase.en]);
    expect(calls[1][2]!.rate).toBeLessThan(calls[0][2]!.rate);

    await write(user, phrase.en.toLowerCase());
    expect(screen.getByText('¡Bien! La has entendido.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Seguir' }));
    expect(screen.getByText(/Paso 3 de 3/)).toBeInTheDocument();
  });

  it('al fallar enseña la frase, deja otro intento y solo cuenta el primero', async () => {
    const phrase = at('listening');
    const user = userEvent.setup();
    open();
    await screen.findByText('¿Qué te han dicho?');
    await write(user, 'no lo sé');
    expect(screen.getByText(phrase.en)).toBeInTheDocument();
    const saved = JSON.stringify(state().reviewItems);
    expect(state().reviewItems[String(phrase.id)].state).toBe('relearning');
    await write(user, phrase.en);
    expect(screen.getByText('¡Bien! La has entendido.')).toBeInTheDocument();
    expect(JSON.stringify(state().reviewItems)).toBe(saved);
  });

  it('saltar no cuenta como fallo, y avisa si no hay voz', async () => {
    vi.mocked(canSpeak).mockResolvedValueOnce(false);
    at('listening');
    const user = userEvent.setup();
    open();
    expect(await screen.findByText(/no tiene voz para leerla/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Saltar este paso' }));
    expect(state().reviewItems).toEqual({});
    expect(state().shift!.step).toBe('situation');
  });
});

describe('Mi turno · situación', () => {
  const keys: string[] = roleplays.map((r: { key: string }) => r.key);

  it.each(keys)('%s se puede terminar con el guion, sin enviar nada', async (key) => {
    at('situation', key);
    const user = userEvent.setup();
    open();
    await user.click(await screen.findByRole('button', { name: 'Empezar' }));
    for (let i = 0; i < 5 && !screen.queryByText('Situación terminada'); i++) {
      await user.click(screen.getByLabelText('Respuesta del alumno'));
      await user.paste('One moment, please. I will check it with my colleague.');
      await user.click(screen.getByRole('button', { name: 'Enviar respuesta' }));
    }
    expect(screen.getByText('Situación terminada')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Terminar' }));
    expect(state()).toMatchObject({ shift: { step: 'done' }, recentSituations: [key] });
    const sent = vi.mocked(fetch).mock.calls.map((c) => String(c[0]));
    expect(sent.filter((url) => !url.includes('roleplays.json'))).toEqual([]);
  });

  it('en euskera se escucha al cliente y se destapa la respuesta', async () => {
    const dialogue = conversations.find((c: { categoria: string }) => c.categoria === 'Bar');
    at('situation', String(dialogue.id), 'eu');
    const user = userEvent.setup();
    open();
    await user.click(await screen.findByRole('button', { name: 'Empezar' }));
    for (const turn of dialogue.dialogue) {
      if (!/Cliente|Huésped/.test(turn.speaker)) {
        expect(screen.queryByText(turn.eu)).toBeNull();
        await user.click(screen.getByRole('button', { name: 'Ver cómo se dice' }));
      }
      expect(screen.getByText(turn.eu)).toHaveAttribute('lang', 'eu');
      expect(vi.mocked(playAudio).mock.lastCall?.slice(0, 2)).toEqual([turn.eu, 'eu']);
      await user.click(screen.getByRole('button', { name: /^(Seguir|Terminar)$/ }));
    }
    expect(state().shift!.step).toBe('done');
  });
});

describe('Mi turno · final y entrada', () => {
  const link = () => screen.getByTestId('shift-link');
  const showLink = () => render(<MemoryRouter><ShiftLink /></MemoryRouter>);

  it('dice cuándo vuelve cada frase, sin notas', async () => {
    const bar = at('done');
    state().reviewPhrase(String(bar.id), 'again');
    open();
    expect(await screen.findByRole('heading', { name: 'Hecho por hoy' })).toHaveFocus();
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
    expect(screen.getByText(/Vuelve mañana/)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/%|\/100|\bnivel\b/i);
  });

  it('«Otra ronda» no repite las frases ya hechas', async () => {
    at('done');
    const before = state().shift!.phraseIds;
    for (const id of before) state().reviewPhrase(id, 'good');
    const user = userEvent.setup();
    open();
    await screen.findByText('Hecho por hoy');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Otra ronda' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Otra ronda' }));
    expect(await screen.findByText('Frase 1 de 5')).toBeInTheDocument();
    expect(state().shift!.phraseIds.filter((id) => before.includes(id))).toEqual([]);
  });

  it('el botón distingue sin empezar, a medias y terminada', () => {
    const first = showLink();
    expect(link()).toHaveTextContent('Mi turno · 5 minutos');
    first.unmount();
    at('listening');
    const second = showLink();
    expect(link()).toHaveTextContent('Seguir mi turno');
    second.unmount();
    at('done');
    showLink();
    expect(link()).toHaveTextContent('Hecho por hoy');
    expect(link()).toHaveAttribute('href', '/mi-turno');
  });
});
