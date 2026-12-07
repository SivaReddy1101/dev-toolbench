import { afterEach, describe, expect, it, vi } from 'vitest';
import { BackendUnavailableError, callBackend, isWebBuild } from './backend';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('backend client', () => {
  it('never contacts the local helper in the website build', async () => {
    vi.stubEnv('VITE_TARGET', 'web');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    expect(isWebBuild()).toBe(true);
    await expect(callBackend('/api/health')).rejects.toBeInstanceOf(BackendUnavailableError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('calls the helper in the desktop build and reports when it is not running', async () => {
    vi.stubEnv('VITE_TARGET', '');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    expect(isWebBuild()).toBe(false);
    await expect(callBackend('/api/health')).rejects.toBeInstanceOf(BackendUnavailableError);
  });
});
