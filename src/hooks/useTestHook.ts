import { useState } from 'react';

export function useTestHook({ value = 0 }: { value?: number }) {
  const [state, setState] = useState(value);
  const [syncedValue, setSyncedValue] = useState(value);
  // Sincroniza con la prop al cambiar (ajuste de estado durante el render).
  if (syncedValue !== value) {
    setSyncedValue(value);
    setState(value);
  }
  return { state, setState };
}
