import { useEffect, useRef, useState } from 'react';
import { MicrophoneIcon, PlayIcon, StopIcon } from '@heroicons/react/24/outline';
import useSpeechRecognition from '@/hooks/useSpeechRecognition';
import { compareSpoken, type WordResult } from './compareSpoken';
import { MAX_RECORDING_SECONDS, useVoiceRecorder } from './useVoiceRecorder';

interface SpeakingPracticeProps {
  text: string;
  lang: 'en' | 'eu';
  /** Reproduce la frase modelo y termina cuando acaba de sonar. */
  playModel: () => Promise<void>;
}

const button =
  'min-h-12 px-5 rounded-2xl border border-border/20 bg-surface/5 text-primary text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-surface/10 disabled:opacity-50';
const active = 'bg-error/20 border-red-500 text-error-text';

const STYLE: Record<WordResult['status'], string> = {
  understood: 'text-success-text',
  missed: 'text-error-text underline decoration-dashed underline-offset-4',
  free: 'text-tertiary',
};

function summary(words: WordResult[], heard: string): string {
  if (!heard) return 'No te he oído. Acércate al micrófono y prueba otra vez.';
  const missed = words.filter((w) => w.status === 'missed').map((w) => w.text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''));
  if (missed.length === 0) return 'Te he entendido todo.';
  if (!words.some((w) => w.status === 'understood')) return 'No te he entendido. Prueba más despacio.';
  return `No te he entendido: ${missed.join(', ')}`;
}

export default function SpeakingPractice({ text, lang, playModel }: SpeakingPracticeProps) {
  const asr = useSpeechRecognition();
  const voice = useVoiceRecorder();
  const own = useRef<HTMLAudioElement>(null);
  const alive = useRef(true);
  const [tried, setTried] = useState(false);
  const [comparing, setComparing] = useState(false);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const words = compareSpoken(text, asr.transcript, lang);
  const showResult = tried && !asr.isListening && !asr.error;

  const silence = () => {
    window.speechSynthesis?.cancel();
    own.current?.pause();
  };

  const listen = () => {
    if (asr.isListening) return asr.stopListening();
    silence();
    setTried(false);
    asr.startListening();
  };

  const record = () => {
    if (voice.recording) return voice.stop();
    silence();
    void voice.start();
  };

  const compare = async () => {
    silence();
    setComparing(true);
    try {
      await playModel();
      if (alive.current) await own.current?.play();
    } catch {
      // Los controles del reproductor siguen disponibles.
    } finally {
      if (alive.current) setComparing(false);
    }
  };

  // El resultado solo aparece tras un intento completo.
  const wasListening = useRef(false);
  useEffect(() => {
    if (wasListening.current && !asr.isListening) setTried(true);
    wasListening.current = asr.isListening;
  }, [asr.isListening]);

  return (
    <section aria-label="Practicar en voz alta" className="w-full mt-6 pt-6 border-t border-border/10 space-y-6 text-center">
      <div className="space-y-3">
        <h4 className="font-black text-primary">¿Se te entiende?</h4>
        {asr.browserSupportsSpeechRecognition ? (
          <button type="button" onClick={listen} disabled={voice.recording || comparing} className={`${button} ${asr.isListening ? active : ''}`}>
            {asr.isListening ? <StopIcon className="w-5 h-5" aria-hidden="true" /> : <MicrophoneIcon className="w-5 h-5" aria-hidden="true" />}
            {asr.isListening ? 'Terminar' : 'Decir la frase'}
          </button>
        ) : (
          <p className="text-sm text-secondary">Tu navegador no reconoce la voz. Puedes grabarte y compararte.</p>
        )}
        <div role="status" aria-live="polite" className="space-y-2">
          {asr.isListening && <p className="text-sm text-secondary">Te escucho…</p>}
          {asr.browserSupportsSpeechRecognition && asr.error && <p className="text-sm text-error-text">{asr.error}</p>}
          {showResult && (
            <>
              {asr.transcript && (
                <p aria-hidden="true" className="text-lg font-bold flex flex-wrap justify-center gap-x-2">
                  {words.map((w, i) => <span key={i} className={STYLE[w.status]}>{w.text}</span>)}
                </p>
              )}
              <p className="text-sm font-bold text-primary">{summary(words, asr.transcript)}</p>
              {asr.transcript && <p className="text-sm text-secondary">He oído: «{asr.transcript}»</p>}
            </>
          )}
        </div>
        <p className="text-xs text-secondary">
          Es lo que entiende tu navegador, no una nota de pronunciación. El ruido también le confunde.
        </p>
      </div>

      <div className="space-y-3">
        <h4 className="font-black text-primary">Compárate con el modelo</h4>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" onClick={record} disabled={asr.isListening || comparing} className={`${button} ${voice.recording ? active : ''}`}>
            {voice.recording ? <StopIcon className="w-5 h-5" aria-hidden="true" /> : <MicrophoneIcon className="w-5 h-5" aria-hidden="true" />}
            {voice.recording ? 'Parar' : voice.url ? 'Grabar otra vez' : 'Grabarme'}
          </button>
          {voice.url && (
            <button type="button" onClick={() => void compare()} disabled={voice.recording || asr.isListening || comparing} className={button}>
              <PlayIcon className="w-5 h-5" aria-hidden="true" />
              Modelo y luego yo
            </button>
          )}
        </div>
        {voice.url && <audio ref={own} controls src={voice.url} aria-label="Tu grabación" className="w-full max-w-sm mx-auto" />}
        <p role="status" className="text-sm text-secondary">
          {voice.error ?? (voice.recording ? `Grabando (máximo ${MAX_RECORDING_SECONDS} s)…` : '')}
        </p>
        <p className="text-xs text-secondary">La grabación no se guarda ni se envía: se borra al cambiar de frase.</p>
      </div>
    </section>
  );
}
