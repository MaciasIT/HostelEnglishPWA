/**
 * @file data_rights.test.js
 * @description Derechos ARSOI/RGPD mirando la página real de Privacidad.
 *
 * Lo que vigila (la app es local, así que el derecho clave es el borrado):
 * 1. Privacidad explica cómo borrar los datos y qué se pierde al hacerlo.
 * 2. Privacidad identifica al responsable del tratamiento y ofrece un correo
 *    directo para ejercer los derechos.
 */

import { createElement as h } from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import Privacidad from '@/pages/Privacidad';

function renderPrivacidad() {
  render(h(MemoryRouter, null, h(Privacidad)));
  return document.body.textContent ?? '';
}

describe('Derechos sobre los datos: cómo borrarlos y quién responde', () => {
  it('Privacidad explica cómo borrar los datos desde el navegador', () => {
    renderPrivacidad();
    expect(screen.getByRole('heading', { name: /cómo borrar tus datos/i })).toBeInTheDocument();
    expect(screen.getByText(/borra los datos de este sitio en los ajustes de tu navegador/i)).toBeInTheDocument();
    // Qué se pierde: el aviso debe ser concreto, no un «puedes borrarlos».
    expect(screen.getByText(/se eliminan el progreso, los ex[áa]menes/i)).toBeInTheDocument();
  });

  it('Privacidad nombra al responsable y da un correo directo de contacto', () => {
    renderPrivacidad();
    expect(screen.getByRole('heading', { name: /responsable y contacto/i })).toBeInTheDocument();
    expect(screen.getByText(/michel mac[íi]as/i)).toBeInTheDocument();
    const correo = screen.getByRole('link', { name: /michelmacias\.it@gmail\.com/ });
    expect(correo.getAttribute('href')).toMatch(/^mailto:/);
  });
});
