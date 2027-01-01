const CANDIDATES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];

/** Primer formato que el navegador sabe grabar (Safari solo admite mp4). */
export function pickRecorderMime(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) return undefined;
  return CANDIDATES.find((m) => MediaRecorder.isTypeSupported(m));
}
