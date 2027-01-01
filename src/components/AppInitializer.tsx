import { useEffect, useState, useCallback, ReactNode } from 'react';
import InstallPWAButton from './InstallPWAButton';
import { useAppStore } from '@/store/useAppStore';
import { HydrationProvider } from '@/contexts/HydrationContext';
import { initSentry } from '@/monitoring/sentry';
import { initSync } from '@/services/syncService';
import { initBadgeService } from '@/services/badgeService';

const HYDRATION_TIMEOUT_MS = 2500;

const AppInitializer = ({ children }: { children: ReactNode }) => {
    const [hasHydrated, setHasHydrated] = useState(() => useAppStore.persist.hasHydrated());
    const { frasesLoaded, conversationsLoaded, initializeCategories, loadFrases, loadConversations } = useAppStore();

    const finish = useCallback(() => {
        setHasHydrated(true);
    }, []);

    useEffect(() => {
        // Ocultar splash inline en el primer frame montado
        const splash = document.getElementById('splash');
        if (splash) {
          splash.classList.add('hidden');
          // Mientras se desvanece, el tabulador no debe entrar en sus botones.
          splash.inert = true;
          // Eliminar del DOM tras la transición para liberar recursos
          setTimeout(() => splash.remove(), 400);
        }
    }, []);

    useEffect(() => {
        // Hasta enero de 2027 la voz vasca (63 MB) se guardaba dos veces: esta es la copia que sobra.
        if (typeof caches !== 'undefined') void caches.delete('hostel-ai-models').catch(() => undefined);
    }, []);

    useEffect(() => {
        const unsub = useAppStore.persist.onFinishHydration(() => {
            finish();
        });

        const timeout = setTimeout(() => {
            if (!hasHydrated) {
                console.warn('[AppInitializer] Hydration tardó demasiado, continuando sin bloqueo.');
                finish();
            }
        }, HYDRATION_TIMEOUT_MS);

        // Los servicios auxiliares nunca deben impedir el arranque.
        for (const init of [initSentry, initSync]) {
            try {
                init();
            } catch (err) {
                console.warn('[AppInitializer] Fallo en inicialización auxiliar:', err);
            }
        }

        return () => {
            unsub();
            clearTimeout(timeout);
        };
    }, [finish, hasHydrated]);

    useEffect(() => {
        if (!hasHydrated) return undefined;
        try {
            return initBadgeService();
        } catch (err) {
            console.warn('[AppInitializer] Badge API no disponible:', err);
            return undefined;
        }
    }, [hasHydrated]);

    useEffect(() => {
        if (!hasHydrated) return;

        if (!frasesLoaded) {
            loadFrases();
        }
        if (!conversationsLoaded) {
            loadConversations();
        }
    }, [hasHydrated, frasesLoaded, conversationsLoaded, loadFrases, loadConversations]);

    useEffect(() => {
        if (hasHydrated && frasesLoaded && conversationsLoaded) {
            initializeCategories();
        }
    }, [hasHydrated, frasesLoaded, conversationsLoaded, initializeCategories]);

    return (
        <HydrationProvider isHydrating={!hasHydrated}>
            {children}
            <InstallPWAButton />
        </HydrationProvider>
    );
};

export default AppInitializer;
