import { Link } from 'react-router';
import type { RoleplayMode } from '../roleplayMode';

interface RoleplayModeSelectorProps {
  value: RoleplayMode;
  onChange: (mode: RoleplayMode) => void;
  /** Motivo por el que no se puede usar la IA aquí; si falta, está disponible. */
  aiBlockedReason?: string;
}

const OPTIONS: readonly { id: RoleplayMode; label: string; detail: string }[] = [
  { id: 'script', label: 'Guion', detail: 'Respuestas preparadas. Funciona sin conexión.' },
  { id: 'ai', label: 'IA', detail: 'Responde a lo que digas. Necesita conexión.' },
];

/** Elige quién hace de cliente y avisa de qué se envía antes de empezar con IA. */
export default function RoleplayModeSelector({
  value,
  onChange,
  aiBlockedReason,
}: RoleplayModeSelectorProps) {
  return (
    <fieldset className="text-left">
      <legend className="w-full text-center text-xs font-bold text-secondary mb-2">
        ¿Quién hace de cliente?
      </legend>
      <div className="grid grid-cols-2 gap-2">
        {OPTIONS.map((option) => {
          const disabled = option.id === 'ai' && Boolean(aiBlockedReason);
          return (
            <label
              key={option.id}
              className={`flex flex-col p-3 rounded-2xl border transition-colors focus-within:ring-2 focus-within:ring-accent ${
                value === option.id ? 'border-accent bg-accent/10' : 'border-border/15 bg-surface/5'
              } ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <span className="flex items-center gap-2 font-black text-primary">
                <input
                  type="radio"
                  name="roleplay-mode"
                  aria-label={option.label}
                  aria-describedby={`roleplay-mode-${option.id}`}
                  checked={value === option.id}
                  disabled={disabled}
                  onChange={() => onChange(option.id)}
                  className="accent-accent"
                />
                {option.label}
              </span>
              <span id={`roleplay-mode-${option.id}`} className="text-xs text-tertiary mt-1">
                {option.detail}
              </span>
            </label>
          );
        })}
      </div>

      {aiBlockedReason && <p className="text-xs text-tertiary mt-3">{aiBlockedReason}</p>}

      {value === 'ai' && (
        <div
          role="note"
          aria-label="Aviso sobre la IA"
          className="mt-3 rounded-2xl border border-border/15 bg-surface/5 p-3 text-xs text-secondary space-y-1"
        >
          <p>
            El texto de esta conversación se envía por internet a un servicio de IA externo (Nous
            Research). <strong>No digas ni escribas datos personales</strong>, tuyos o de clientes.
          </p>
          <p>
            La IA puede equivocarse y tiene un límite de uso. Si falla, sigue el guion.{' '}
            <Link to="/privacidad" className="underline text-accent-text">
              Más sobre privacidad
            </Link>
          </p>
        </div>
      )}
    </fieldset>
  );
}
