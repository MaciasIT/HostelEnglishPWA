/**
 * Ejecución de Piper en el dispositivo: texto → fonemas (espeak-ng en WASM) →
 * audio (ONNX en un worker). Solo funciona si la persona ha descargado la voz
 * (ver `voiceStore.ts`); si no, lanza y quien llama usa otra voz.
 */
import phonemizerScriptUrl from '@diffusionstudio/piper-wasm/build/piper_phonemize.js?url';

import type { BasqueVoiceRequest, BasqueVoiceResponse, VoiceParams } from '@/workers/basqueVoiceTypes';
import type { PiperVoiceDescriptor } from './piperVoices';
import { readVoiceFile } from './voiceStore';

export type PiperInferenceParams = VoiceParams;

type WithoutId<T> = T extends unknown ? Omit<T, 'id'> : never;

/** Sesión cargada en el worker. */
export interface PiperSession {
  request(message: WithoutId<BasqueVoiceRequest>, transfer?: Transferable[]): Promise<Float32Array | undefined>;
}

function startWorker(): PiperSession {
  const worker = new Worker(new URL('@/workers/basqueVoice.worker.ts', import.meta.url), { type: 'module' });
  const pending = new Map<number, { resolve: (s?: Float32Array) => void; reject: (e: Error) => void }>();
  let nextId = 0;
  worker.onmessage = ({ data }: MessageEvent<BasqueVoiceResponse>) => {
    const call = pending.get(data.id);
    pending.delete(data.id);
    if (data.ok) call?.resolve(data.samples);
    else call?.reject(new Error(data.error));
  };
  worker.onerror = () => {
    pending.forEach((call) => call.reject(new Error('Falló el proceso de la voz vasca')));
    pending.clear();
    sessionPromise = null;
    worker.terminate();
  };
  return {
    request: (message, transfer = []) =>
      new Promise((resolve, reject) => {
        const id = nextId++;
        pending.set(id, { resolve, reject });
        worker.postMessage({ ...message, id }, transfer);
      }),
  };
}

let sessionPromise: Promise<PiperSession> | null = null;

export function ensureSession(voice: PiperVoiceDescriptor): Promise<PiperSession> {
  if (voice.id !== 'eu_ES-antton-medium') return Promise.reject(new Error(`Voz no disponible: ${voice.id}`));
  sessionPromise ??= (async () => {
    const [model, runtime] = await Promise.all([readVoiceFile('model'), readVoiceFile('ortWasm')]);
    const session = startWorker();
    await session.request({ type: 'load', model, runtime }, [model, runtime]);
    return session;
  })().catch((e: unknown) => {
    sessionPromise = null;
    throw e;
  });
  return sessionPromise;
}

/* ---------------------------- Fonemizador --------------------------------- */

type PhonemizerFactory = (options: {
  print: (line: string) => void;
  printErr: (line: string) => void;
  locateFile: (file: string) => string;
  wasmBinary: ArrayBuffer;
  getPreloadedPackage: () => ArrayBuffer;
}) => Promise<{ callMain: (args: string[]) => void }>;

interface Phonemizer {
  factory: PhonemizerFactory;
  wasm: ArrayBuffer;
  data: ArrayBuffer;
}

const globals = globalThis as unknown as { createPiperPhonemize?: PhonemizerFactory };

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error('No se pudo cargar el fonemizador'));
    };
    document.head.appendChild(script);
  });
}

let phonemizerPromise: Promise<Phonemizer> | null = null;

function loadPhonemizer(): Promise<Phonemizer> {
  phonemizerPromise ??= (async () => {
    const [wasm, data] = await Promise.all([readVoiceFile('phonemizerWasm'), readVoiceFile('phonemizerData')]);
    if (!globals.createPiperPhonemize) await loadScript(phonemizerScriptUrl);
    if (!globals.createPiperPhonemize) throw new Error('El fonemizador no está disponible');
    return { factory: globals.createPiperPhonemize, wasm, data };
  })().catch((e: unknown) => {
    phonemizerPromise = null;
    throw e;
  });
  return phonemizerPromise;
}

/** Convierte texto en ids de fonemas de espeak-ng. */
export async function phonemize(text: string, espeakVoice: string): Promise<number[]> {
  const { factory, wasm, data } = await loadPhonemizer();
  const ids: number[] = [];
  let problem = '';
  const mod = await factory({
    print: (line) => {
      try {
        const parsed = JSON.parse(line) as { phoneme_ids?: number[] };
        if (Array.isArray(parsed.phoneme_ids)) ids.push(...parsed.phoneme_ids);
      } catch {
        // Línea informativa, no es un resultado.
      }
    },
    printErr: (line) => {
      problem ||= line;
    },
    locateFile: (file) => file,
    wasmBinary: wasm,
    getPreloadedPackage: () => data,
  });
  mod.callMain(['-l', espeakVoice, '--input', JSON.stringify([{ text: text.trim() }]), '--espeak_data', '/espeak-ng-data']);
  if (ids.length === 0) throw new Error(`Fonemización vacía. ${problem}`.trim());
  return ids;
}

/* ------------------------------ Inferencia -------------------------------- */

export async function synthesize(
  session: PiperSession,
  phonemeIds: number[],
  params: PiperInferenceParams,
): Promise<Float32Array> {
  const samples = await session.request({ type: 'synthesize', phonemeIds, params });
  if (!samples?.length) throw new Error('La voz vasca no produjo audio');
  return samples;
}
