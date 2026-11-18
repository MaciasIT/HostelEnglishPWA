import { useState, useEffect, useRef } from 'react';
import { useAppStore } from '@/store/useAppStore';

interface SpeechRecognitionHook {
  isListening: boolean;
  transcript: string;
  startListening: () => void;
  stopListening: () => void;
  browserSupportsSpeechRecognition: boolean;
  error: string | null;
  requestingPermission: boolean;
}

/** Subconjunto de la Web Speech API que usa el hook (no está en lib.dom). */
interface SpeechRecognitionResultItem {
  isFinal: boolean;
  [index: number]: { transcript: string };
}
interface SpeechRecognitionResultEvent {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultItem>;
}
interface SpeechRecognitionErrorEvent {
  error: string;
}
interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

// Extend Window interface to include webkitSpeechRecognition
declare global {
  interface Window {
    webkitSpeechRecognition: SpeechRecognitionConstructor;
    SpeechRecognition: SpeechRecognitionConstructor;
  }
}

const useSpeechRecognition = (): SpeechRecognitionHook => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [recognitionError, setError] = useState<string | null>(null);
  // La solicitud de permisos es síncrona (start+stop), nunca queda pendiente entre renders.
  const requestingPermission = false;
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  
  const targetLanguage = useAppStore(state => state.prefs.targetLanguage);

  const browserSupportsSpeechRecognition =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  const error = !browserSupportsSpeechRecognition
    ? 'Tu navegador no soporta la API de reconocimiento de voz.'
    : recognitionError;

  useEffect(() => {
    if (!browserSupportsSpeechRecognition) return;

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.continuous = false; // Stop after first result
    recognitionRef.current.interimResults = true; // Get interim results
    recognitionRef.current.lang = targetLanguage === 'eu' ? 'eu-ES' : 'en-US';

    recognitionRef.current.onresult = (event) => {
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcriptPart = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcriptPart + ' ';
        }
      }
      setTranscript(finalTranscript.trim());
    };

    recognitionRef.current.onstart = () => {
      setIsListening(true);
      setError(null);
    };

    recognitionRef.current.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current.onerror = (event) => {
      if (event.error === 'not-allowed') {
        setError('Permiso denegado: Por favor, habilita el acceso al micrófono en tu navegador.');
      } else {
        setError(`Error de reconocimiento de voz: ${event.error}`);
      }
      setIsListening(false);
    };

    // Automatically request microphone permissions
    if (browserSupportsSpeechRecognition && recognitionRef.current) {
      try {
        recognitionRef.current.start();
        recognitionRef.current.stop();
      } catch (e) {
        console.warn('No se pudo solicitar permisos automáticamente:', e);
      }
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [browserSupportsSpeechRecognition, targetLanguage]);

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      setTranscript(''); // Clear previous transcript
      recognitionRef.current.start();
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
    }
  };

  return {
    isListening,
    transcript,
    startListening,
    stopListening,
    browserSupportsSpeechRecognition,
    error,
    requestingPermission,
  };
};

export default useSpeechRecognition;
