import { useEffect, useRef, useState, type FormEvent } from 'react';
import { MicrophoneIcon, SpeakerWaveIcon } from '@heroicons/react/24/outline';
import { matchesDictation } from '@/features/dictation/lib/matchesDictation';
import useSpeechRecognition from '@/hooks/useSpeechRecognition';
import type { Phrase } from '@/store/types';
import { canSpeak } from '@/utils/audio';
import { getTargetText } from '@/utils/language';
import { useSpeakPhrase } from '../hooks/useSpeakPhrase';
import type { ShiftLanguage } from '../lib/buildShift';
import { card, primaryButton, quietButton, secondaryButton } from './styles';

interface ListeningStepProps {
  phrase: Phrase;
  language: ShiftLanguage;
  onFirstAnswer: (correct: boolean) => void;
  onDone: () => void;
}

type Result = 'pending' | 'correct' | 'retry' | 'shown';

const MESSAGES: Record<Exclude<Result, 'pending'>, string> = {
  correct: '¡Bien! La has entendido.',
  retry: 'Casi. Era esta. Vuelve a escribirla:',
  shown: 'La verás otro día para que se te quede.',
};

const SLOW = 0.7;

export default function ListeningStep({ phrase, language, onFirstAnswer, onDone }: ListeningStepProps) {
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState<Result>('pending');
  const [silent, setSilent] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const speak = useSpeakPhrase();
  const mic = useSpeechRecognition();
  const text = getTargetText(phrase, language);
  const finished = result === 'correct' || result === 'shown';

  useEffect(() => title.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    let alive = true;
    void canSpeak(language).then((ok) => {
      if (alive) setSilent(!ok);
    });
    return () => {
      alive = false;
    };
  }, [language]);

  // Lo dictado se escribe en la caja para poder corregirlo antes de comprobar.
  const [heard, setHeard] = useState('');
  if (!mic.isListening && mic.transcript !== heard) {
    setHeard(mic.transcript);
    if (mic.transcript) setAnswer(mic.transcript);
  }

  const check = (event: FormEvent) => {
    event.preventDefault();
    if (!answer.trim()) return;
    const correct = matchesDictation(answer, text);
    if (result === 'pending') onFirstAnswer(correct);
    if (correct) setResult('correct');
    else if (result === 'pending') {
      setResult('retry');
      setAnswer('');
    } else setResult('shown');
  };

  return (
    <section className={card} aria-label="Escucha">
      <h2 ref={title} tabIndex={-1} className="text-xl font-black text-primary outline-none">
        ¿Qué te han dicho?
      </h2>
      {result === 'pending' && (
        <p className="mt-1 text-sm text-secondary">Es una de las frases que acabas de ver.</p>
      )}

      <div className="grid grid-cols-2 gap-2 my-3">
        <button type="button" onClick={() => void speak(text)} className={`${primaryButton} px-2`}>
          <SpeakerWaveIcon className="w-5 h-5" aria-hidden="true" />
          Escuchar
        </button>
        <button type="button" onClick={() => void speak(text, SLOW)} className={`${secondaryButton} px-2 text-sm`}>
          Más despacio
        </button>
      </div>
      {silent && result === 'pending' && (
        <p role="status" className="mb-4 text-sm text-secondary">
          Este dispositivo no tiene voz para leerla. Puedes saltar este paso.
        </p>
      )}

      <div role="status" aria-live="polite">
        {result !== 'pending' && (
          <div className="mb-3">
            <p className="text-sm font-bold text-primary">{MESSAGES[result]}</p>
            <p lang={language} className="mt-1 text-lg font-black text-accent-text">{text}</p>
            <p className="text-sm text-secondary">{phrase.es}</p>
          </div>
        )}
      </div>

      {finished ? (
        <button type="button" onClick={onDone} className={primaryButton}>Seguir</button>
      ) : (
        <form onSubmit={check} className="space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              aria-label="Escribe lo que has oído"
              placeholder="Escribe lo que has oído"
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className="min-h-12 min-w-0 flex-1 rounded-2xl border border-border/30 bg-surface px-4 text-primary"
            />
            {mic.browserSupportsSpeechRecognition && (
              <button
                type="button"
                onClick={mic.isListening ? mic.stopListening : mic.startListening}
                aria-label={mic.isListening ? 'Parar el dictado' : 'Dictar'}
                aria-pressed={mic.isListening}
                className="min-w-12 min-h-12 inline-flex items-center justify-center rounded-2xl border-2 border-accent text-primary"
              >
                <MicrophoneIcon className={`w-6 h-6 ${mic.isListening ? 'animate-pulse' : ''}`} aria-hidden="true" />
              </button>
            )}
          </div>
          {mic.browserSupportsSpeechRecognition && mic.error && (
            <p role="alert" className="text-sm text-error-text">{mic.error}</p>
          )}
          <button type="submit" disabled={!answer.trim()} className={primaryButton}>Comprobar</button>
          <button type="button" onClick={onDone} className={quietButton}>Saltar este paso</button>
        </form>
      )}
    </section>
  );
}
