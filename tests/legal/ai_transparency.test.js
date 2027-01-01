/**
 * @file ai_transparency.test.js
 * @description Transparencia de IA (EU AI Act, Art. 50) mirando la app de verdad.
 *
 * Lo que vigila, sobre componentes reales de src/features/roleplay:
 * 1. Al elegir «IA» en el selector de Roleplay, aparece el aviso de que el texto
 *    se envía a un servicio de IA externo, con enlace a Privacidad.
 * 2. Al elegir «Guion», no aparece el aviso (no se envía nada).
 * 3. Cada respuesta del cliente en el chat lleva la etiqueta «IA» o «Guion»,
 *    para que el alumno sepa quién le habla.
 */

import { createElement as h } from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import RoleplayModeSelector from '@/features/roleplay/components/RoleplayModeSelector';
import RoleplayChat from '@/features/roleplay/components/RoleplayChat';

function renderSelector(value) {
  render(h(MemoryRouter, null, h(RoleplayModeSelector, { value, onChange: () => {} })));
}

describe('Transparencia de IA en Roleplay (EU AI Act Art. 50)', () => {
  it('elegir IA enseña el aviso: se envía el texto a un servicio externo y hay enlace a Privacidad', () => {
    renderSelector('ai');
    const aviso = screen.getByRole('note');
    expect(aviso.getAttribute('aria-label')).toBe('Aviso sobre la IA');
    const texto = aviso.textContent ?? '';
    expect(texto).toMatch(/inteligencia artificial|IA\b|servicio de IA externo/i);
    expect(texto).toMatch(/se env[ií]a por internet/i);
    expect(texto).toMatch(/no digas ni escribas datos personales/i);
    // Enlace permanente a la información ampliada.
    const enlace = screen.getByRole('link', { name: /privacidad/i });
    expect(enlace.getAttribute('href')).toBe('/privacidad');
  });

  it('elegir Guion no muestra el aviso: el guion no saca nada del dispositivo', () => {
    renderSelector('script');
    expect(screen.queryByRole('note')).toBeNull();
  });

  it('el selector ofrece las dos opciones con su etiqueta: «Guion» y «IA»', () => {
    renderSelector('script');
    expect(screen.getByRole('radio', { name: 'Guion', exact: true })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'IA', exact: true })).toBeInTheDocument();
  });

  it('cada respuesta del cliente está etiquetada como IA o Guion', () => {
    render(
      h(RoleplayChat, {
        turns: [
          { role: 'client', text: 'Good morning!', source: 'ai' },
          { role: 'client', text: 'Table for two?', source: 'script' },
        ],
        clientLabel: 'Recepcionista',
        userLabel: 'Tú',
      }),
    );
    expect(screen.getByText(/Recepcionista · IA/u)).toBeInTheDocument();
    expect(screen.getByText(/Recepcionista · Guion/u)).toBeInTheDocument();
  });
});
