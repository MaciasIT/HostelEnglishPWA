import { get, set } from './index';
import { migrateFromProgress, type ReviewItem } from '@/services/fsrsScheduler';

/** Estado persistido sin validar (legacy). */
export type LegacyState = Record<string, unknown>;
export type MigratedState = Record<string, unknown> & {
  progress: Record<string, number>;
  reviewItems: Record<string, ReviewItem>;
  version: number;
};

export class DataMigrator {
  /**
   * Transforms legacy data to V1 format.
   * - Normalizes progress keys to strings.
   * - Injects version: 1.
   * - Migrates progress levels to FSRS reviewItems.
   */
  static migrate(data: LegacyState): MigratedState {
    if (!data) throw new Error('DataMigrator.migrate: estado vacío o nulo');

    // Normalización de progreso (IDs de número a string)
    const normalizedProgress: Record<string, number> = {};
    if (data.progress) {
      Object.entries(data.progress as Record<string, unknown>).forEach(([key, value]) => {
        normalizedProgress[String(key)] = value as number;
      });
    }

    // Migración a FSRS reviewItems
    const reviewItems: Record<string, ReviewItem> = {};
    for (const [phraseId, level] of Object.entries(normalizedProgress)) {
      reviewItems[phraseId] = migrateFromProgress(phraseId, level as number);
    }

    return {
      ...data,
      progress: normalizedProgress,
      reviewItems,
      version: 1,
    };
  }

  /**
   * Creates a backup in a separate key only if it doesn't already exist.
   */
  static async ensureBackup(data: unknown): Promise<void> {
    if (!data) return;
    
    const existingBackup = await get('appState_legacy_backup');
    if (!existingBackup) {
      console.log('📦 Creando backup de seguridad (Snapshot Legacy)...');
      await set('appState_legacy_backup', data);
    } else {
      console.log('ℹ️ Backup existente detectado. Omitiendo sobrescritura.');
    }
  }
}
