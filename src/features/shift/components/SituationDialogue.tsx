import { useEffect, useMemo, useRef, useState } from 'react';
import { SpeakerWaveIcon } from '@heroicons/react/24/outline';
import type { Conversation } from '@/store/types';
import { useSpeakPhrase } from '../hooks/useSpeakPhrase';
import { dialogueLines } from '../lib/dialogue';
import { card, primaryButton, quietButton } from './styles';

interface SituationDialogueProps {
  conversation: Conversation;
  onDone: () => void;
}

/** En euskera no hay guion: el cliente habla y la respuesta se piensa y se destapa. */
export default function SituationDialogue({ conversation, onDone }: SituationDialogueProps) {
  const lines = useMemo(() => dialogueLines(conversation), [conversation]);
  const [index, setIndex] = useState(-1);
  const [shown, setShown] = useState(false);
  const focus = useRef<HTMLParagraphElement>(null);
  const speak = useSpeakPhrase();

  useEffect(() => focus.current?.focus({ preventScroll: true }), [index, shown]);

  const goTo = (next: number) => {
    const line = lines[next];
    if (!line) {
      onDone();
      return;
    }
    setIndex(next);
    setShown(!line.mine);
    if (!line.mine) void speak(line.turn.eu ?? '');
  };

  if (index < 0) {
    return (
      <section className={card} aria-label="Situación">
        <h2 className="text-xl font-black text-primary">{conversation.title}</h2>
        {conversation.scenario && <p className="mt-1 text-sm text-secondary">{conversation.scenario}</p>}
        <p className="my-5 text-secondary">
          Te hablan en euskera. Cuando te toque, di tu respuesta y luego compruébala.
        </p>
        <button type="button" onClick={() => goTo(0)} className={primaryButton}>Empezar</button>
        <button type="button" onClick={onDone} className={`${quietButton} mt-3`}>Saltar este paso</button>
      </section>
    );
  }

  const { turn, mine } = lines[index];
  const reveal = () => {
    setShown(true);
    void speak(turn.eu ?? '');
  };

  return (
    <section className={card} aria-label="Situación">
      <p className="text-sm font-bold text-secondary">
        {mine ? 'Te toca' : turn.speaker} · {index + 1} de {lines.length}
      </p>
      <p
        ref={focus}
        tabIndex={-1}
        lang={shown ? 'eu' : 'es'}
        className={`my-3 text-xl sm:text-2xl font-black outline-none ${shown ? 'text-accent-text' : 'text-primary'}`}
      >
        {shown ? turn.eu : turn.es}
      </p>
      {shown ? (
        <>
          <p className="mb-4 text-sm text-secondary">{turn.es}</p>
          <button
            type="button"
            onClick={() => void speak(turn.eu ?? '')}
            className="mb-4 min-h-11 px-4 inline-flex items-center gap-2 rounded-xl border border-border/20 text-primary font-bold"
          >
            <SpeakerWaveIcon className="w-5 h-5" aria-hidden="true" />
            Escuchar
          </button>
          <button type="button" onClick={() => goTo(index + 1)} className={primaryButton}>
            {index + 1 === lines.length ? 'Terminar' : 'Seguir'}
          </button>
        </>
      ) : (
        <button type="button" onClick={reveal} className={primaryButton}>Ver cómo se dice</button>
      )}
      <button type="button" onClick={onDone} className={`${quietButton} mt-2`}>Saltar este paso</button>
    </section>
  );
}
