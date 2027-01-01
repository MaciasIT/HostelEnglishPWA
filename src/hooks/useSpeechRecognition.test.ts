import { renderHook, act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import useSpeechRecognition from './useSpeechRecognition';

describe('useSpeechRecognition', () => {
  const start = vi.fn();
  const stop = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('SpeechRecognition', class { start = start; stop = stop; });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('no abre el micrófono al entrar en la pantalla', () => {
    renderHook(() => useSpeechRecognition());
    expect(start).not.toHaveBeenCalled();
  });

  it('abre el micrófono solo cuando el usuario pulsa el botón', () => {
    const { result } = renderHook(() => useSpeechRecognition());
    act(() => result.current.startListening());
    expect(start).toHaveBeenCalledTimes(1);
  });
});
