import { CheckCircleIcon, XCircleIcon, LanguageIcon } from '@heroicons/react/24/outline';
import { Phrase } from '@/store/useAppStore';

interface DictationFeedbackProps {
  feedback: { isCorrect: boolean, message: string } | null;
  correctAnswer: string | null;
  showTranslation: boolean;
  currentPhrase: Phrase | null;
}

export default function DictationFeedback({
  feedback,
  correctAnswer,
  showTranslation,
  currentPhrase
}: DictationFeedbackProps) {
  if (!feedback) {
    return <div role="status" aria-live="polite" className="sr-only" data-testid="dictation-live" />;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="dictation-live"
      className={`mt-10 p-8 rounded-[2rem] text-center animate-in zoom-in-95 duration-500 border-2 ${
        feedback.isCorrect ? 'bg-success/10 border-green-500/20' : 'bg-error/10 border-red-500/20'
      }`}
    >
      <div className="flex flex-col items-center">
        {feedback.isCorrect ? (
          <CheckCircleIcon className="w-12 h-12 text-success-text mb-3" aria-hidden="true" />
        ) : (
          <XCircleIcon className="w-12 h-12 text-error-text mb-3" aria-hidden="true" />
        )}
        <p className={`text-2xl font-black ${feedback.isCorrect ? 'text-success-text' : 'text-error-text'}`}>
          {feedback.message}
        </p>
      </div>

      {correctAnswer && !feedback.isCorrect && (
        <div className="mt-6 pt-6 border-t border-border/5">
          <p className="text-[10px] text-tertiary uppercase font-black mb-2">Respuesta Correcta:</p>
          <p className="text-xl text-primary font-black italic">&quot;{correctAnswer}&quot;</p>
        </div>
      )}

      {showTranslation && currentPhrase?.es && (
        <div className="mt-4 flex items-center justify-center gap-2 text-tertiary">
          <LanguageIcon className="w-4 h-4" aria-hidden="true" />
          <p className="text-sm italic font-medium">{currentPhrase.es}</p>
        </div>
      )}
    </div>
  );
}
