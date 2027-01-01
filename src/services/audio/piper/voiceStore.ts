/**
 * Descarga y almacén de la voz vasca del dispositivo.
 *
 * Nada se descarga sin que la persona lo pida (`installBasqueVoice`). El modelo
 * llega de Hugging Face fijado a una revisión y se comprueba su SHA-256; el
 * resto de ficheros se sirve desde la propia web.
 */
import phonemizerDataUrl from '@diffusionstudio/piper-wasm/build/piper_phonemize.data?url';
import phonemizerWasmUrl from '@diffusionstudio/piper-wasm/build/piper_phonemize.wasm?url';
import ortWasmUrl from '../../../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url';

import { PIPER_VOICES, piperModelUrl } from './piperVoices';

export const BASQUE_VOICE_CACHE = 'hostel-basque-voice';

const voice = PIPER_VOICES['eu_ES-antton-medium'];

interface VoiceFile {
  url: string;
  bytes: number;
  sha256?: string;
}

const files = {
  model: { url: piperModelUrl(voice), bytes: voice.modelBytes, sha256: voice.modelSha256 },
  phonemizerData: { url: phonemizerDataUrl, bytes: 18_077_249 },
  phonemizerWasm: { url: phonemizerWasmUrl, bytes: 635_212 },
  ortWasm: { url: ortWasmUrl, bytes: 11_133_407 },
} satisfies Record<string, VoiceFile>;

export type VoiceFileId = keyof typeof files;

const FILES: VoiceFile[] = Object.values(files);
const TOTAL_BYTES = FILES.reduce((sum, f) => sum + f.bytes, 0);

/** Tamaño de la descarga en MB, para avisar antes de empezar. */
export const BASQUE_VOICE_MB = Math.round(TOTAL_BYTES / 1e6);

let installed: boolean | null = null;

export function isBasqueVoiceSupported(): boolean {
  return typeof caches !== 'undefined' && typeof WebAssembly !== 'undefined' && typeof Worker !== 'undefined';
}

/** El modelo es lo último que se guarda: si está, la descarga terminó. */
export async function isBasqueVoiceInstalled(): Promise<boolean> {
  if (installed !== null) return installed;
  if (!isBasqueVoiceSupported()) return false;
  try {
    const cache = await caches.open(BASQUE_VOICE_CACHE);
    installed = (await cache.match(files.model.url)) !== undefined;
  } catch {
    return false;
  }
  return installed;
}

async function download(file: VoiceFile, onBytes: (n: number) => void, signal?: AbortSignal): Promise<Uint8Array<ArrayBuffer>> {
  const res = await fetch(file.url, { signal });
  if (!res.ok || !res.body) throw new Error(`Descarga fallida (${res.status})`);
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  const reader = res.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    onBytes(value.length);
  }
  const bytes = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  if (file.sha256) {
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    const hex = Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('');
    if (hex !== file.sha256) throw new Error('El fichero descargado no es el esperado');
  }
  return bytes;
}

/** Descarga la voz e informa del avance (0-100). */
export async function installBasqueVoice(onProgress: (percent: number) => void, signal?: AbortSignal): Promise<void> {
  let received = 0;
  const onBytes = (n: number) => {
    received += n;
    onProgress(Math.min(99, Math.floor((received / TOTAL_BYTES) * 100)));
  };
  const cache = await caches.open(BASQUE_VOICE_CACHE);
  const { model, ...rest } = files;
  for (const file of [...Object.values(rest), model]) {
    await cache.put(file.url, new Response(await download(file, onBytes, signal)));
  }
  installed = true;
  onProgress(100);
}

export async function removeBasqueVoice(): Promise<void> {
  await caches.delete(BASQUE_VOICE_CACHE);
  installed = false;
}

/** Lee un fichero ya descargado; si una versión nueva de la app lo cambió, lo repone. */
export async function readVoiceFile(id: VoiceFileId): Promise<ArrayBuffer> {
  if (!(await isBasqueVoiceInstalled())) throw new Error('La voz vasca no está descargada');
  const file: VoiceFile = files[id];
  const cache = await caches.open(BASQUE_VOICE_CACHE);
  const hit = await cache.match(file.url);
  if (hit) return hit.arrayBuffer();
  const bytes = await download(file, () => undefined);
  await cache.put(file.url, new Response(bytes));
  return bytes.buffer;
}
