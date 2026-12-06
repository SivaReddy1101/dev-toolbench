/** The optional local helper (FastAPI). Set VITE_BACKEND_URL at build time to point elsewhere. */
export const BACKEND_URL: string = import.meta.env.VITE_BACKEND_URL ?? 'http://127.0.0.1:8001';

/** Thrown when the desktop helper is not running, so a tool can fall back to doing the job in the browser. */
export class BackendUnavailableError extends Error {}

export async function callBackend<T>(path: string, body?: unknown): Promise<T> {
  try {
    const res = await fetch(`${BACKEND_URL}${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const detail = typeof data?.detail === 'string' ? data.detail : `Backend error (${res.status})`;
      throw new Error(detail);
    }
    return data as T;
  } catch (err) {
    if (err instanceof TypeError) {
      throw new BackendUnavailableError(
        `This part needs the Dev Toolbench desktop helper (${BACKEND_URL}), which is not running. It is included in the desktop app; on the website, network checks, saving the hosts file and raw printing (except through Zebra Browser Print) are not available.`,
      );
    }
    throw err;
  }
}
