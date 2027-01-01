import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import DictationInput from './DictationInput';

const MSG = 'Permiso denegado: Por favor, habilita el acceso al micrófono en tu navegador.';
const base = {
  value: '', isListening: false, transcript: '', browserSupportsSpeechRecognition: true,
  onChange: vi.fn(), onCheck: vi.fn(), onToggleListening: vi.fn(),
};

describe('<DictationInput /> micrófono denegado (H-06)', () => {
  it('muestra role="alert" con el aviso de permiso denegado', () => {
    render(<DictationInput {...base} micPermissionError={MSG} />);
    expect(screen.getByRole('alert')).toHaveTextContent(MSG);
  });
  it('no muestra alerta sin error', () => {
    render(<DictationInput {...base} />);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
