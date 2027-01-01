import { useEffect, useRef, useState } from 'react';
import {
  BASQUE_VOICE_MB,
  installBasqueVoice,
  isBasqueVoiceInstalled,
  isBasqueVoiceSupported,
  removeBasqueVoice,
} from '@/services/audio/piper/voiceStore';

type Status = 'checking' | 'absent' | 'downloading' | 'ready' | 'error';

const button =
  'min-h-11 px-4 rounded-xl text-sm font-bold border border-border/20 bg-surface/5 text-primary hover:bg-surface/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent';

/** Voz vasca en el dispositivo: se descarga solo si la persona lo pide. */
export default function BasqueVoiceDownload() {
  const supported = isBasqueVoiceSupported();
  const [status, setStatus] = useState<Status>('checking');
  const [percent, setPercent] = useState(0);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    let alive = true;
    void isBasqueVoiceInstalled().then((yes) => alive && setStatus(yes ? 'ready' : 'absent'));
    return () => {
      alive = false;
      abort.current?.abort();
    };
  }, []);

  const download = async () => {
    const controller = new AbortController();
    abort.current = controller;
    setPercent(0);
    setStatus('downloading');
    try {
      await installBasqueVoice(setPercent, controller.signal);
      setStatus('ready');
    } catch {
      setStatus(controller.signal.aborted ? 'absent' : 'error');
    }
  };

  const remove = async () => {
    await removeBasqueVoice();
    setStatus('absent');
  };

  if (status === 'ready') {
    return (
      <div className="space-y-3">
        <p role="status" className="text-sm text-secondary">
          El euskera suena con la voz descargada en tu dispositivo, también sin conexión. Las frases no se envían a nadie.
        </p>
        <button type="button" onClick={() => void remove()} className={button}>
          Borrar la voz ({BASQUE_VOICE_MB} MB)
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-secondary">
        Con conexión, el euskera suena con la voz de Google Translate: la frase se envía a Google. Sin conexión se usa la
        voz de tu dispositivo.
      </p>
      {supported && status === 'downloading' && (
        <div className="space-y-2">
          <progress value={percent} max={100} aria-label="Descarga de la voz vasca" className="w-full" />
          <p className="text-sm text-secondary">Descargando: {percent} %. No cierres estos ajustes.</p>
          <button type="button" onClick={() => abort.current?.abort()} className={button}>Cancelar</button>
        </div>
      )}
      {supported && (status === 'absent' || status === 'error') && (
        <>
          <p className="text-sm text-secondary">
            También puedes descargar una voz vasca que funciona en tu dispositivo, sin enviar nada. Mejor con wifi.
          </p>
          <button type="button" onClick={() => void download()} className={button}>
            Descargar voz vasca ({BASQUE_VOICE_MB} MB)
          </button>
        </>
      )}
      <p role="alert" className="text-sm text-error-text">
        {status === 'error' ? 'No se pudo descargar. Comprueba la conexión y el espacio libre, y prueba otra vez.' : ''}
      </p>
    </div>
  );
}
