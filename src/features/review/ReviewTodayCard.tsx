import { Link } from 'react-router';
import { ArrowPathIcon, ArrowRightIcon } from '@heroicons/react/24/outline';
import { useAppStore } from '@/store/useAppStore';
import { useDuePhrases } from './useDuePhrases';

/** Repasos de hoy: el aviso principal del panel cuando hay frases pendientes. */
export default function ReviewTodayCard() {
  const due = useDuePhrases().length;
  const hasItems = useAppStore((s) => Object.values(s.reviewItems ?? {}).some((i) => i.reps > 0));

  const box = 'flex items-center justify-between gap-3 sm:gap-4 border border-accent/30 rounded-2xl sm:rounded-[2rem] p-4 sm:p-6';

  if (due === 0) {
    return (
      <div className={`${box} bg-surface/5`} data-testid="review-today">
        <span>
          <span className="block text-lg sm:text-xl font-black text-primary">Repasos de hoy</span>
          <span className="block text-xs sm:text-sm text-tertiary">
            {hasItems
              ? 'Vas al día: hoy no te toca repasar nada.'
              : 'Practica unas frases y aquí te avisaremos de cuándo repasarlas.'}
          </span>
        </span>
      </div>
    );
  }

  return (
    <Link
      to="/flashcards?repaso=hoy"
      className={`${box} group bg-accent/10 hover:bg-accent/20 shadow-xl transition-all`}
      data-testid="review-today"
    >
      <span>
        <span className="text-lg sm:text-xl font-black text-primary flex items-center gap-2">
          <ArrowPathIcon className="w-5 h-5 sm:w-6 sm:h-6 text-accent-text" aria-hidden="true" />
          Repasos de hoy
        </span>
        <span className="block text-sm text-secondary">
          {due === 1 ? '1 frase te espera.' : `${due} frases te esperan.`} Repásalas antes de que se te olviden.
        </span>
      </span>
      <ArrowRightIcon className="w-5 h-5 sm:w-6 sm:h-6 text-accent-text group-hover:translate-x-1 transition-transform shrink-0" aria-hidden="true" />
    </Link>
  );
}
