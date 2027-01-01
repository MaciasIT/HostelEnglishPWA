import { useEffect, type RefObject } from 'react';
import { MAIN_CONTENT_ID } from '@/components/SkipToContent';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])';

/** Con Tab, el foco da la vuelta dentro de la ventana en vez de salir a la página tapada. */
function keepFocusInside(event: KeyboardEvent, dialog: HTMLElement) {
  if (event.key !== 'Tab') return;
  const items = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)];
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  const leaving = event.shiftKey ? active === first || active === dialog : active === last;
  if (!leaving && dialog.contains(active)) return;
  event.preventDefault();
  (event.shiftKey ? last : first)?.focus();
}

/**
 * Foco de una ventana modal: entra al abrirse, no sale mientras está abierta y,
 * al cerrarse, vuelve a quien la abrió o, si no hay nadie, al contenido.
 */
export function useDialogFocus(ref: RefObject<HTMLElement | null>, open: boolean) {
  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    const opener = document.activeElement;
    dialog.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => keepFocusInside(event, dialog);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      const canReturn = opener instanceof HTMLElement && opener !== document.body && opener.isConnected;
      const target = canReturn ? opener : document.getElementById(MAIN_CONTENT_ID);
      target?.focus({ preventScroll: true });
    };
  }, [ref, open]);
}
