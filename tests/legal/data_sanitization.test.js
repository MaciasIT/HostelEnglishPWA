/**
 * @file data_sanitization.test.js
 * @description Saneado de nombres de usuario en las salidas generadas de la app.
 *
 * Lo que vigila, contra el código real que genera el diploma y el informe:
 * 1. El nombre del alumno se escapa en el SVG del diploma (incluido su aria-label).
 * 2. Los nombres de la plantilla y el nombre del establecimiento se escapan en
 *    el informe HTML de /equipo.
 *
 * La app no usa innerHTML con datos del usuario en pantallas, pero el diploma y
 * el informe sí son HTML/SVG serializados: ahí es donde un nombre con etiquetas
 * podría colarse.
 */

import { describe, expect, it } from 'vitest';
import { buildDiplomaSvg } from '@/features/progress/lib/diploma';
import { buildReportHtml } from '@/features/equipo/equipoAudit';

const PAYLOAD = '<img src=x onerror="alert(1)">';
// El mismo payload tras el escape de la app (&, <, > y " → entidades HTML).
const PAYLOAD_ESC = '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;';

const diploma = buildDiplomaSvg({
  data: {
    studentName: PAYLOAD,
    department: 'Recepción',
    grade: 82,
    date: '2027-01-01',
    certId: 'test-cert',
  },
  code: 'HE1.abc.def.ghi',
});

const informe = buildReportHtml(
  { depts: [], totalStaff: 1, totalPassed: 1, overallPct: 100, avgGrade: 82 },
  [
    {
      studentName: PAYLOAD,
      department: 'Sala',
      grade: 82,
      date: '2027-01-01',
      certId: 'test-cert',
      dept: 'sala',
      code: 'HE1.abc.def.ghi',
    },
  ],
  '<b>Hostal "El Roble"</b>',
  '2027-01-01',
);

describe('Saneado de nombres en diploma e informe de equipo', () => {
  it('el diploma escapa el nombre en el SVG y en su aria-label', () => {
    expect(diploma).not.toContain(PAYLOAD);
    expect(diploma).not.toMatch(/<img\s/);
    expect(diploma).toContain(PAYLOAD_ESC);
    expect(diploma).toContain(`aria-label="Diploma de práctica de ${PAYLOAD_ESC}"`);
  });

  it('el informe de /equipo escapa el nombre del empleado y el del establecimiento', () => {
    expect(informe).not.toContain(PAYLOAD);
    expect(informe).not.toMatch(/<img\s/);
    expect(informe).toContain(PAYLOAD_ESC);
    expect(informe).not.toContain('<b>Hostal');
    expect(informe).toContain('&lt;b&gt;Hostal &quot;El Roble&quot;&lt;/b&gt;');
  });

  it('un nombre con <script> tampoco se cuela en ninguna de las dos salidas', () => {
    const diplomaMalvado = buildDiplomaSvg({
      data: {
        studentName: '<script>alert("xss")</script>',
        department: 'Barra',
        grade: 90,
        date: '2027-01-01',
        certId: 'x',
      },
      code: 'HE1.a.b.c',
    });
    expect(diplomaMalvado).not.toMatch(/<script>/);
    const SCRIPT_ESC = '&lt;script&gt;';
    expect(diplomaMalvado).toContain(SCRIPT_ESC);

    const informeMalvado = buildReportHtml(
      { depts: [], totalStaff: 1, totalPassed: 0, overallPct: 0, avgGrade: 10 },
      [
        {
          studentName: '<script>alert("xss")</script>',
          department: 'Pisos',
          grade: 10,
          date: '2027-01-01',
          certId: 'x',
          dept: 'pisos',
          code: 'HE1.a.b.c',
        },
      ],
      'Hostal Prueba',
      '2027-01-01',
    );
    expect(informeMalvado).not.toMatch(/<script>alert/);
    expect(informeMalvado).toContain(SCRIPT_ESC);
  });
});
