import { useCallback, useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { playAudio, stopAudio } from '@/utils/audio';

/** Lee un texto en el idioma que se estudia y se calla al salir. */
export function useSpeakPhrase() {
  const language = useAppStore((s) => s.prefs.targetLanguage);
  const settings = useAppStore((s) => s.prefs.phraseSettings);
  useEffect(() => stopAudio, []);

  return useCallback(
    (text: string, speed = 1) =>
      playAudio(text, language, {
        rate: settings.rate * speed,
        pitch: settings.pitch,
        voiceURI: settings.voiceURI,
      }),
    [language, settings],
  );
}
