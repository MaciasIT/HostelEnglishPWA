import React, { useEffect, useMemo, useState } from 'react';
import { localDay } from '@/utils/localDay';
import {
  DEPARTMENTS,
  PASS_GRADE,
  PRACTICE_NOTICE,
  buildReportHtml,
  computeAudit,
  importCodes,
  printReport,
  type DeptId,
  type Headcount,
  type StaffEntry,
} from '@/features/equipo/equipoAudit';

const STORE_KEY = 'hostel-equipo-v1';

interface Persisted {
  establishment: string;
  headcount: Headcount;
  entries: StaffEntry[];
}

function load(): Persisted {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return { establishment: '', headcount: {}, entries: [], ...(JSON.parse(raw) as Partial<Persisted>) };
  } catch {
    /* almacenamiento no disponible */
  }
  return { establishment: '', headcount: {}, entries: [] };
}

const Equipo: React.FC = () => {
  const [state, setState] = useState<Persisted>(load);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const { establishment, headcount, entries } = state;

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch {
      /* ignorar */
    }
  }, [state]);

  const summary = useMemo(() => computeAudit(entries, headcount), [entries, headcount]);

  const onImport = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    const r = await importCodes(text, entries);
    setState((s) => ({ ...s, entries: [...s.entries, ...r.entries] }));
    const parts = [`${r.entries.length} código(s) importado(s)`];
    if (r.duplicates) parts.push(`${r.duplicates} duplicado(s) ignorado(s)`);
    if (r.invalid.length) parts.push(`${r.invalid.length} inválido(s) rechazado(s)`);
    setStatus(parts.join(' · '));
    if (!r.invalid.length) setText('');
    setBusy(false);
  };

  const removeEntry = (code: string) => setState((s) => ({ ...s, entries: s.entries.filter((e) => e.code !== code) }));

  const exportReport = () => {
    const html = buildReportHtml(summary, entries, establishment, localDay());
    if (!printReport(html)) setStatus('El navegador bloqueó la ventana de impresión. Permite ventanas emergentes e inténtalo de nuevo.');
  };

  const field = 'w-full min-h-11 rounded-xl border border-border/30 bg-surface px-3 py-2 text-primary focus:ring-2 focus:ring-accent outline-none';

  return (
    <div className="p-4 sm:p-6 space-y-6" data-testid="equipo-page">
      <header>
        <h1 className="text-2xl sm:text-3xl font-black text-primary">Equipo · Auditoría de plantilla</h1>
        <p className="text-secondary mt-1">
          Reúne los códigos de los diplomas de tu equipo y mira quién ha aprobado el examen de práctica y con qué nota.
        </p>
        <p className="text-sm text-secondary mt-2" data-testid="equipo-aviso">{PRACTICE_NOTICE}</p>
      </header>

      <div aria-live="polite" role="status" className="sr-only">{status}</div>

      <section aria-labelledby="eq-import" className="rounded-2xl border border-border/20 bg-surface p-4 space-y-3">
        <h2 id="eq-import" className="text-lg font-black text-primary">Plantilla y códigos</h2>
        <label className="block text-sm font-semibold text-secondary">
          Nombre del establecimiento
          <input className={`${field} mt-1`} value={establishment} onChange={(e) => setState((s) => ({ ...s, establishment: e.target.value }))} placeholder="Hotel Miramar" />
        </label>
        <fieldset>
          <legend className="text-sm font-semibold text-secondary mb-1">Personas en plantilla por departamento</legend>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {DEPARTMENTS.map((d) => (
              <label key={d.id} className="text-sm text-secondary">
                {d.label}
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  className={field}
                  value={headcount[d.id] ?? ''}
                  onChange={(e) => {
                    const n = e.target.value === '' ? undefined : Math.max(0, parseInt(e.target.value, 10) || 0);
                    setState((s) => ({ ...s, headcount: { ...s.headcount, [d.id as DeptId]: n } }));
                  }}
                />
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block text-sm font-semibold text-secondary">
          Pega los códigos (HE1.…), uno por línea
          <textarea className={`${field} mt-1 font-mono text-xs min-h-28`} value={text} onChange={(e) => setText(e.target.value)} placeholder="HE1.eyJ…" />
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onImport} disabled={busy || !text.trim()} className="min-h-11 px-4 rounded-xl bg-accent text-on-accent font-black disabled:opacity-60">
            {busy ? 'Leyendo…' : 'Importar códigos'}
          </button>
          <button type="button" onClick={exportReport} className="min-h-11 px-4 rounded-xl border-2 border-accent text-primary font-black">
            Exportar resumen (PDF)
          </button>
        </div>
        <p className="text-sm text-secondary" data-testid="import-status">{status}</p>
      </section>

      <section aria-labelledby="eq-resumen" className="space-y-3">
        <h2 id="eq-resumen" className="text-lg font-black text-primary">Aprobados por departamento</h2>
        <p className="text-secondary" data-testid="resumen-global">
          {summary.totalPassed} de {summary.totalStaff} aprobados{summary.overallPct == null ? '' : ` (${summary.overallPct}%)`} · Nota media: {summary.avgGrade ?? '—'}
        </p>
        {/* El nombre «heatmap» lo usan los E2E. */}
        <table className="w-full rounded-2xl bg-surface text-left" data-testid="heatmap">
          <thead>
            <tr className="text-sm text-secondary">
              <th scope="col" className="p-3">Departamento</th>
              <th scope="col" className="p-3">Aprobados</th>
              <th scope="col" className="p-3">Nota media</th>
            </tr>
          </thead>
          <tbody>
            {summary.depts.map((d) => (
              <tr key={d.id} data-testid={`dept-${d.id}`} className="border-t border-border/20 text-primary">
                <th scope="row" className="p-3 font-bold">{d.label}</th>
                <td className="p-3">{d.pct == null ? '—' : `${d.passed} de ${d.headcount} (${d.pct}%)`}</td>
                <td className="p-3">{d.avgGrade ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-labelledby="eq-lista" className="space-y-2">
        <h2 id="eq-lista" className="text-lg font-black text-primary">Personal importado ({entries.length})</h2>
        {entries.length === 0 ? (
          <p className="text-secondary">Aún no hay códigos importados.</p>
        ) : (
          <ul className="divide-y divide-border/20 rounded-2xl border border-border/20 bg-surface">
            {entries.map((e) => (
              <li key={e.code} className="flex items-center justify-between gap-2 p-3">
                <span className="text-primary">
                  <strong>{e.studentName}</strong> · {e.department} · {Math.round(e.grade)}/100 · {e.grade >= PASS_GRADE ? 'Aprobado' : 'No aprobado'} {e.dept ? '' : '(departamento no reconocido)'}
                </span>
                <button type="button" onClick={() => removeEntry(e.code)} aria-label={`Quitar a ${e.studentName}`} className="min-h-11 px-3 rounded-xl border border-border/30 text-primary">
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default Equipo;
