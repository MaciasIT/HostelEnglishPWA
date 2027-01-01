/**
 * @file cookies.test.js
 * @description Cookies y terceros (AEPD / LSSI-CE) mirando la app de verdad.
 *
 * Lo que vigila:
 * 1. La CSP de index.html no permite ningún rastreador de analítica/marketing.
 * 2. Cada destino externo que la CSP permite debe estar explicado en la página
 *    de Privacidad: si alguien añade un host nuevo a la CSP sin documentarlo,
 *    este test falla.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { createElement as h } from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import Privacidad from '@/pages/Privacidad';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const indexHtml = readFileSync(resolve(repoRoot, 'index.html'), 'utf8');

/** Extrae la política CSP del meta de index.html. */
function cspFromIndexHtml(html) {
  const m = html.match(/<meta[^>]+http-equiv="Content-Security-Policy"[^>]+content="([^"]+)"/);
  expect(m, 'index.html debe declarar su Content-Security-Policy').not.toBeNull();
  return m[1];
}

/** Orígenes externos que la CSP permite (ignora 'self', esquemas sueltos y data:). */
function externalHosts(csp) {
  const hosts = new Set();
  for (const [, value] of csp.matchAll(/(?:^|;\s*)(?:connect|style|font|img|media|script)-src\s+([^;"]+)/g)) {
    for (const src of value.trim().split(/\s+/)) {
      if (/^https:\/\//.test(src)) hosts.add(src);
    }
  }
  return [...hosts].sort();
}

/** Mapa host → cómo lo explica la página de Privacidad. Un host sin mapa rompe el test. */
const EXPLICADOS = {
  'https://fonts.googleapis.com': /google fonts/i,
  'https://fonts.gstatic.com': /google fonts/i,
  'https://*.googleapis.com': /google/i,
  'https://*.google.com': /google/i,
  'https://translate.google.com': /google translate/i,
  'https://*.workers.dev': /cloudflare/i,
  'https://huggingface.co': /hugging face/i,
  'https://*.hf.co': /hugging face/i,
};

const RASTREADORES = [
  'google-analytics.com',
  'googletagmanager.com',
  'connect.facebook.net',
  'hotjar.com',
  'clarity.ms',
  'doubleclick.net',
  'adservice.google.com',
];

const csp = cspFromIndexHtml(indexHtml);
const hosts = externalHosts(csp);

describe('Cookies y terceros: CSP de index.html vs página de Privacidad', () => {
  it('la CSP de index.html no permite ningún rastreador de analítica o marketing', () => {
    const detectados = RASTREADORES.filter((t) => csp.includes(t));
    expect(detectados, `Rastreadores permitidos en la CSP: ${detectados.join(', ')}`).toEqual([]);
  });

  it('la CSP permite servicios externos (si la app se vuelve 100% local, revisar este test)', () => {
    expect(hosts.length).toBeGreaterThan(0);
  });

  it.each(hosts.map((host) => [host]))(
    'el destino externo de la CSP %s está explicado en Privacidad',
    (host) => {
      const patron = EXPLICADOS[host];
      expect(patron, `Host nuevo en la CSP sin explicación: añade ${host} a Privacidad y a EXPLICADOS`).toBeDefined();
      const { unmount } = render(h(MemoryRouter, null, h(Privacidad)));
      const texto = document.body.textContent ?? '';
      expect(texto, `Privacidad debe mencionar el servicio tras permitir ${host}`).toMatch(patron);
      unmount();
    },
  );
});
