/**
 * Zebra Browser Print: Zebra's free program that a web page can talk to on this computer
 * (http://localhost:9100, or https://localhost:9101), so labels can be sent to Zebra printers
 * (USB, network or Bluetooth) straight from the website. The first time, Browser Print asks the
 * user to allow this site.
 */

export interface ZebraDevice {
  name: string;
  uid: string;
  connection: string;
  deviceType: string;
  provider?: string;
  manufacturer?: string;
  version?: number;
}

export class BrowserPrintUnavailableError extends Error {}

const BASES = ['http://localhost:9100/', 'https://localhost:9101/'];
let workingBase: string | null = null;

/** Plain-text requests, like Zebra's own library, so the browser sends them without a pre-check. */
async function call(path: string, init: RequestInit = {}, timeoutMs = 20000): Promise<Response> {
  const bases = workingBase ? [workingBase] : BASES;
  let lastError: unknown = null;
  for (const base of bases) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(base + path, {
        ...init,
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        signal: ctrl.signal,
      });
      workingBase = base;
      return res;
    } catch (e) {
      lastError = e;
    } finally {
      clearTimeout(timer);
    }
  }
  workingBase = null;
  const timedOut = lastError instanceof DOMException && lastError.name === 'AbortError';
  throw new BrowserPrintUnavailableError(
    timedOut
      ? 'Zebra Browser Print did not answer. If it is asking whether to allow this site, click Yes and try again.'
      : 'Zebra Browser Print is not running on this computer. It is a free program from Zebra: install it, start it, and allow this site when it asks.',
  );
}

/** Printers Browser Print knows about (USB, network and Bluetooth Zebra printers). */
export async function listZebraPrinters(): Promise<ZebraDevice[]> {
  const res = await call('available');
  const data = (await res.json().catch(() => ({}))) as { printer?: ZebraDevice[] };
  return (data.printer ?? []).filter((d) => d && d.uid && (!d.deviceType || d.deviceType === 'printer'));
}

/**
 * Send label code unchanged. Browser Print takes text, so characters above 127 travel as UTF-8:
 * binary image data (EPL GW / TSPL BITMAP) does not survive; ZPL images (^GF in hex) do.
 */
export async function sendToZebra(device: ZebraDevice, data: string): Promise<void> {
  const res = await call('write', { method: 'POST', body: JSON.stringify({ device, data }) }, 60000);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Zebra Browser Print refused the job${text ? `: ${text.slice(0, 200)}` : ` (${res.status})`}.`);
  }
}

/** For tests. */
export function resetBrowserPrint(): void {
  workingBase = null;
}
