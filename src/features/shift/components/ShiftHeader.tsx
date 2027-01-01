import { Link } from 'react-router';
import { XMarkIcon } from '@heroicons/react/24/outline';
import type { ShiftStep } from '../lib/session';

const STEPS: { id: ShiftStep; label: string }[] = [
  { id: 'phrases', label: 'Frases' },
  { id: 'listening', label: 'Escucha' },
  { id: 'situation', label: 'Situación' },
];

export default function ShiftHeader({ step }: { step: ShiftStep }) {
  const index = STEPS.findIndex((s) => s.id === step);
  return (
    <header className="mb-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-black text-primary">
          Mi turno
          {index >= 0 && (
            <span className="ml-2 text-sm font-bold text-secondary">
              Paso {index + 1} de {STEPS.length} · {STEPS[index].label}
            </span>
          )}
        </h1>
        <Link
          to="/dashboard"
          aria-label="Salir de Mi turno"
          className="min-w-11 min-h-11 inline-flex items-center justify-center rounded-xl text-secondary hover:bg-surface/10"
        >
          <XMarkIcon className="w-6 h-6" aria-hidden="true" />
        </Link>
      </div>
      <div className="mt-1 grid grid-cols-3 gap-2" aria-hidden="true">
        {STEPS.map((s, i) => (
          <span
            key={s.id}
            className={`h-1.5 rounded-full ${index < 0 || i <= index ? 'bg-accent' : 'bg-border/20'}`}
          />
        ))}
      </div>
    </header>
  );
}
