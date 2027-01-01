import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(__dirname, '../..');
const text = (file: string) => readFileSync(resolve(root, file), 'utf8');

describe('iconos', () => {
  it.each([
    ['pwa-192x192.png', 192],
    ['pwa-512x512.png', 512],
    ['maskable-512x512.png', 512],
    ['apple-touch-icon.png', 180],
  ])('%s es un PNG de verdad y mide lo que dice', (name, size) => {
    const png = readFileSync(resolve(root, 'public/icons', name));
    expect(png.subarray(1, 4).toString()).toBe('PNG');
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([size, size]);
  });
});

describe('cabeceras', () => {
  it('no dice a otras webs de dónde viene: Google niega el audio en euskera si lo sabe', () => {
    expect(text('index.html')).toContain('<meta name="referrer" content="same-origin">');
    expect(text('public/_headers')).toContain('Referrer-Policy: same-origin');
  });

  it('el micrófono y la cámara de la propia app están permitidos', () => {
    expect(text('public/_headers')).toContain('camera=(self), microphone=(self)');
  });
});
