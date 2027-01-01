import { describe, it, expect } from 'vitest';
import { signDiploma, type DiplomaData } from '@/features/progress/lib/diploma';
import { mapDepartment, importCodes, computeAudit, buildReportHtml, PRACTICE_NOTICE, type StaffEntry } from './equipoAudit';

async function keys() {
  const pair = (await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify'])) as CryptoKeyPair;
  return { privateKey: pair.privateKey, publicRaw: new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)) };
}
const mk = (name: string, department: string, grade: number): DiplomaData => ({ studentName: name, department, grade, date: '2026-11-02', certId: name });
const entry = (name: string, department: string, grade: number): StaffEntry => ({ ...mk(name, department, grade), dept: mapDepartment(department), code: name });

describe('equipoAudit', () => {
  it('mapea departamentos', () => {
    expect(mapDepartment('Recepción Hotelera')).toBe('recepcion');
    expect(mapDepartment('Restaurante / Servicio de Mesa')).toBe('sala');
    expect(mapDepartment('Limpieza y Pisos')).toBe('pisos');
    expect(mapDepartment('Barra y Cafetería')).toBe('barra');
    expect(mapDepartment('Mantenimiento')).toBe('mantenimiento');
    expect(mapDepartment('Otro')).toBeNull();
  });
  it('importa códigos válidos, rechaza inválidos y duplicados', async () => {
    const k = await keys();
    const a = await signDiploma(mk('Ana', 'Barra y Cafetería', 90), k);
    const r = await importCodes(`${a.code}\nHE1.basura.x.y\n${a.code}`);
    expect(r.entries).toHaveLength(1);
    expect(r.invalid).toHaveLength(1);
    expect(r.duplicates).toBe(1);
    expect(r.entries[0].dept).toBe('barra');
  });
  it('cuenta aprobados y nota media por departamento', () => {
    const s = computeAudit([entry('a', 'Restaurante', 90), entry('b', 'Restaurante', 50), entry('c', 'Restaurante', 40), entry('d', 'Recepción', 70)], { recepcion: 2 });
    expect(s.depts.find((d) => d.id === 'sala')).toMatchObject({ passed: 1, headcount: 3, pct: 33, avgGrade: 60 });
    expect(s.depts.find((d) => d.id === 'recepcion')).toMatchObject({ passed: 1, headcount: 2, pct: 50, avgGrade: 70 });
    expect(s).toMatchObject({ totalPassed: 2, totalStaff: 5, overallPct: 40 });
  });
  it('sin datos no inventa porcentajes', () => {
    expect(computeAudit([])).toMatchObject({ totalStaff: 0, overallPct: null, avgGrade: null });
  });
  it('el informe dice quién aprobó y con qué nota, avisa de su alcance y escapa HTML', () => {
    const entries = [entry('<i>Ana</i>', 'Restaurante', 90), entry('Luis', 'Recepción', 40)];
    const html = buildReportHtml(computeAudit(entries), entries, '<b>Hotel</b>', '2026-11-02');
    expect(html).toContain('Resumen de práctica del equipo');
    expect(html).toContain('<td>90/100</td><td>Sí</td>');
    expect(html).toContain('<td>40/100</td><td>No</td>');
    expect(html).toContain(PRACTICE_NOTICE);
    expect(html).not.toContain('<b>Hotel</b>');
    expect(html).not.toContain('<i>Ana</i>');
  });
});
