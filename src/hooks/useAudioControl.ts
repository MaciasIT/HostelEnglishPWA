import { useCallback } from 'react';
import { stopAudio } from '@/utils/audio';

const useAudioControl = () => {
  const cancelSpeech = useCallback(() => {
    stopAudio();
  }, []);

  return { cancelSpeech };
};

export default useAudioControl;
