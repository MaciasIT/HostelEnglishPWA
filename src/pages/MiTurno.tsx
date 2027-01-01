import { useEffect } from 'react';
import PageContainer from '@/components/layout/PageContainer';
import { PageSkeleton } from '@/components/Skeleton';
import ListeningStep from '@/features/shift/components/ListeningStep';
import PhraseStep from '@/features/shift/components/PhraseStep';
import ShiftHeader from '@/features/shift/components/ShiftHeader';
import ShiftSummary from '@/features/shift/components/ShiftSummary';
import SituationDialogue from '@/features/shift/components/SituationDialogue';
import SituationScript from '@/features/shift/components/SituationScript';
import { useShift } from '@/features/shift/hooks/useShift';
import type { ShiftSession } from '@/features/shift/lib/session';

function phrasePosition({ phraseIds, queue, repeated }: ShiftSession): string {
  const id = queue[0];
  return repeated.includes(id) ? 'Otra vez' : `Frase ${phraseIds.indexOf(id) + 1} de ${phraseIds.length}`;
}

export default function MiTurno() {
  const { session, byId, scenarios, conversations, language, rate, rateListening, next, startAnother, ready } = useShift();
  // Cada paso se ve desde arriba, sin quedarse a la altura del anterior.
  const position = `${session?.step}-${session?.queue.length}`;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [position]);

  if (!session) return <PageSkeleton />;

  const phrase = byId.get(session.queue[0]);
  const heard = byId.get(session.listeningId);
  const scenario = scenarios.find((s) => s.key === session.situationId);
  const conversation = conversations.find((c) => String(c.id) === session.situationId);
  return (
    <PageContainer>
      <div className="w-full max-w-xl mx-auto">
        <ShiftHeader step={session.step} />
        {session.step === 'phrases' && phrase ? (
          <PhraseStep
            key={`${phrase.id}-${session.repeated.includes(String(phrase.id))}`}
            phrase={phrase}
            language={language}
            position={phrasePosition(session)}
            onRate={rate}
          />
        ) : session.step === 'listening' && heard ? (
          <ListeningStep phrase={heard} language={language} onFirstAnswer={rateListening} onDone={next} />
        ) : session.step === 'situation' && scenario ? (
          <SituationScript scenario={scenario} onDone={next} />
        ) : session.step === 'situation' && conversation ? (
          <SituationDialogue conversation={conversation} onDone={next} />
        ) : (
          <ShiftSummary
            phrases={session.phraseIds.flatMap((id) => byId.get(id) ?? [])}
            language={language}
            onAnother={startAnother}
            canRepeat={ready}
          />
        )}
      </div>
    </PageContainer>
  );
}
