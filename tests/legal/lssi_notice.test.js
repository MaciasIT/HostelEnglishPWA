/**
 * @file lssi_notice.test.js
 * @description Identificación del titular del servicio (LSSI-CE Art. 10),
 * mirando la app de verdad.
 *
 * Lo que vigila:
 * 1. La página de inicio ofrece un enlace permanente a la información legal
 *    (Privacidad), visible sin registrarse.
 * 2. Esa página identifica al titular con nombre y un correo directo.
 *    (La app es un proyecto personal sin NIF propio: el titular se identifica
 *    por nombre y correo, que es lo que la app declara.)
 */

import { createElement as h } from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import Home from '@/pages/Home';
import Privacidad from '@/pages/Privacidad';

describe('Aviso legal e identificación del titular (LSSI-CE Art. 10)', () => {
  it('la portada enlaza de forma permanente a la información legal', () => {
    render(h(MemoryRouter, null, h(Home)));
    const enlaces = screen.getAllByRole('link', { name: /privacidad/i });
    expect(enlaces.length).toBeGreaterThan(0);
    expect(enlaces.every((e) => e.getAttribute('href') === '/privacidad')).toBe(true);
  });

  it('la información legal identifica al titular y da un correo directo', () => {
    render(h(MemoryRouter, null, h(Privacidad)));
    expect(screen.getByText(/michel mac[íi]as, autor del proyecto/i)).toBeInTheDocument();
    const correo = screen.getByRole('link', { name: /michelmacias\.it@gmail\.com/ });
    expect(correo.getAttribute('href')).toMatch(/^mailto:michelmacias\.it@gmail\.com/);
  });
});
