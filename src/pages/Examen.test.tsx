import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Examen from './Examen';
import { useAppStore, type AppState } from '@/store/useAppStore';
import { HashRouter } from 'react-router';

// Mock the store
vi.mock('@/store/useAppStore', () => ({
    useAppStore: vi.fn(),
    useShallow: (fn: unknown) => fn,
}));

const mockFrases = [
    { id: '1', es: 'Hola', en: 'Hello', categoria: 'Saludos' },
    { id: '2', es: 'Adiós', en: 'Goodbye', categoria: 'Saludos' },
    { id: '3', es: 'Por favor', en: 'Please', categoria: 'Cortesía' },
    { id: '4', es: 'Gracias', en: 'Thank you', categoria: 'Cortesía' },
];

describe('Examen Module', () => {
    beforeEach(() => {
        const mockStore = {
            frases: mockFrases,
            frasesLoaded: true,
            loadFrases: vi.fn(),
            advancePhraseProgress: vi.fn(),
  reviewPhrase: vi.fn(),
            recordExamResult: vi.fn(),
            recordCertification: vi.fn(),
            setPreferredRole: vi.fn(),
            setStudentName: vi.fn(),
            progress: {},
            prefs: {
                preferredRole: 'bar',
                studentName: '',
                
                targetLanguage: 'en',
                phraseSettings: { rate: 1, pitch: 1, voiceURI: '' } 
            }
        };
        
        // Handle both direct call and selector call
        vi.mocked(useAppStore).mockImplementation((selector?: (state: AppState) => unknown) => {
            return selector ? selector(mockStore as unknown as AppState) : mockStore;
        });
    });

    it('renders the welcome screen initially', () => {
        render(
            <HashRouter>
                <Examen />
            </HashRouter>
        );
        expect(screen.getByText(/Módulo de Examen/i)).toBeDefined();
        expect(screen.getByText(/Empezar Ahora/i)).toBeDefined();
    });

    it('shows exam setup after clicking start', async () => {
        render(
            <HashRouter>
                <Examen />
            </HashRouter>
        );
        fireEvent.click(screen.getByText(/Empezar Ahora/i));
        
        // Wait for components to appear after animation/mount
        // findByText fails if there are multiple matches, so we use findAllByText
        const elements = await screen.findAllByText(/Evaluación/i);
        expect(elements.length).toBeGreaterThan(0);
        expect(await screen.findByText(/Examen Global/i)).toBeDefined();
    });

    it('starts the exam and shows the first question', async () => {
        render(
            <HashRouter>
                <Examen />
            </HashRouter>
        );
        fireEvent.click(screen.getByText(/Empezar Ahora/i));
        
        const startBtn = await screen.findByText(/(Comenzar Examen|Iniciar Certificación)/i);
        fireEvent.click(startBtn);

        // Should show a question index footer text
        expect(await screen.findByText(/Pregunta #1/i)).toBeDefined();
    });

    it('las opciones no se mueven al responder', async () => {
        render(
            <HashRouter>
                <Examen />
            </HashRouter>
        );
        fireEvent.click(screen.getByText(/Empezar Ahora/i));
        fireEvent.click(await screen.findByText(/Iniciar Certificación/i));
        await screen.findByText(/Pregunta #1/i);
        const texts = () =>
            screen.getAllByRole('button', { name: /^Opción \d/ }).map((b) => b.textContent);
        const before = texts();
        expect(before).toHaveLength(4);
        fireEvent.click(screen.getAllByRole('button', { name: /^Opción \d/ })[0]);
        expect(texts()).toEqual(before);
    });
});
