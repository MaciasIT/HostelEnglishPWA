import { useCallback, useEffect, useRef, useState } from 'react';
import { pickRecorderMime } from '@/utils/recorderMime';

export const MAX_RECORDING_SECONDS = 20;

/** Graba la voz en memoria. Nada se guarda: la grabación se pierde al salir. */
export function useVoiceRecorder() {
  const [recording, setRecording] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mounted = useRef(true);
  const starting = useRef(false);

  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  const stop = useCallback(() => {
    clearTimeout(timer.current);
    if (recorder.current && recorder.current.state !== 'inactive') recorder.current.stop();
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      stop();
    };
  }, [stop]);

  const start = useCallback(async () => {
    if (starting.current || recorder.current?.state === 'recording') return;
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Tu navegador no permite grabar audio.');
      return;
    }
    starting.current = true;
    let stream: MediaStream | null = null;
    const release = () => stream?.getTracks().forEach((t) => t.stop());
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) return release();
      const mimeType = pickRecorderMime();
      const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      rec.onstop = () => {
        release();
        if (!mounted.current) return;
        setRecording(false);
        if (chunks.length) setUrl(URL.createObjectURL(new Blob(chunks, { type: rec.mimeType })));
        else setError('No se ha grabado nada. Inténtalo otra vez.');
      };
      recorder.current = rec;
      rec.start();
      setRecording(true);
      timer.current = setTimeout(stop, MAX_RECORDING_SECONDS * 1000);
    } catch {
      release();
      setError('No se pudo usar el micrófono. Revisa el permiso en tu navegador.');
    } finally {
      starting.current = false;
    }
  }, [stop]);

  return { recording, url, error, start, stop };
}
