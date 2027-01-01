import qrcode from 'qrcode-generator';

export interface DiplomaData {
  studentName: string;
  department: string;
  /** Nota 0–100. */
  grade: number;
  /** Fecha ISO yyyy-mm-dd. */
  date: string;
  certId: string;
}

export interface SignedDiploma {
  data: DiplomaData;
  /** Código compacto verificable: HE1.<payload>.<firma>.<clavePública>. */
  code: string;
}

const PREFIX = 'HE1';
const KEY_STORAGE = 'hostel-diploma-key-v1';

const toB64Url = (bytes: Uint8Array): string => {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromB64Url = (str: string): Uint8Array<ArrayBuffer> => {
  const b = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
};

const payloadBytes = (d: DiplomaData) =>
  new TextEncoder().encode(
    JSON.stringify({ n: d.studentName, r: d.department, g: Math.round(d.grade), d: d.date, i: d.certId })
  );

/** Par de claves Ed25519 del dispositivo, persistido como JWK en localStorage. */
export async function getDeviceKeyPair(): Promise<{ privateKey: CryptoKey; publicRaw: Uint8Array }> {
  let stored: string | null = null;
  try {
    stored = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY_STORAGE) : null;
  } catch {
    /* localStorage bloqueado (incógnito/WebView): clave efímera */
  }
  if (stored) {
    const { priv, pub } = JSON.parse(stored) as { priv: JsonWebKey; pub: string };
    const privateKey = await crypto.subtle.importKey('jwk', priv, { name: 'Ed25519' }, false, ['sign']);
    return { privateKey, publicRaw: fromB64Url(pub) };
  }
  const pair = (await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify'])) as CryptoKeyPair;
  const publicRaw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const priv = await crypto.subtle.exportKey('jwk', pair.privateKey);
  try {
    localStorage.setItem(KEY_STORAGE, JSON.stringify({ priv, pub: toB64Url(publicRaw) }));
  } catch {
    /* almacenamiento no disponible: clave efímera */
  }
  return { privateKey: pair.privateKey, publicRaw };
}

export async function signDiploma(
  data: DiplomaData,
  keys?: { privateKey: CryptoKey; publicRaw: Uint8Array }
): Promise<SignedDiploma> {
  const { privateKey, publicRaw } = keys ?? (await getDeviceKeyPair());
  const bytes = payloadBytes(data);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'Ed25519' }, privateKey, bytes));
  return { data, code: [PREFIX, toB64Url(bytes), toB64Url(sig), toB64Url(publicRaw)].join('.') };
}

export type VerifyResult =
  | { ok: true; data: DiplomaData; publicKey: string }
  | { ok: false; error: string };

/** Verificación offline: la firma debe coincidir con la clave pública incluida. */
export async function verifyDiplomaCode(code: string): Promise<VerifyResult> {
  try {
    const [prefix, p, s, k] = code.trim().split('.');
    if (prefix !== PREFIX || !p || !s || !k) return { ok: false, error: 'Formato inválido' };
    const bytes = fromB64Url(p);
    const key = await crypto.subtle.importKey('raw', fromB64Url(k), { name: 'Ed25519' }, false, ['verify']);
    const valid = await crypto.subtle.verify({ name: 'Ed25519' }, key, fromB64Url(s), bytes);
    if (!valid) return { ok: false, error: 'Firma inválida' };
    const o = JSON.parse(new TextDecoder().decode(bytes)) as { n: string; r: string; g: number; d: string; i: string };
    return {
      ok: true,
      publicKey: k,
      data: { studentName: o.n, department: o.r, grade: o.g, date: o.d, certId: o.i },
    };
  } catch {
    return { ok: false, error: 'Código no verificable' };
  }
}

/** Matriz QR (true = módulo oscuro). */
export function qrMatrix(text: string): boolean[][] {
  const qr = qrcode(0, 'L');
  qr.addData(text, 'Byte');
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => qr.isDark(r, c)));
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const DIPLOMA_WIDTH = 1600;
export const DIPLOMA_HEIGHT = 1131;

const NAME_MAX_WIDTH = 1300;
const NAME_MAX_SIZE = 88;

/** Tamaño de letra con el que el nombre cabe en una línea (ancho estimado por letra). */
export function nameFontSize(name: string): number {
  const ems = [...name].reduce((sum, char) => sum + (/[\p{Lu}mw@]/u.test(char) ? 0.95 : 0.55), 0);
  return Math.min(NAME_MAX_SIZE, Math.floor(NAME_MAX_WIDTH / Math.max(1, ems)));
}

