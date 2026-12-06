/**
 * QZ Tray: a free, open-source program (any printer brand: Zebra, TSC, Honeywell, Godex…) that a web
 * page talks to over a local WebSocket, so labels can be sent raw from the website. This site does not
 * sign its requests (that needs a server), so QZ Tray asks the user to allow it each time.
 * The library (npm `qz-tray`, LGPL-2.1) is loaded only when this route is used.
 */

interface QzApi {
  websocket: {
    isActive(): boolean;
    connect(options?: { retries?: number; delay?: number }): Promise<void>;
  };
  printers: {
    find(query?: string): Promise<string | string[]>;
    getDefault(): Promise<string>;
  };
  configs: {
    create(printer: string, options?: Record<string, unknown>): unknown;
  };
  print(config: unknown, data: unknown[]): Promise<void>;
}

export class QzTrayUnavailableError extends Error {}

let qzPromise: Promise<QzApi> | null = null;

async function loadQz(): Promise<QzApi> {
  qzPromise ??= import('qz-tray').then((m) => ((m as { default?: QzApi }).default ?? (m as unknown as QzApi)));
  return qzPromise;
}

function explain(e: unknown): Error {
  const text = e instanceof Error ? e.message : String(e ?? '');
  if (/unable to establish|connection|websocket|closed/i.test(text)) {
    return new QzTrayUnavailableError(
      'QZ Tray is not running on this computer. It is a free program (qz.io): install it, start it, and click Allow when it asks about this site.',
    );
  }
  if (/block|denied|reject|untrusted/i.test(text)) {
    return new Error('QZ Tray blocked the request. Click Allow when QZ Tray asks about this site.');
  }
  return e instanceof Error ? e : new Error(text || 'QZ Tray failed.');
}

async function connected(): Promise<QzApi> {
  const qz = await loadQz();
  if (!qz.websocket.isActive()) {
    try {
      await qz.websocket.connect({ retries: 0, delay: 0 });
    } catch (e) {
      throw explain(e);
    }
  }
  return qz;
}

/** All printers installed on this computer, as QZ Tray sees them, plus the default one. */
export async function listQzPrinters(): Promise<{ printers: string[]; defaultPrinter: string }> {
  const qz = await connected();
  try {
    const found = await qz.printers.find();
    const printers = (Array.isArray(found) ? found : [found]).filter(Boolean);
    const defaultPrinter = await qz.printers.getDefault().catch(() => '');
    return { printers, defaultPrinter: defaultPrinter || '' };
  } catch (e) {
    throw explain(e);
  }
}

/** The exact bytes as base64: latin-1 keeps raw image bytes (EPL GW / TSPL BITMAP), otherwise UTF-8. */
export function toBase64Bytes(code: string, binary: boolean): string {
  const bytes = binary
    ? Uint8Array.from(code, (c) => c.charCodeAt(0) & 0xff)
    : new TextEncoder().encode(code);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Send label code unchanged to a printer through QZ Tray (raw, no driver rendering). */
export async function sendToQz(printer: string, code: string, binary: boolean): Promise<number> {
  const qz = await connected();
  const data = toBase64Bytes(code, binary);
  try {
    await qz.print(qz.configs.create(printer), [{ type: 'raw', format: 'command', flavor: 'base64', data }]);
  } catch (e) {
    throw explain(e);
  }
  return Math.floor((data.length * 3) / 4) - (data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0);
}
