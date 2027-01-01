/**
 * Orquestación de la síntesis Piper (FC-09).
 *
 * Convierte texto en euskera en audio nativo:
 *     resolver voz (idioma) → fonemizar (espeak-ng) → inferir (ONNX) → reproducir.
 *
 * El runtime real (onnxruntime-web + fonemizador WASM) está en `piperRuntime.ts`
 * y se inyecta por defecto, pero `createPiperSynth` acepta un runtime alternativo
 * para poder testear la orquestación sin ejecutar WASM en JSDOM.
 */

import type { SpeakOptions } from '../types';
import { resolvePiperVoice } from './piperVoices';
import type { PiperVoiceDescriptor } from './piperVoices';
import {
  ensureSession,
  phonemize,
  synthesize,
  type PiperSession,
  type PiperInferenceParams,
} from './piperRuntime';
import { float32ToWav } from './wav';

/** Firma de la síntesis Piper (compatible con `PiperSynth` de `engines.ts`). */
export type PiperSynth = (text: string, options: SpeakOptions) => Promise<void>;

/** Runtime de Piper inyectable (seam para tests y futuras variantes de ejecución). */
export interface PiperRuntimeLike {
  ensureSession(voice: PiperVoiceDescriptor): Promise<unknown>;
  phonemize(text: string, espeakVoice: string): Promise<number[]>;
  synthesize(
    session: unknown,
    phonemeIds: number[],
    params: PiperInferenceParams,
  ): Promise<Float32Array>;
}

/** Runtime real (`piperRuntime.ts`) adaptado a la interfaz inyectable. */
export const defaultPiperRuntime: PiperRuntimeLike = {
  ensureSession,
  phonemize,
  synthesize: (session, ids, params) => synthesize(session as PiperSession, ids, params),
};

/**
 * Crea la síntesis Piper con un runtime concreto. Devuelve la función que usa el
 * `PiperEngine`. Si Piper no atiende el idioma (p. ej. `en`/`es`), lanza para que
 * el `AudioManager` degrade limpiamente a cloud/web-speech (cero fallos silenciosos).
 *
 * `play` se inyecta para tests (no depende del DOM en JSDOM).
 */
export function createPiperSynth(
  rt: PiperRuntimeLike = defaultPiperRuntime,
  play: (samples: Float32Array, sampleRate: number, rate: number) => Promise<void> = playPcmAudio,
): PiperSynth {
  return async (text: string, options: SpeakOptions): Promise<void> => {
    const language = options.language ?? 'en';
    const voice = resolvePiperVoice(language, options.voice);
    if (!voice) {
      throw new Error(`PiperEngine: sin voz Piper nativa para '${language}'`);
    }

    // Generar la voz tarda: si mientras se ha pedido otra cosa, esta ya no debe sonar.
    const mine = stops;
    const session = await rt.ensureSession(voice);
    const phonemeIds = await rt.phonemize(text, voice.espeakVoice);
    if (mine !== stops) return;
    const audio = await rt.synthesize(session, phonemeIds, voice.inference);
    if (mine !== stops) return;
    await play(audio, voice.sampleRate, options.rate ?? 1);
  };
}

let currentAudio: HTMLAudioElement | null = null;
/** Veces que se ha mandado callar; sirve para descartar voces a medio generar. */
let stops = 0;

/** Detiene el audio que esté sonando y el que aún se esté generando. */
export function stopPcmAudio(): void {
  stops += 1;
  currentAudio?.pause();
  currentAudio = null;
}

/**
 * Reproduce un audio hasta que acaba o lo para `stopPcmAudio`. Solo suena uno a
 * la vez. Con `startTimeoutMs`, falla si en ese tiempo no ha empezado a sonar.
 */
export async function playExclusive(audio: HTMLAudioElement, startTimeoutMs?: number): Promise<void> {
  stopPcmAudio();
  currentAudio = audio;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await new Promise<void>((resolve, reject) => {
      audio.onplaying = () => clearTimeout(timer);
      audio.onended = () => resolve();
      audio.onpause = () => resolve();
      audio.onerror = () => reject(new Error('No se pudo reproducir el audio'));
      if (startTimeoutMs !== undefined) {
        timer = setTimeout(() => {
          reject(new Error('El audio tarda demasiado en empezar'));
          audio.pause();
        }, startTimeoutMs);
      }
      audio.play().catch(reject);
    });
  } finally {
    clearTimeout(timer);
    if (currentAudio === audio) currentAudio = null;
  }
}

/** Reproduce audio PCM mono (Float32) vía un `<audio>` con WAV en memoria. */
export async function playPcmAudio(samples: Float32Array, sampleRate: number, rate: number): Promise<void> {
  const url = URL.createObjectURL(new Blob([float32ToWav(samples, sampleRate)], { type: 'audio/wav' }));
  const audio = new Audio(url);
  audio.playbackRate = rate;
  try {
    await playExclusive(audio);
  } finally {
    URL.revokeObjectURL(url);
  }
}
