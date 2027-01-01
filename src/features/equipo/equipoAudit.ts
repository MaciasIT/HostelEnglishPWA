import { verifyDiplomaCode, type DiplomaData } from '@/features/progress/lib/diploma';

export type DeptId = 'sala' | 'barra' | 'recepcion' | 'pisos' | 'mantenimiento';
export const DEPARTMENTS: { id: DeptId; label: string }[] = [
  { id: 'sala', label: 'Sala' },
  { id: 'barra', label: 'Barra' },
  { id: 'recepcion', label: 'Recepción' },
  { id: 'pisos', label: 'Pisos' },
  { id: 'mantenimiento', label: 'Mantenimiento' },
];

export const PASS_GRADE = 70;

export interface StaffEntry extends DiplomaData {
  dept: DeptId | null;
  code: string;
}

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function mapDepartment(raw: string): DeptId | null {
  const s = norm(raw);
  if (/recep/.test(s)) return 'recepcion';
  if (/manten/.test(s)) return 'mantenimiento';
  if (/limpie|pisos|gobern/.test(s)) return 'pisos';
  if (/restaur|sala|mesa|cocina|comedor/.test(s)) return 'sala';
  if (/bar|cafeter/.test(s)) return 'barra';
  return null;
}

export interface ImportResult {
  entries: StaffEntry[];
  invalid: string[];
  duplicates: number;
}

/** Lee los códigos HE1.* pegados, descarta los alterados e ignora los repetidos. */
export async function importCodes(text: string, existing: StaffEntry[] = []): Promise<ImportResult> {
  const tokens = text.split(/[\s,;]+/).map((t) => t.trim()).filter(Boolean);
  const seen = new Set(existing.map((e) => e.code));
  const entries: StaffEntry[] = [];
  const invalid: string[] = [];
  let duplicates = 0;
  for (const tok of tokens) {
    if (seen.has(tok)) {
      duplicates++;
      continue;
    }
    const r = await verifyDiplomaCode(tok);
    if (!r.ok) {
      invalid.push(tok.length > 24 ? `${tok.slice(0, 24)}…` : tok);
      continue;
    }
    seen.add(tok);
    entries.push({ ...r.data, dept: mapDepartment(r.data.department), code: tok });
  }
  return { entries, invalid, duplicates };
}

export interface DeptStat {
  id: DeptId;
  label: string;
  headcount: number;
  passed: number;
  /** Aprobados sobre el total de la plantilla. */
  pct: number | null;
  avgGrade: number | null;
}

export interface AuditSummary {
  depts: DeptStat[];
  totalStaff: number;
  totalPassed: number;
  overallPct: number | null;
  avgGrade: number | null;
}

export type Headcount = Partial<Record<DeptId, number>>;

const hasPassed = (entry: StaffEntry) => entry.grade >= PASS_GRADE;

const averageGrade = (entries: StaffEntry[]) =>
  entries.length ? Math.round(entries.reduce((sum, e) => sum + e.grade, 0) / entries.length) : null;

const percent = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : null);

export function computeAudit(entries: StaffEntry[], headcount: Headcount = {}): AuditSummary {
  const depts: DeptStat[] = DEPARTMENTS.map(({ id, label }) => {
    const list = entries.filter((e) => e.dept === id);
    const passed = list.filter(hasPassed).length;
    const total = Math.max(0, Math.floor(headcount[id] ?? 0), list.length);
    return { id, label, headcount: total, passed, pct: percent(passed, total), avgGrade: averageGrade(list) };
  });
  const totalStaff = depts.reduce((sum, d) => sum + d.headcount, 0);
  const totalPassed = depts.reduce((sum, d) => sum + d.passed, 0);
  return { depts, totalStaff, totalPassed, overallPct: percent(totalPassed, totalStaff), avgGrade: averageGrade(entries) };
}

/** Qué significan estos datos; sale igual en la pantalla y en el informe. */
export const PRACTICE_NOTICE =
  'Cada código se crea en el móvil de quien hace el examen. Sirve para llevar la cuenta de la práctica del equipo, pero no demuestra quién lo hizo ni acredita un nivel de idioma.';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Informe HTML autocontenido e imprimible. */
export function buildReportHtml(
  summary: AuditSummary,
  entries: StaffEntry[],
  establishment: string,
  dateISO: string,
): string {
  const name = esc(establishment.trim() || 'Establecimiento sin nombre');
  const deptRows = summary.depts
    .map(
      (d) =>
        `<tr><th scope="row">${esc(d.label)}</th><td>${d.passed} de ${d.headcount}</td><td>${d.avgGrade ?? '—'}</td></tr>`,
    )
    .join('');
  const staffRows = entries
    .map(
      (e) =>
        `<tr><th scope="row">${esc(e.studentName)}</th><td>${esc(e.department)}</td><td>${Math.round(e.grade)}/100</td><td>${hasPassed(e) ? 'Sí' : 'No'}</td><td>${esc(e.date)}</td></tr>`,
    )
    .join('');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Resumen de práctica del equipo — ${name}</title>
<style>@page{size:A4;margin:16mm}body{font-family:system-ui,sans-serif;color:#111;margin:0;line-height:1.4}h1{font-size:22pt;margin:0 0 4px}
.sub{color:#333;margin:0 0 18px}table{width:100%;border-collapse:collapse;margin:8px 0 18px}th,td{border:1px solid #333;padding:6px 8px;text-align:left;font-size:11pt}
thead th{background:#eee}.total{font-weight:bold;font-size:14pt}.foot{font-size:10pt;color:#333;margin-top:20px}</style></head><body>
<h1>Resumen de práctica del equipo</h1><p class="sub">${name} · ${esc(dateISO)} · HostelEnglish</p>
<p class="total">${summary.totalPassed} de ${summary.totalStaff} personas han aprobado el examen de práctica (mínimo ${PASS_GRADE}/100).</p>
<h2>Por departamento</h2><table><thead><tr><th>Departamento</th><th>Aprobados</th><th>Nota media</th></tr></thead><tbody>${deptRows}</tbody></table>
<h2>Por persona</h2><table><thead><tr><th>Nombre</th><th>Puesto</th><th>Nota</th><th>Aprobado</th><th>Fecha</th></tr></thead><tbody>${staffRows}</tbody></table>
<p class="foot">${PRACTICE_NOTICE}</p>
</body></html>`;
}

export function printReport(html: string, target?: Window | null): boolean {
  const w = target ?? window.open('', '_blank');
  if (!w) return false;
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 250);
  return true;
}
