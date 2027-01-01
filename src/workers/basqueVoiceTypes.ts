export interface VoiceParams {
  noiseScale: number;
  lengthScale: number;
  noiseW: number;
}

export type BasqueVoiceRequest =
  | { id: number; type: 'load'; model: ArrayBuffer; runtime: ArrayBuffer }
  | { id: number; type: 'synthesize'; phonemeIds: number[]; params: VoiceParams };

export type BasqueVoiceResponse =
  | { id: number; ok: true; samples?: Float32Array }
  | { id: number; ok: false; error: string };
