import { readFileSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import Home, { METRICS } from './Home';

const count = (file: string, key?: string): number => {
  const data = JSON.parse(readFileSync(`public/data/${file}.json`, 'utf8'));
  return (key ? data[key] : data).length;
};
const metric = (label: string) => METRICS.find((m) => m.label === label)?.value;

describe('Portada', () => {
  it('las cifras coinciden con el contenido real', () => {
    expect(metric('Frases de hostelería')).toBe(String(count('hostelenglish_dataset_clean', 'phrases')));
    expect(metric('Diálogos')).toBe(String(count('conversations_extended_v4', 'conversations')));
    expect(metric('Situaciones de roleplay')).toBe(String(count('roleplays')));
  });

  it('no promete lo que la app no hace', () => {
    const { container } = render(<MemoryRouter><Home /></MemoryRouter>);
    expect(container.textContent).not.toMatch(/sin servidores|on-device|98\s*%|14 días|FSRS|\bPro\b|pronunciación evaluada|IA en tu dispositivo/i);
  });

  it('enlaza la información de privacidad', () => {
    render(<MemoryRouter><Home /></MemoryRouter>);
    expect(screen.getByRole('link', { name: /privacidad/i })).toHaveAttribute('href', '/privacidad');
  });
});
