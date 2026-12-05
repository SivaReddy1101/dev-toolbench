export const BACKEND_URL = 'http://127.0.0.1:8001';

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
      throw new Error(
        'Local Python backend is not running on http://127.0.0.1:8001. Start it with the dev launcher to use network and XSD/XSLT tools.',
      );
    }
    throw err;
  }
}
