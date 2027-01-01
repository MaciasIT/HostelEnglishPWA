import { useEffect, useRef, useState } from 'react';
import { SpeakerWaveIcon } from '@heroicons/react/24/outline';
import RatingButtons from '@/features/flashcards/components/RatingButtons';
import type { Rating } from '@/services/fsrsScheduler';
import type { Phrase } from '@/store/types';
import { getTargetText } from '@/utils/language';
import { useSpeakPhrase } from '../hooks/useSpeakPhrase';
import type { ShiftLanguage } from '../lib/buildShift';
import { card, primaryButton } from './styles';

interface PhraseStepProps {
  phrase: Phrase;
  language: ShiftLanguage;
  /** «Frase 2 de 5» o «Otra vez». */
  position: string;
  onRate: (rating: Rating) => void;
}

/** De español al idioma que se estudia: primero se intenta decir y luego se destapa. */
export default function PhraseStep({ phrase, language, position, onRate }: PhraseStepProps) {
  const [shown, setShown] = useState(false);
  const question = useRef<HTMLHeadingElement>(null);
  const answer = useRef<HTMLParagraphElement>(null);
  const speak = useSpeakPhrase();
  const text = getTargetText(phrase, language);

  useEffect(() => question.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    if (shown) answer.current?.focus({ preventScroll: true });
  }, [shown]);

  const reveal = () => {
    setShown(true);
    void speak(text);
  };

  return (
    <section className={card} aria-label="Frase">
      <p className="text-sm font-bold text-secondary mb-2">{position}</p>
      <h2 ref={question} tabIndex={-1} className="text-xl sm:text-3xl font-black text-primary outline-none">
        {phrase.es}
      </h2>

      {shown ? (
        <>
          <p
            ref={answer}
            tabIndex={-1}
            lang={language}
            className="my-4 text-xl sm:text-3xl font-black text-accent-text outline-none"
          >
            {text}
          </p>
          <button
            type="button"
            onClick={() => void speak(text)}
            className="mb-4 min-h-11 px-4 inline-flex items-center gap-2 rounded-xl border border-border/20 text-primary font-bold"
          >
            <SpeakerWaveIcon className="w-5 h-5" aria-hidden="true" />
            Escuchar
          </button>
          <p className="mb-2 text-sm text-secondary">¿Te la sabías?</p>
          <RatingButtons onRate={onRate} />
        </>
      ) : (
        <>
          <p className="my-5 text-secondary">
            Dila en voz alta en {language === 'eu' ? 'euskera' : 'inglés'} y luego compruébala.
          </p>
          <button type="button" onClick={reveal} className={primaryButton}>
            Ver cómo se dice
          </button>
        </>
      )}
    </section>
  );
}
