import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import Frases from './Frases';
import { useAppStore, type AppState } from '@/store/useAppStore';
import { MemoryRouter } from 'react-router';

// Mock a parte del store para evitar warnings de Zustand
vi.mock('@/store/useAppStore');
vi.mock('@/utils/shuffle', () => ({
  shuffle: vi.fn((arr) => arr),
}));

const mockFrases = [
  { id: '1', es: 'Hola', en: 'Hello', categoria: 'Saludos' },
  { id: '2', es: 'Adiós', en: 'Goodbye', categoria: 'Saludos' },
  { id: '3', es: 'Gracias', en: 'Thank you', categoria: 'General' },
];

const mockState = {
  frases: mockFrases,
  loadFrases: vi.fn(),
  progress: {},
  advancePhraseProgress: vi.fn(),
  reviewPhrase: vi.fn(),
  categories: ['Saludos', 'General'],
  activePhraseSet: mockFrases, // Simula una sesión activa
  setActivePhraseSet: vi.fn(),
  prefs: {
    targetLanguage: 'en',
    phraseSettings: {
      voiceURI: 'mock-voice',
      rate: 1,
      pitch: 1,
    },
  },
  setPhraseSetting: vi.fn(),
};

// --- Helper para renderizar con estado inicial ---
const renderFrasesComponent = (initialState: typeof mockState = mockState) => {
  vi.mocked(useAppStore).mockImplementation((selector?: (state: AppState) => unknown) => {
    if (selector) {
      return selector(initialState as unknown as AppState);
    }
    return initialState;
  });

  render(
    <MemoryRouter>
      <Frases />
    </MemoryRouter>
  );
};

describe('Frases Page', () => {

  afterEach(() => {
    cleanup(); // Limpia el DOM de JSDOM
    vi.clearAllMocks(); // Resetea los mocks de Vitest
  });

  it('debería renderizar la primera frase al empezar una sesión', () => {
    renderFrasesComponent();
    fireEvent.click(screen.getByText(/Empezar Ahora/i));
    fireEvent.click(screen.getByText('Todas'));

    expect(screen.getByText(/"Hola"/i)).toBeInTheDocument();
  });

  it('debería mostrar la siguiente frase al hacer clic en el botón de siguiente', () => {
    renderFrasesComponent();
    fireEvent.click(screen.getByText(/Empezar Ahora/i));
    fireEvent.click(screen.getByText('Todas'));

    const nextButton = screen.getByLabelText('Siguiente frase');
    fireEvent.click(nextButton);

    expect(screen.getByText(/"Adiós"/i)).toBeInTheDocument();
  });

  it('debería mostrar la frase anterior al hacer clic en el botón de anterior', () => {
    renderFrasesComponent();
    fireEvent.click(screen.getByText(/Empezar Ahora/i));
    fireEvent.click(screen.getByText('Todas'));

    const nextButton = screen.getByLabelText('Siguiente frase');
    fireEvent.click(nextButton); // Vamos a la segunda frase

    const prevButton = screen.getByLabelText('Frase anterior');
    fireEvent.click(prevButton); // Volvemos a la primera

    expect(screen.getByText(/"Hola"/i)).toBeInTheDocument();
  });

  it('debería el carrusel ser circular y pasar de la última a la primera frase', () => {
    renderFrasesComponent();
    fireEvent.click(screen.getByText(/Empezar Ahora/i));
    fireEvent.click(screen.getByText('Todas'));

    const nextButton = screen.getByLabelText('Siguiente frase');
    fireEvent.click(nextButton); // -> 2
    fireEvent.click(nextButton); // -> 3
    fireEvent.click(nextButton); // -> 1 (debería volver al inicio)

    expect(screen.getByText(/"Hola"/i)).toBeInTheDocument();
  });

  it('debería expandir y colapsar los ajustes de voz', () => {
    // Para este test, la sesión no debe estar activa al inicio
    const initialStateWithoutActiveSession = {
      ...mockState,
      activePhraseSet: [], // Sin sesión activa
    };
    renderFrasesComponent(initialStateWithoutActiveSession);
    fireEvent.click(screen.getByText(/Empezar Ahora/i));

    const voiceSettingsButton = screen.getByRole('button', { name: /Ajustes de Voz/i });
    // Inicialmente, el sheet no es visible
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Al hacer clic, se abre el bottom sheet
    fireEvent.click(voiceSettingsButton);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /1\.0x/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Probar voz/i })).toBeInTheDocument();

    // Al cerrar, desaparece
    fireEvent.click(screen.getByRole('button', { name: /Cerrar ajustes de voz/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});