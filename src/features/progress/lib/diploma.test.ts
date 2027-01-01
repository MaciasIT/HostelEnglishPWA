import { afterEach, describe, it, expect, vi } from 'vitest';
import { diplomaToPngBlob, signDiploma, verifyDiplomaCode, buildDiplomaSvg, nameFontSize, printDiplomaAsPdf, qrMatrix, type DiplomaData } from './diploma';

const data: DiplomaData = { studentName: 'Ana <García>', department: 'Recepción Hotelera', grade: 87.4, date: '2026-11-01', certId: 'c1' };

async function keys() {
  const pair = (await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify'])) as CryptoKeyPair;
  return { privateKey: pair.privateKey, publicRaw: new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)) };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('diploma', () => {
  it('firma y verifica offline', async () => {
    const d = await signDiploma(data, await keys());
    const r = await verifyDiplomaCode(d.code);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.studentName).toBe(data.studentName);
      expect(r.data.grade).toBe(87);
    }
  });
  it('detecta manipulación del payload', async () => {
    const d = await signDiploma(data, await keys());
    const parts = d.code.split('.');
    const other = await signDiploma({ ...data, grade: 10 }, await keys());
    parts[1] = other.code.split('.')[1];
    expect((await verifyDiplomaCode(parts.join('.'))).ok).toBe(false);
  });
  it('rechaza formato inválido', async () => {
    expect((await verifyDiplomaCode('basura')).ok).toBe(false);
  });
  it('QR es matriz cuadrada', () => {
    const m = qrMatrix('hola');
    expect(m.length).toBeGreaterThan(20);
    expect(m.every((r) => r.length === m.length)).toBe(true);
  });
  it('SVG incluye datos escapados, QR y dice que no es oficial', async () => {
    const d = await signDiploma(data, await keys());
    const svg = buildDiplomaSvg(d);
    expect(svg).toContain('Ana &lt;García&gt;');
    expect(svg).toContain('Recepción Hotelera');
    expect(svg).toContain('87/100');
    expect(svg).toContain('Diploma de práctica');
    expect(svg).toContain('Test de práctica sin validez oficial');
    expect(svg).toMatch(/<g fill="#000"><rect/);
  });
  it('un nombre de 60 caracteres se encoge para caber', () => {
    expect(nameFontSize('Ana García')).toBe(88);
    expect(nameFontSize('a'.repeat(60))).toBeLessThan(50);
    expect(nameFontSize('M'.repeat(60))).toBeLessThan(nameFontSize('a'.repeat(60)));
  });
  it('dibuja el PNG sin blob:, que la CSP de la app bloquea en imágenes', async () => {
    const sources: string[] = [];
    vi.stubGlobal(
      'Image',
      class {
        onload = () => {};
        set src(value: string) {
          sources.push(value);
          queueMicrotask(() => this.onload());
        }
      },
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: vi.fn() } as never);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) => done(new Blob(['x'])));
    await diplomaToPngBlob('<svg>ñ</svg>');
    expect(sources).toEqual(['data:image/svg+xml;charset=utf-8,%3Csvg%3E%C3%B1%3C%2Fsvg%3E']);
  });
  it('al imprimir ocupa una sola hoja', () => {
    const write = vi.fn();
    printDiplomaAsPdf('<svg/>', { document: { write, close: vi.fn() }, focus: vi.fn(), print: vi.fn() } as never);
    // Sin display:block, el hueco bajo el SVG añade una segunda hoja en blanco.
    expect(write.mock.calls[0][0]).toContain('svg{display:block;width:100vw;height:100vh}');
  });
});
