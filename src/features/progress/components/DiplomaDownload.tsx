import { useRef, useState } from 'react';
import {
  buildDiplomaSvg,
  diplomaToPngBlob,
  openPrintWindow,
  printDiplomaAsPdf,
  shareOrDownloadBlob,
  signDiploma,
  yieldToMain,
  type DiplomaData,
} from '../lib/diploma';

const BUTTON = 'min-h-11 px-4 py-3 rounded-2xl font-black text-sm inline-flex items-center justify-center disabled:opacity-60';

type Kind = 'png' | 'pdf';

export default function DiplomaDownload({ data }: { data: DiplomaData }) {
  const [busy, setBusy] = useState<Kind | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const lock = useRef(false);

  const run = async (kind: Kind) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(kind);
    setError(null);
    setInfo(null);
    // La ventana se abre dentro del gesto del usuario para evitar el bloqueo de popups móviles.
    const win = kind === 'pdf' ? openPrintWindow() : null;
    try {
      await yieldToMain(); // permite pintar el estado "Generando diploma..."
      const signed = await signDiploma(data);
      await yieldToMain();
      const svg = buildDiplomaSvg(signed); // cálculo del QR
      await yieldToMain();
      if (kind === 'png' || !win) {
        const blob = await diplomaToPngBlob(svg, 2);
        const res = await shareOrDownloadBlob(blob, `diploma-${data.certId}.png`);
        if (kind === 'pdf') setInfo('Tu navegador bloqueó la ventana de impresión; se ha guardado el diploma como PNG.');
        else if (res === 'downloaded') setInfo('Diploma descargado.');
      } else {
        printDiplomaAsPdf(svg, win);
      }
    } catch {
      win?.close();
      setError('Este navegador no ha podido crear el diploma. Actualízalo e inténtalo de nuevo.');
    } finally {
      lock.current = false;
      setBusy(null);
    }
  };

  const copyCode = async () => {
    setError(null);
    setInfo(null);
    try {
      await navigator.clipboard.writeText((await signDiploma(data)).code);
      setInfo('Código copiado. Tu encargado lo puede pegar en Equipo.');
    } catch {
      setError('No se pudo copiar el código.');
    }
  };

  const label = (kind: Kind, text: string) => (busy === kind ? 'Generando diploma...' : text);

  return (
    <div className="flex flex-col gap-2">
      <div className="grid gap-2 sm:grid-cols-3" aria-busy={busy !== null}>
        <button type="button" disabled={busy !== null} onClick={() => run('png')} className={`${BUTTON} bg-accent text-on-accent`}>
          {label('png', 'Descargar diploma')}
        </button>
        <button type="button" disabled={busy !== null} onClick={() => run('pdf')} className={`${BUTTON} border-2 border-accent text-primary`}>
          {label('pdf', 'Imprimir / PDF')}
        </button>
        <button type="button" disabled={busy !== null} onClick={copyCode} className={`${BUTTON} border-2 border-accent text-primary`}>
          Copiar código
        </button>
      </div>
      <p role="status" aria-live="polite" className="text-sm text-secondary">{info}</p>
      {error && <p role="alert" className="text-sm text-error-text">{error}</p>}
    </div>
  );
}
