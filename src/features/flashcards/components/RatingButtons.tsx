import type { Rating } from '@/services/fsrsScheduler';

const OPTIONS: { rating: Rating; label: string; hint: string }[] = [
  { rating: 'again', label: 'Otra vez', hint: 'No la sabía' },
  { rating: 'hard', label: 'Difícil', hint: 'Me ha costado' },
  { rating: 'good', label: 'Bien', hint: 'La sabía' },
  { rating: 'easy', label: 'Fácil', hint: 'Sin pensar' },
];

interface RatingButtonsProps {
  onRate: (rating: Rating) => void;
}

export default function RatingButtons({ onRate }: RatingButtonsProps) {
  return (
    <div role="group" aria-label="¿Te la sabías?" className="grid grid-cols-4 gap-2 sm:gap-3 w-full">
      {OPTIONS.map(({ rating, label, hint }) => (
        <button
          key={rating}
          type="button"
          onClick={() => onRate(rating)}
          className="min-h-14 px-1 py-3 bg-surface/5 border border-border/20 rounded-2xl text-primary font-bold text-sm hover:bg-surface/10 active:scale-95 transition-all"
        >
          {label}
          <span className="hidden sm:block text-xs font-medium text-tertiary">{hint}</span>
        </button>
      ))}
    </div>
  );
}
