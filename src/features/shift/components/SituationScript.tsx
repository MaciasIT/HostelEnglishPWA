import { useEffect } from 'react';
import RoleplayChat from '@/features/roleplay/components/RoleplayChat';
import RoleplayControls from '@/features/roleplay/components/RoleplayControls';
import RoleplayHint from '@/features/roleplay/components/RoleplayHint';
import { resolveScenarioMeta } from '@/features/roleplay/scenarios';
import type { RoleplayScenario } from '@/features/roleplay/schema';
import { useRoleplayController, type RoleplayControllerOptions } from '@/features/roleplay/useRoleplayController';
import { stopAudio } from '@/utils/audio';
import { card, primaryButton, quietButton } from './styles';

// Siempre el guion: la ronda funciona sin conexión y no envía nada.
const SCRIPT_ONLY: RoleplayControllerOptions = { mode: 'script' };

interface SituationScriptProps {
  scenario: RoleplayScenario;
  onDone: () => void;
}

export default function SituationScript({ scenario, onDone }: SituationScriptProps) {
  const ctrl = useRoleplayController(scenario, SCRIPT_ONLY);
  useEffect(() => stopAudio, []);

  const intro = (
    <>
      <h2 className="text-xl font-black text-primary">{resolveScenarioMeta(scenario.key).title}</h2>
      <p className="mt-1 text-sm text-secondary">{scenario.objective}</p>
    </>
  );

  if (ctrl.phase === 'idle') {
    return (
      <section className={card} aria-label="Situación">
        {intro}
        <p className="my-5 text-secondary">Un cliente te habla en inglés. Responde hablando o escribiendo.</p>
        <button type="button" onClick={() => void ctrl.actions.start()} className={primaryButton}>Empezar</button>
        <button type="button" onClick={onDone} className={`${quietButton} mt-3`}>Saltar este paso</button>
      </section>
    );
  }

  if (ctrl.phase === 'completed') {
    const advice = ctrl.feedbackSummary?.areasToImprove[0];
    return (
      <section className={card} aria-label="Situación" role="status">
        <h2 className="text-xl font-black text-primary">Situación terminada</h2>
        <p className="mt-2 mb-5 text-secondary">
          {advice ? `Para la próxima: ${advice}` : 'Has atendido al cliente con las expresiones clave.'}
        </p>
        <button type="button" onClick={onDone} className={primaryButton}>Terminar</button>
      </section>
    );
  }

  return (
    <section className={card} aria-label="Situación">
      <p className="text-sm text-secondary">{scenario.objective}</p>
      <div className="text-left">
        <RoleplayChat
          turns={ctrl.turns}
          clientLabel="Cliente"
          userLabel="Tú"
          typing={ctrl.phase === 'thinking'}
          compact
        />
        {ctrl.hintVisible && ctrl.hint && (
          <div className="mb-3">
            <RoleplayHint hint={ctrl.hint} onDismiss={ctrl.actions.dismissHint} />
          </div>
        )}
        <RoleplayControls
          isListening={ctrl.isListening}
          asrSupported={ctrl.asrSupported}
          micPermissionError={ctrl.micPermissionError}
          disabled={ctrl.phase === 'thinking'}
          onToggleListening={ctrl.actions.toggleListening}
          onSubmitText={ctrl.actions.submitText}
        />
      </div>
      <button type="button" onClick={onDone} className={`${quietButton} mt-2`}>Saltar este paso</button>
    </section>
  );
}
