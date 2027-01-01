import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('voz vasca del dispositivo', () => {
  const store = new Map<string, Response>();
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.resetModules();
    store.clear();
    fetchMock.mockReset().mockImplementation(async () => new Response(new Uint8Array([1, 2, 3])));
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('Worker', class {});
    vi.stubGlobal('caches', {
      open: async () => ({ match: async (k: string) => store.get(k)?.clone(), put: async (k: string, r: Response) => void store.set(k, r) }),
      delete: async () => store.clear(),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('comprobar si está descargada no descarga nada', async () => {
    const { isBasqueVoiceInstalled, readVoiceFile } = await import('./voiceStore');
    expect(await isBasqueVoiceInstalled()).toBe(false);
    await expect(readVoiceFile('model')).rejects.toThrow(/no está descargada/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rechaza un modelo que no coincide con el esperado', async () => {
    const { installBasqueVoice, isBasqueVoiceInstalled } = await import('./voiceStore');
    await expect(installBasqueVoice(vi.fn())).rejects.toThrow(/no es el esperado/);
    expect(await isBasqueVoiceInstalled()).toBe(false);
  });

  it('borrarla la deja como no descargada', async () => {
    const { piperModelUrl, PIPER_VOICES } = await import('./piperVoices');
    store.set(piperModelUrl(PIPER_VOICES['eu_ES-antton-medium']), new Response('x'));
    const { isBasqueVoiceInstalled, removeBasqueVoice } = await import('./voiceStore');
    expect(await isBasqueVoiceInstalled()).toBe(true);
    await removeBasqueVoice();
    expect(await isBasqueVoiceInstalled()).toBe(false);
  });

  it('usa los mismos ficheros que el manifiesto', async () => {
    const manifest = (await import('../../../../public/models/piper/manifest.json')).default;
    const { PIPER_VOICES, piperModelUrl } = await import('./piperVoices');
    for (const v of Object.values(PIPER_VOICES)) {
      const { onnx } = manifest.voices[v.id].files;
      expect([piperModelUrl(v), v.modelBytes, v.modelSha256]).toEqual([`${manifest.baseUrl}/${onnx.path}`, onnx.bytes, onnx.sha256]);
    }
  });
});
