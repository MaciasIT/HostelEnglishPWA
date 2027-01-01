import { isAllergenScenario } from './allergenSafety';

/** Quién hace de cliente: el guion (en el dispositivo) o la IA (en internet). */
export type RoleplayMode = 'script' | 'ai';

const STORAGE_KEY = 'hostel-roleplay-mode';

/** Por defecto, guion: nada sale del dispositivo hasta que el alumno elige IA. */
export function readRoleplayMode(): RoleplayMode {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'ai' ? 'ai' : 'script';
  } catch {
    return 'script';
  }
}

export function saveRoleplayMode(mode: RoleplayMode): void {
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Sin almacenamiento, la elección vale solo para esta visita.
  }
}

const ALLERGY_SCRIPTS: readonly string[] = ['restaurant', 'tapas_allergens', 'twist:sudden_allergy'];

export function isAllergyScript(scriptKey: string): boolean {
  return isAllergenScenario(scriptKey) || ALLERGY_SCRIPTS.includes(scriptKey);
}

/** Con alergias no se improvisa: una IA podría dar por bueno un consejo peligroso. */
export function canUseAi(scriptKey: string): boolean {
  return !isAllergyScript(scriptKey);
}
