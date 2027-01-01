/** Inferencia de la voz vasca fuera del hilo principal. */
import * as ort from 'onnxruntime-web/wasm';
import ortLoaderUrl from '../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url';
import type { BasqueVoiceRequest, BasqueVoiceResponse } from './basqueVoiceTypes';

let session: ort.InferenceSession | null = null;

const reply = (message: BasqueVoiceResponse, transfer: Transferable[] = []) =>
  (self as unknown as Worker).postMessage(message, transfer);

async function handle(msg: BasqueVoiceRequest): Promise<void> {
  if (msg.type === 'load') {
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.wasmPaths = { mjs: new URL(ortLoaderUrl, self.location.href).href };
    ort.env.wasm.wasmBinary = msg.runtime;
    session = await ort.InferenceSession.create(new Uint8Array(msg.model), { executionProviders: ['wasm'] });
    reply({ id: msg.id, ok: true });
    return;
  }
  if (!session) throw new Error('La voz no está cargada');
  const { phonemeIds, params } = msg;
  const out = await session.run({
    input: new ort.Tensor('int64', BigInt64Array.from(phonemeIds, BigInt), [1, phonemeIds.length]),
    input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(phonemeIds.length)]), [1]),
    scales: new ort.Tensor('float32', Float32Array.from([params.noiseScale, params.lengthScale, params.noiseW]), [3]),
  });
  const samples = new Float32Array(out.output.data as Float32Array);
  reply({ id: msg.id, ok: true, samples }, [samples.buffer]);
}

self.onmessage = (event: MessageEvent<BasqueVoiceRequest>) => {
  handle(event.data).catch((e: unknown) =>
    reply({ id: event.data.id, ok: false, error: e instanceof Error ? e.message : String(e) }),
  );
};
