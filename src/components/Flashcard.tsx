import React, { useState } from 'react';
import { useAppStore, useShallow } from '@/store/useAppStore';
import { SpeakerWaveIcon, ArrowPathIcon } from '@heroicons/react/24/outline';
import { playAudio } from '@/utils/audio';

type Phrase = {
  id: number | string;
  es: string;
  en: string;
  eu?: string;
  audioEs?: string;
  audioEn?: string;
};

interface FlashcardProps {
  phrase: Phrase;
}

const Flashcard: React.FC<FlashcardProps> = ({ phrase }) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const { phraseSettings, targetLanguage } = useAppStore(
    useShallow((state) => ({
      phraseSettings: state.prefs.phraseSettings,
      targetLanguage: state.prefs.targetLanguage,
    })),
  );

  const handleFlip = () => {
    setIsFlipped(!isFlipped);
  };

  const handlePlayAudio = async (lang: 'es' | 'target', e: React.MouseEvent) => {
    e.stopPropagation();

    const targetText = targetLanguage === 'eu' ? phrase.eu : phrase.en;
    const textToSpeak = (lang === 'es' ? phrase.es : targetText) || '';
    const langCode = lang === 'es' ? 'es' : (targetLanguage === 'eu' ? 'eu' : 'en');

    if (!textToSpeak.trim()) return;

    await playAudio(textToSpeak, langCode as 'en' | 'eu' | 'es', {
      rate: phraseSettings.rate,
      pitch: phraseSettings.pitch,
      voiceURI: lang === 'target' ? phraseSettings.voiceURI : undefined
    });
  };

  return (
    <div
      className="group perspective-1000 w-full min-h-[400px] cursor-pointer"
      onClick={handleFlip}
    >
      <div
        data-testid="flashcard-inner"
        className={`relative w-full h-full transition-all duration-700 preserve-3d ${isFlipped ? 'rotate-y-180' : ''}`}
      >

        {/* Front Side (Target Language) */}
        <div className="absolute inset-0 w-full h-full backface-hidden bg-surface/10 backdrop-blur-2xl rounded-[3rem] border border-border/20 shadow-2xl flex flex-col items-center justify-center p-8 text-center overscroll-none">
          <div className="absolute top-8 right-8 text-primary/20">
            <ArrowPathIcon className="w-8 h-8 rotate-12" />
          </div>
          <p className="text-xs uppercase tracking-[0.3em] font-black text-accent-text mb-6">Original ({targetLanguage === 'eu' ? 'Euskera' : 'Inglés'})</p>
          <div className="flex-grow flex items-center justify-center w-full px-4">
            <h2 className={`font-black text-primary leading-tight ${phrase.eu?.length && phrase.eu.length > 50 ? 'text-2xl' : 'text-3xl'}`}>
              &quot;{targetLanguage === 'eu' ? (phrase.eu || '...') : phrase.en}&quot;
            </h2>
          </div>
          <button
            onClick={(e) => handlePlayAudio('target', e)}
            className="p-5 bg-accent text-on-accent rounded-2xl shadow-xl hover:scale-110 active:scale-95 transition-all mb-8"
          >
            <SpeakerWaveIcon className="w-8 h-8" />
          </button>
          <p className="absolute bottom-10 text-[10px] text-tertiary uppercase tracking-widest font-bold">Toca para traducir</p>
        </div>

        {/* Back Side (Spanish) */}
        <div className="absolute inset-0 w-full h-full backface-hidden rotate-y-180 bg-surface/5 backdrop-blur-2xl rounded-[3rem] border border-border/10 shadow-2xl flex flex-col items-center justify-center p-8 text-center">
          <p className="text-xs uppercase tracking-[0.3em] font-black text-info-text mb-6">Traducción</p>
          <div className="flex-grow flex items-center justify-center w-full px-4">
            <h2 className={`font-black text-primary leading-tight ${phrase.es.length > 50 ? 'text-2xl' : 'text-3xl'}`}>
              &quot;{phrase.es}&quot;
            </h2>
          </div>
          <button
            onClick={(e) => handlePlayAudio('es', e)}
            className="p-5 bg-surface/10 text-primary rounded-2xl shadow-xl hover:bg-surface/20 active:scale-110 transition-all border border-border/10 mb-8"
          >
            <SpeakerWaveIcon className="w-8 h-8 opacity-70" />
          </button>
          <p className="absolute bottom-10 text-[10px] text-tertiary uppercase tracking-widest font-bold">Toca para volver</p>
        </div>

      </div>
    </div>
  );
};

export default Flashcard;
