import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
// @ts-expect-error módulo .mjs sin tipos
import { audit, ratio, readTheme, CSS_PATH } from '../../scripts/contrast-audit.mjs';

type Row = { mode: string; fg: string; bg: string; ratio: number; min: number; pass: boolean };

describe('Contraste WCAG AAA de tokens de diseño', () => {
  const rows = audit() as Row[];
  for (const mode of ['dark', 'light']) {
    it(`todas las combinaciones texto/superficie cumplen ≥7:1 (texto) y ≥3:1 (foco) en modo ${mode}`, () => {
      const fails = rows.filter((r) => r.mode === mode && !r.pass).map((r) => `${r.fg} sobre ${r.bg}: ${r.ratio}:1 < ${r.min}`);
      expect(fails).toEqual([]);
    });
  }
  it('audita un conjunto no trivial de combinaciones', () => {
    expect(rows.length).toBeGreaterThan(100);
  });
});

// ---------------------------------------------------------------------------
// Contraste de COMPONENTES (no solo tokens). Texto mínimo AA = 4,5:1.
// ---------------------------------------------------------------------------

const MIN_TEXT_AA = 4.5;
const css = readFileSync(CSS_PATH, 'utf8');
const dark = readTheme(css, ':root') as Record<string, string>;
const ACCENT = '#10b981'; // bg-accent (--color-accent)

// import.meta.url no es file: bajo jsdom; vitest se lanza desde la raíz del repo.
const SRC_ROOT = join(process.cwd(), 'src');

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.tsx$/.test(name) && !/\.test\.tsx$/.test(name)) out.push(full);
  }
  return out;
}

// Líneas con `bg-accent` en reposo (sin variante tipo `hover:`/`focus:` ni opacidad)
// y `text-primary` en la misma línea: pares que se pintan juntos en un botón/chip de acento.
const BG_ACCENT = /(?:^|[\s"'`])bg-accent(?![\w/.-])/;
const TEXT_PRIMARY = /(?:^|[\s"'`])text-primary(?![\w/.-])/;

function findAccentPrimaryPairs() {
  const hits: { file: string; line: number; text: string }[] = [];
  for (const file of walk(join(SRC_ROOT, 'components')).concat(walk(join(SRC_ROOT, 'features')))) {
    readFileSync(file, 'utf8').split('\n').forEach((text, i) => {
      if (BG_ACCENT.test(text) && TEXT_PRIMARY.test(text)) {
        hits.push({ file: relative(SRC_ROOT, file), line: i + 1, text: text.trim() });
      }
    });
  }
  return hits;
}

describe('Contraste de componentes: botones de acento', () => {
  it('el texto de acento de diseño (--ds-on-accent #00140e) sobre #10b981 cumple ≥4,5:1 (esperado 7,48:1)', () => {
    expect(ratio(dark['--ds-on-accent'], ACCENT)).toBeGreaterThanOrEqual(MIN_TEXT_AA);
  });

  it('cero componentes combinan bg-accent con text-primary (todos usan text-on-accent)', () => {
    const hits = findAccentPrimaryPairs();
    expect(hits).toEqual([]);
  });
});

describe('Contraste de componentes: medallas bloqueadas de Progreso', () => {
  // Las medallas bloqueadas usan --ds-secondary y --ds-tertiary sobre #10161f sin atenuación opacity-40
  it('los textos de medallas bloqueadas (--ds-secondary y --ds-tertiary) cumplen ≥4,5:1 sobre fondo #10161f', () => {
    const bg = '#10161f';
    expect(ratio(dark['--ds-secondary'], bg)).toBeGreaterThanOrEqual(MIN_TEXT_AA);
    expect(ratio(dark['--ds-tertiary'], bg)).toBeGreaterThanOrEqual(MIN_TEXT_AA);
  });
});
