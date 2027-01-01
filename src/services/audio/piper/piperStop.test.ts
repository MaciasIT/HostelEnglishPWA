import { describe, expect, it, vi } from 'vitest';
import { createPiperSynth, stopPcmAudio, type PiperRuntimeLike } from './piperSynth';

describe('callar una voz a medio generar', () => {
  it('si se pide otra frase mientras se genera, la primera no suena después', async () => {
    const finish: Array<() => void> = [];
    const runtime: PiperRuntimeLike = {
      ensureSession: async () => ({}),
      phonemize: async () => [1],
      synthesize: () => new Promise((done) => finish.push(() => done(new Float32Array(finish.length)))),
    };
    const play = vi.fn(async () => {});
    const speak = createPiperSynth(runtime, play);

    const first = speak('kaixo', { language: 'eu' });
    await vi.waitFor(() => expect(finish).toHaveLength(1));
    stopPcmAudio();
    const second = speak('agur', { language: 'eu' });
    await vi.waitFor(() => expect(finish).toHaveLength(2));
    finish.forEach((done) => done());
    await Promise.all([first, second]);
    expect(play).toHaveBeenCalledTimes(1);
  });
});
