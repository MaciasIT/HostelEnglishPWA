import { Link } from 'react-router';
import { ArrowRightIcon, CheckIcon } from '@heroicons/react/24/outline';
import { useAppStore } from '@/store/useAppStore';
import { localDay } from '@/utils/localDay';
import { isCurrent } from '../lib/session';

const TEXT = {
  fresh: { title: 'Mi turno · 5 minutos', detail: 'Cinco frases, una escucha y una situación de tu puesto.' },
  started: { title: 'Seguir mi turno', detail: 'Lo tienes donde lo dejaste.' },
  done: { title: 'Hecho por hoy', detail: 'Mira lo que has practicado o haz otra ronda.' },
};

/** Entrada a la ronda de hoy, según esté sin empezar, a medias o terminada. */
export default function ShiftLink() {
  const shift = useAppStore((s) => s.shift);
  const role = useAppStore((s) => s.prefs.selectedRole);
  const language = useAppStore((s) => s.prefs.targetLanguage);

  const today = role && isCurrent(shift, { day: localDay(), role, language }) ? shift : null;
  const untouched = !today || (today.step === 'phrases' && today.queue.length === today.phraseIds.length && today.repeated.length === 0);
  const state = today?.step === 'done' ? 'done' : untouched ? 'fresh' : 'started';
  const Icon = state === 'done' ? CheckIcon : ArrowRightIcon;

  return (
    <Link
      to="/mi-turno"
      data-testid="shift-link"
      className="flex w-full items-center justify-between gap-3 rounded-2xl bg-accent px-5 py-4 text-left text-on-accent shadow-lg shadow-emerald-500/25 transition-all hover:brightness-110 active:scale-[0.98]"
    >
      <span>
        <span className="block text-lg sm:text-xl font-black">{TEXT[state].title}</span>
        <span className="block text-sm font-semibold">{TEXT[state].detail}</span>
      </span>
      <Icon className="w-6 h-6 shrink-0" aria-hidden="true" />
    </Link>
  );
}
