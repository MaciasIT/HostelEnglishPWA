import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import RoleplayControls from './RoleplayControls';

const MSG = 'Permiso denegado: Por favor, habilita el acceso al micrófono en tu navegador.';
const base = { isListening: false, asrSupported: true, onToggleListening: vi.fn(), onSubmitText: vi.fn() };

describe('<RoleplayControls /> micrófono denegado (H-06)', () => {
  it('muestra role="alert" con el aviso de permiso denegado', () => {
    render(<RoleplayControls {...base} micPermissionError={MSG} />);
    expect(screen.getByRole('alert')).toHaveTextContent(MSG);
  });
  it('no muestra alerta sin error', () => {
    render(<RoleplayControls {...base} />);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
