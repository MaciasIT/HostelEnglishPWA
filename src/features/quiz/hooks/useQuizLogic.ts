import { useState, useCallback, useMemo } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { Question, QuizMode, ScrambledWord, Feedback } from '../types';
import { getTargetText } from '@/utils/language';
import { haptics } from '@/utils/haptics';
import { filterByRole } from '@/utils/roleFilter';
import type { JobRole } from '@/store/types';

/** Racha que dispara el patrón STREAK (y cada múltiplo posterior). */
const STREAK_MILESTONE = 7;

export const useQuizLogic = (category: string | null, mode: QuizMode, role?: JobRole | null) => {
  const { frases, progress, advancePhraseProgress, reviewPhrase, prefs } = useAppStore();
  const { targetLanguage } = prefs;

  const [score, setScore] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [lives, setLives] = useState(3);
  const [streak, setStreak] = useState(0);
  const [questionsHandledInLevel, setQuestionsHandledInLevel] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isLevelComplete, setIsLevelComplete] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [scrambleAnswers, setScrambleAnswers] = useState<ScrambledWord[]>([]);

  const QUESTIONS_PER_LEVEL = 10;

  const filteredFrases = useMemo(() => {
    const base = category ? frases.filter(f => f.categoria === category) : frases;
    const byRole = filterByRole(base, role);
    // Si el filtro de rol deja muy pocas frases, no bloquear el quiz.
    return byRole.length >= 4 ? byRole : base;
  }, [frases, category, role]);

  const generateQuestion = useCallback(() => {
    if (filteredFrases.length < 4) return;

    const target = filteredFrases[Math.floor(Math.random() * filteredFrases.length)];
    const targetText = getTargetText(target, targetLanguage);

    if (mode === 'multiple') {
      const distractors: string[] = [];
      while (distractors.length < 3) {
        const randomFrase = filteredFrases[Math.floor(Math.random() * filteredFrases.length)];
        const distactorText = getTargetText(randomFrase, targetLanguage);
        if (randomFrase.id !== target.id && !distractors.includes(distactorText)) {
          distractors.push(distactorText);
        }
      }
      const options = [...distractors, targetText].sort(() => Math.random() - 0.5);
      setCurrentQuestion({ id: String(target.id), target, options });
    } else if (mode === 'truefalse') {
      const shouldBeCorrect = Math.random() > 0.5;
      let tfTranslation = targetText;
      if (!shouldBeCorrect) {
        let randomFrase;
        do {
          randomFrase = filteredFrases[Math.floor(Math.random() * filteredFrases.length)];
        } while (randomFrase.id === target.id);
        tfTranslation = getTargetText(randomFrase, targetLanguage);
      }
      setCurrentQuestion({ 
        id: String(target.id), 
        target, 
        options: [], 
        tfTranslation, 
        tfIsCorrect: shouldBeCorrect 
      });
    } else if (mode === 'scramble') {
      const words = targetText.split(' ');
      const scrambledWords = words.map((w, i) => ({ id: `${i}-${w}`, text: w })).sort(() => Math.random() - 0.5);
      setCurrentQuestion({ id: String(target.id), target, options: [], scrambledWords });
      setScrambleAnswers([]);
    }

    setFeedback(null);
  }, [filteredFrases, mode, targetLanguage]);

  const handleAnswer = useCallback((answer: boolean | string) => {
    if (feedback || !currentQuestion) return;

    const targetText = (targetLanguage === 'eu' ? currentQuestion.target.eu : currentQuestion.target.en) || currentQuestion.target.en;

    let isCorrect = false;
    if (mode === 'multiple') {
      isCorrect = answer === targetText;
    } else if (mode === 'truefalse') {
      isCorrect = answer === currentQuestion.tfIsCorrect;
    } else if (mode === 'scramble') {
      isCorrect = answer === targetText;
    }

    reviewPhrase(String(currentQuestion.target.id), isCorrect ? 'good' : 'again');

    if (isCorrect) {
      const nextStreak = streak + 1;
      setScore(s => s + 1);
      setStreak(nextStreak);
      setFeedback({ isCorrect: true, message: '¡Correcto!' });
      haptics.trigger(nextStreak >= STREAK_MILESTONE && nextStreak % STREAK_MILESTONE === 0 ? 'STREAK' : 'SUCCESS');

      if ((progress[currentQuestion.target.id] || 0) < 2) {
        advancePhraseProgress(String(currentQuestion.target.id));
      }
    } else {
      const newLives = lives - 1;
      setLives(newLives);
      setStreak(0);
      setFeedback({ isCorrect: false, message: `Incorrecto. Era: ${targetText}` });
      // Cada fallo en quiz cuesta una vida ❤️ → patrón de error.
      haptics.trigger('ERROR');
    }
    setTotalQuestions(t => t + 1);
    setQuestionsHandledInLevel(q => q + 1);
  }, [currentQuestion, feedback, lives, streak, mode, progress, targetLanguage, advancePhraseProgress, reviewPhrase]);


  const handleNextQuestion = useCallback(() => {
    if (lives <= 0) {
      setIsGameOver(true);
      return;
    }
    if (questionsHandledInLevel >= QUESTIONS_PER_LEVEL) {
      setIsLevelComplete(true);
      haptics.trigger('STREAK'); // subida de nivel 🔥
      return;
    }
    generateQuestion();
  }, [lives, questionsHandledInLevel, generateQuestion]);

  const startQuiz = useCallback(() => {
    setScore(0);
    setTotalQuestions(0);
    setLives(3);
    setStreak(0);
    setQuestionsHandledInLevel(0);
    setIsGameOver(false);
    setIsLevelComplete(false);
    generateQuestion();
  }, [generateQuestion]);

  const actions = useMemo(() => ({
    startQuiz,
    handleAnswer,
    handleNextQuestion,
    setScrambleAnswers
  }), [startQuiz, handleAnswer, handleNextQuestion, setScrambleAnswers]);

  return {
    state: {
      score,
      totalQuestions,
      lives,
      streak,
      questionsHandledInLevel,
      isGameOver,
      isLevelComplete,
      currentQuestion,
      feedback,
      scrambleAnswers,
      QUESTIONS_PER_LEVEL,
      targetLanguage
    },
    actions
  };
};
