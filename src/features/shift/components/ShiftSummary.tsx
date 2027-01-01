import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { formatNextReview } from '@/features/review/formatNextReview';
import { useAppStore } from '@/store/useAppStore';
import type { Phrase } from '@/store/types';
import { getTargetText } from '@/utils/language';
import type { ShiftLanguage } from '../lib/buildShift';
import { card, primaryButton, secondaryButton } from './styles';

interface ShiftSummaryProps {
  phrases: Phrase[];
  language: ShiftLanguage;
  onAnother: () => void;
  canRepeat: boolean;
}

export default function ShiftSummary({ phrases, language, onAnother, canRepeat }: ShiftSummaryProps) {
  const reviewItems = useAppStore((s) => s.reviewItems);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus({ preventScroll: true }), []);

  return (
    <section className={card} aria-label="Resumen">
      <h2 ref={title} tabIndex={-1} className="text-2xl font-black text-primary outline-none">Hecho por hoy</h2>
      <p className="mt-1 mb-4 text-sm text-secondary">Estas frases volverán solas cuando toque repasarlas.</p>
      <ul className="mb-5 divide-y divide-border/15 text-left">
        {phrases.map((phrase) => {
          const item = reviewItems[String(phrase.id)];
          return (
            <li key={phrase.id} className="py-3">
              <p lang={language} className="font-bold text-primary">{getTargetText(phrase, language)}</p>
              <p className="text-sm text-secondary">
                {phrase.es}
                {item && <span className="font-bold"> · Vuelve {formatNextReview(item.dueDate)}</span>}
              </p>
            </li>
          );
        })}
      </ul>
      <div className="grid gap-2 sm:grid-cols-2">
        <Link to="/dashboard" className={primaryButton}>Salir</Link>
        <button type="button" onClick={onAnother} disabled={!canRepeat} className={secondaryButton}>Otra ronda</button>
      </div>
    </section>
  );
}
