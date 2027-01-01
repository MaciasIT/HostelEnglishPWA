import { AppStateSchema, AppStateV1, ReviewItemSchema, type ReviewItems } from '../models/schemas';

const initialState: AppStateV1 = {
  version: 1,
  progress: {},
  reviewItems: {},
  prefs: {
    targetLanguage: 'en',
    theme: 'light',
    audioSpeed: 1,
    conversationSettings: {},
    phraseSettings: {
      voiceURI: '',
      rate: 1,
      pitch: 1,
    },
    preferredRole: 'bar',
    studentName: '',
  },
  dailyActivity: {},
  examHistory: [],
  achievements: [],
  certifications: [],
};

/** Conserva las fichas válidas: una rota no debe borrar el resto. */
function rescueReviewItems(raw: unknown): ReviewItems {
  const rescued: ReviewItems = {};
  for (const [id, value] of Object.entries((raw ?? {}) as Record<string, unknown>)) {
    const parsed = ReviewItemSchema.safeParse(value);
    if (parsed.success) rescued[id] = parsed.data;
  }
  return rescued;
}

export class DataValidator {
  /**
   * Validates data with Zod and applies Soft Reset if it's partially broken.
   */
  static validateAndRepair(data: unknown): AppStateV1 {
    try {
      // Intento de validación profunda 
      return AppStateSchema.parse(data);
    } catch (e) {
      console.warn("⚠️ Error de validación Zod detectado. Intentando reparación (Soft Reset)...", e);
      
      const result = { ...initialState };
      const raw = (data ?? {}) as Record<string, unknown>;

      // Rescatar progreso si es válido
      try {
        result.progress = AppStateSchema.shape.progress.parse(raw.progress);
      } catch { console.warn("Omitiendo progreso corrupto"); }

      result.reviewItems = rescueReviewItems(raw.reviewItems);

      // Rescatar preferencias si son válidas
      try {
        result.prefs = AppStateSchema.shape.prefs.parse(raw.prefs);
      } catch { console.warn("Omitiendo preferencias corruptas"); }

      // Rescatar historial de exámenes si es válido
      try {
        result.examHistory = AppStateSchema.shape.examHistory.parse(raw.examHistory);
      } catch { console.warn("Omitiendo historial corrupto"); }

      // Rescatar actividad diaria si es válida
      try {
        result.dailyActivity = AppStateSchema.shape.dailyActivity.parse(raw.dailyActivity);
      } catch { console.warn("Omitiendo actividad diaria corrupta"); }

      // Rescatar logros si son válidos
      try {
        result.achievements = AppStateSchema.shape.achievements.parse(raw.achievements);
      } catch { console.warn("Omitiendo logros corruptos"); }

      // Rescatar certificaciones si son válidas
      try {
        result.certifications = AppStateSchema.shape.certifications.parse(raw.certifications);
      } catch { console.warn("Omitiendo certificaciones corruptas"); }

      return result;
    }
  }
}