/** SVG autocontenido (sin recursos externos) del diploma con QR. */
export function buildDiplomaSvg(diploma: SignedDiploma): string {
  const { data, code } = diploma;
  const m = qrMatrix(code);
  const cell = 5;
  const qrSize = m.length * cell;
  const qx = DIPLOMA_WIDTH - qrSize - 110;
  const qy = DIPLOMA_HEIGHT - qrSize - 110;
  let rects = '';
  m.forEach((row, r) =>
    row.forEach((dark, c) => {
      if (dark) rects += `<rect x="${qx + c * cell}" y="${qy + r * cell}" width="${cell}" height="${cell}"/>`;
    })
  );
  const text = (y: number, size: number, fill: string, content: string, extra = '') =>
    `<text x="110" y="${y}" font-family="system-ui, sans-serif" font-size="${size}" fill="${fill}" ${extra}>${content}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${DIPLOMA_WIDTH}" height="${DIPLOMA_HEIGHT}" viewBox="0 0 ${DIPLOMA_WIDTH} ${DIPLOMA_HEIGHT}" role="img" aria-label="Diploma de práctica de ${esc(data.studentName)}">
<rect width="100%" height="100%" fill="#ffffff"/>
<rect width="100%" height="28" fill="#10b981"/>
${text(160, 34, '#047857', 'HostelEnglish', 'font-weight="bold"')}
${text(260, 84, '#0f172a', 'Diploma de práctica', 'font-weight="bold"')}
${text(440, nameFontSize(data.studentName), '#0f172a', esc(data.studentName))}
${text(520, 34, '#334155', 'ha aprobado el examen de práctica de')}
${text(590, 50, '#0f172a', esc(data.department), 'font-weight="bold"')}
${text(800, 120, '#047857', `${Math.round(data.grade)}/100`, 'font-weight="bold"')}
${text(960, 30, '#334155', `Fecha: ${esc(data.date)}`)}
${text(1010, 30, '#334155', 'Test de práctica sin validez oficial')}
<text x="${qx + qrSize / 2}" y="${qy - 18}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="22" fill="#334155">Código para tu encargado</text>
<g fill="#000">${rects}</g>
</svg>`;
}

/** Rasteriza el SVG a PNG (alta resolución, `scale`× el tamaño base). */
export async function diplomaToPngBlob(svg: string, scale = 2): Promise<Blob> {
  const img = new Image();
  await new Promise<void>((res, rej) => {
    img.onload = () => res();
    img.onerror = () => rej(new Error('No se pudo renderizar el diploma'));
    // data: y no blob:, porque la CSP de index.html solo permite `img-src 'self' data:`.
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
  const canvas = document.createElement('canvas');
  canvas.width = DIPLOMA_WIDTH * scale;
  canvas.height = DIPLOMA_HEIGHT * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas no disponible');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error('Exportación PNG fallida'))), 'image/png')
  );
}

/** Cede el hilo principal para que el navegador pinte (spinner) antes de trabajo pesado. */
export function yieldToMain(): Promise<void> {
  return new Promise((res) => {
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => setTimeout(res, 0));
    else setTimeout(res, 0);
  });
}

export function canShareFile(file: File): boolean {
  try {
    return (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    );
  } catch {
    return false;
  }
}

/** Descarga vía <a download> insertado en el DOM (necesario en WebKit/Firefox móvil). */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 4000);
}

export type DeliveryResult = 'shared' | 'downloaded' | 'cancelled';

/** Web Share API con archivos si existe; si no (o falla), enlace de descarga. */
export async function shareOrDownloadBlob(
  blob: Blob,
  filename: string,
  title = 'Diploma Hostel English'
): Promise<DeliveryResult> {
  const file = new File([blob], filename, { type: blob.type || 'image/png' });
  if (canShareFile(file)) {
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
      /* NotAllowedError u otro: caer a descarga */
    }
  }
  downloadBlob(blob, filename);
  return 'downloaded';
}

/** Abre la ventana de impresión (debe invocarse dentro del gesto del usuario). */
export function openPrintWindow(): Window | null {
  try {
    return window.open('', '_blank');
  } catch {
    return null;
  }
}

/** PDF (para impresión) vía ventana de impresión del navegador, sin dependencias. */
export function printDiplomaAsPdf(svg: string, target?: Window | null): boolean {
  const w = target ?? openPrintWindow();
  if (!w) return false;
  w.document.write(
    `<!doctype html><title>Diploma</title><style>@page{size:A4 landscape;margin:0}body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${svg}`
  );
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 250);
  return true;
}
