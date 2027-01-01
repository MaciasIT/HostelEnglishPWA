import { vi, expect, describe, it, beforeEach, beforeAll } from 'vitest';
import { render } from '@testing-library/react';
import Frases from './Frases';
import { MemoryRouter } from 'react-router';

// Mock completo de idb para evitar errores de indexedDB en tests
vi.mock('idb', () => ({
  openDB: vi.fn(() => Promise.resolve({
    put: vi.fn(),
    get: vi.fn(),
    delete: vi.fn(),
    objectStoreNames: { contains: vi.fn(() => true) },
    createObjectStore: vi.fn(),
    close: vi.fn(),
    addEventListener: vi.fn(),
  })),
}));

(globalThis as unknown as Record<string, unknown>).SpeechSynthesisUtterance = function (text: string) {
  this.text = text;
  this.lang = '';
  this.rate = 1;
  this.pitch = 1;
  this.voice = null;
  this.onend = null;
  this.onerror = null;
};

(globalThis as unknown as Record<string, unknown>).speechSynthesis = {
  speak: vi.fn(),
  cancel: vi.fn(),
  getVoices: () => [{ voiceURI: 'test', name: 'Test', lang: 'en-US' }],
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
};

// Mock fetch para evitar errores de carga de JSON
beforeAll(() => {
  (globalThis as unknown as Record<string, unknown>).fetch = vi.fn(() => Promise.resolve({
    ok: true,
    json: () => Promise.resolve([]),
  }));

  // Mock indexedDB y constructores requeridos por idb
  (globalThis as unknown as Record<string, unknown>).indexedDB = {
    open: vi.fn(() => ({
      addEventListener: vi.fn(),
      result: {},
      onsuccess: null,
      onerror: null,
      onupgradeneeded: null,
    })),
    deleteDatabase: vi.fn(),
  };
  (globalThis as unknown as Record<string, unknown>).IDBRequest = function () { };
  (globalThis as unknown as Record<string, unknown>).IDBDatabase = function () { };
  (globalThis as unknown as Record<string, unknown>).IDBObjectStore = function () { };
  (globalThis as unknown as Record<string, unknown>).IDBTransaction = function () { };
  (globalThis as unknown as Record<string, unknown>).IDBCursor = function () { };
  (globalThis as unknown as Record<string, unknown>).IDBIndex = function () { };
  (globalThis as unknown as Record<string, unknown>).IDBKeyRange = {
    only: vi.fn(),
    bound: vi.fn(),
    lowerBound: vi.fn(),
    upperBound: vi.fn(),
  };
});

describe('Frases - Playback Cancellation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('cancels playback on unmount', () => {
    const { unmount } = render(
      <MemoryRouter>
        <Frases />
      </MemoryRouter>
    );
    unmount();
    expect(globalThis.speechSynthesis.cancel).toHaveBeenCalled();
  });
});
