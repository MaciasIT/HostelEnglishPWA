import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Mock } from 'vitest';

type PersistMock = {
  onFinishHydration: Mock;
  hasHydrated: Mock;
  clearStorage: Mock;
};

const { mockUseAppStore, mockBaseState } = vi.hoisted(() => {
  const baseState: Record<string, unknown> = {
    frasesLoaded: false,
    conversationsLoaded: false,
    initializeCategories: vi.fn(),
    loadFrases: vi.fn(),
    loadConversations: vi.fn(),
    prefs: { targetLanguage: 'en' },
  };

  const persist = {
    onFinishHydration: vi.fn(() => vi.fn()),
    hasHydrated: vi.fn(() => false),
    clearStorage: vi.fn(() => Promise.resolve()),
  };

  const useAppStore = vi.fn((selector?: (state: Record<string, unknown>) => unknown) => {
    if (typeof selector === 'function') return selector(baseState);
    return baseState;
  });
  Object.assign(useAppStore, { persist });

  return { mockUseAppStore: useAppStore, mockBaseState: baseState };
});

vi.mock('@/monitoring/sentry', () => ({
  initSentry: vi.fn(),
}));

vi.mock('@/services/syncService', () => ({
  initSync: vi.fn(),
}));

vi.mock('./InstallPWAButton', () => ({
  __esModule: true,
  default: () => <div data-testid="install-pwa">Install</div>,
}));

vi.mock('@/store/useAppStore', () => ({
  useAppStore: mockUseAppStore,
}));

import { render, screen, act } from '@testing-library/react';
import AppInitializer from './AppInitializer';

describe('<AppInitializer />', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    document.getElementById('splash')?.remove();

    // Resetear estado base
    mockBaseState.frasesLoaded = false;
    mockBaseState.conversationsLoaded = false;
    mockBaseState.loadFrases = vi.fn();
    mockBaseState.loadConversations = vi.fn();
    mockBaseState.initializeCategories = vi.fn();

    // Resetear persist mocks
    const persist = (mockUseAppStore as unknown as { persist: PersistMock }).persist;
    persist.hasHydrated.mockReturnValue(false);
    persist.onFinishHydration.mockReturnValue(() => vi.fn());
  });

  it('al retirar la pantalla de carga, el tabulador ya no entra en ella', () => {
    const splash = document.createElement('div');
    splash.id = 'splash';
    document.body.append(splash);
    render(<AppInitializer>Contenido</AppInitializer>);
    expect(splash.inert).toBe(true);
  });

  it('borra la copia repetida de la voz vasca y no toca la buena', () => {
    const remove = vi.fn(() => Promise.resolve(true));
    vi.stubGlobal('caches', { delete: remove });
    render(<AppInitializer>Contenido</AppInitializer>);
    expect(remove.mock.calls).toEqual([['hostel-ai-models']]);
    vi.unstubAllGlobals();
  });

  it('debería renderizar los hijos aunque no haya hidratado', () => {
    render(
      <AppInitializer>
        <div data-testid="app-shell">App Shell</div>
      </AppInitializer>
    );

    expect(screen.getByTestId('app-shell')).toBeInTheDocument();
  });

  it('debería marcar como hidratado cuando el store ya está hidratado', () => {
    (mockUseAppStore as unknown as { persist: PersistMock }).persist.hasHydrated.mockReturnValue(true);

    render(
      <AppInitializer>
        <div data-testid="app-shell">App Shell</div>
      </AppInitializer>
    );

    expect(screen.queryByText('Sincronizando')).not.toBeInTheDocument();
    expect(screen.getByTestId('install-pwa')).toBeInTheDocument();
  });

  it('debería hidratar automáticamente tras el timeout si el store no responde', async () => {
    render(
      <AppInitializer>
        <div data-testid="app-shell">App Shell</div>
      </AppInitializer>
    );

    expect(screen.getByTestId('app-shell')).toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(2500);
    });

    expect(screen.getByTestId('app-shell')).toBeInTheDocument();
  });

  it('no pide permiso de notificaciones al arrancar', () => {
    const requestPermission = vi.fn(() => Promise.resolve('denied'));
    vi.stubGlobal('Notification', Object.assign(vi.fn(), { permission: 'default', requestPermission }));
    render(<AppInitializer><div /></AppInitializer>);
    expect(requestPermission).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('debería cargar frases y conversaciones tras hidratar', () => {
    (mockUseAppStore as unknown as { persist: PersistMock }).persist.hasHydrated.mockReturnValue(true);
    mockBaseState.frasesLoaded = false;
    mockBaseState.conversationsLoaded = false;

    render(
      <AppInitializer>
        <div data-testid="app-shell">App Shell</div>
      </AppInitializer>
    );

    expect(mockBaseState.loadFrases).toHaveBeenCalled();
    expect(mockBaseState.loadConversations).toHaveBeenCalled();
  });
});
