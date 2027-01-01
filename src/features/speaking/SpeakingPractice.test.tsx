import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SpeakingPractice from './SpeakingPractice';

type Handler = ((e: unknown) => void) | null;
let recognition: { onstart: Handler; onresult: Handler; onend: Handler; onerror: Handler };

const hear = (transcript: string) => {
  act(() => recognition.onstart?.({}));
  act(() => recognition.onresult?.({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript } }] }));
  act(() => recognition.onend?.({}));
};

describe('<SpeakingPractice />', () => {
  const stopTrack = vi.fn();
  const getUserMedia = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    getUserMedia.mockResolvedValue({ getTracks: () => [{ stop: stopTrack }] });
    vi.stubGlobal('SpeechRecognition', class {
      constructor() {
        recognition = { onstart: null, onresult: null, onend: null, onerror: null };
        return Object.assign(recognition, { start: vi.fn(), stop: vi.fn() });
      }
    });
    vi.stubGlobal('MediaRecorder', class {
      static isTypeSupported = () => true;
      state = 'inactive'; mimeType = 'audio/webm';
      ondataavailable: ((e: { data: Blob }) => void) | null = null;
      onstop: (() => void) | null = null;
      start() { this.state = 'recording'; }
      stop() { this.state = 'inactive'; this.ondataavailable?.({ data: new Blob(['x']) }); this.onstop?.(); }
    });
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true });
    URL.createObjectURL = vi.fn(() => 'blob:voz');
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => vi.unstubAllGlobals());

  const show = (playModel = vi.fn().mockResolvedValue(undefined)) =>
    render(<SpeakingPractice text="Clean the oven." lang="en" playModel={playModel} />);

  it('no usa el micrófono hasta que se pulsa un botón', () => {
    show();
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it('dice qué palabras no ha entendido, sin dar nota', () => {
    const { container } = show();
    fireEvent.click(screen.getByRole('button', { name: 'Decir la frase' }));
    hear('clean the open');
    expect(screen.getByText('No te he entendido: oven')).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/\d+ ?%|puntos|\/ ?100/);
  });

  it('confirma cuando lo ha entendido todo y avisa si no ha oído nada', () => {
    show();
    hear('clean the oven');
    expect(screen.getByText('Te he entendido todo.')).toBeInTheDocument();
    hear('');
    expect(screen.queryByText('Te he entendido todo.')).toBeNull();
  });

  it('graba, suelta el micrófono y reproduce el modelo antes que la grabación', async () => {
    const order: string[] = [];
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(async () => { order.push('yo'); });
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
    const { unmount } = show(vi.fn(async () => { order.push('modelo'); }));
    fireEvent.click(screen.getByRole('button', { name: 'Grabarme' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Parar' }));
    expect(stopTrack).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Modelo y luego yo' }));
    await waitFor(() => expect(order).toEqual(['modelo', 'yo']));
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:voz');
  });

  it('explica el fallo si se deniega el micrófono', async () => {
    getUserMedia.mockRejectedValue(new Error('denied'));
    show();
    fireEvent.click(screen.getByRole('button', { name: 'Grabarme' }));
    expect(await screen.findByText(/No se pudo usar el micrófono/)).toBeInTheDocument();
  });

  it('suelta el micrófono si se sale antes de conceder el permiso', async () => {
    let grant: (s: unknown) => void = () => undefined;
    getUserMedia.mockReturnValue(new Promise((r) => { grant = r; }));
    const { unmount } = show();
    fireEvent.click(screen.getByRole('button', { name: 'Grabarme' }));
    unmount();
    grant({ getTracks: () => [{ stop: stopTrack }] });
    await waitFor(() => expect(stopTrack).toHaveBeenCalled());
  });
});
