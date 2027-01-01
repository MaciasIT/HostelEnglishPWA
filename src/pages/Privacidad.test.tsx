import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import Privacidad from './Privacidad';

describe('Página de privacidad', () => {
  it.each([/reconocimiento de voz/i, /Google Translate/i, /Google Fonts/i, /GitHub Pages/i, /Hugging Face/i, /Nous Research/i])(
    'nombra el servicio externo %s',
    (service) => {
      render(<MemoryRouter><Privacidad /></MemoryRouter>);
      expect(screen.getAllByText(service).length).toBeGreaterThan(0);
    },
  );

  it('explica cómo borrar los datos', () => {
    render(<MemoryRouter><Privacidad /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: /borrar tus datos/i })).toBeInTheDocument();
  });
});
