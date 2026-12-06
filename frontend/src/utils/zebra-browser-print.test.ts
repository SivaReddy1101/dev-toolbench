import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BrowserPrintUnavailableError,
  listZebraPrinters,
  resetBrowserPrint,
  sendToZebra,
} from './zebra-browser-print';

const device = { name: 'ZD421', uid: 'usb-1', connection: 'usb', deviceType: 'printer' };

afterEach(() => {
  vi.unstubAllGlobals();
  resetBrowserPrint();
});

describe('zebra browser print', () => {
  it('lists printers and drops other device types', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ printer: [device, { ...device, uid: 's1', deviceType: 'scale' }] })),
    );
    vi.stubGlobal('fetch', fetchMock);
    expect(await listZebraPrinters()).toEqual([device]);
    expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:9100/available');
  });

  it('sends the job as plain text JSON with the device', async () => {
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => new Response(''));
    vi.stubGlobal('fetch', fetchMock);
    await sendToZebra(device, '^XA^FDHi^FS^XZ');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('http://localhost:9100/write');
    expect(init?.method).toBe('POST');
    expect((init?.headers as Record<string, string>)['Content-Type']).toMatch(/^text\/plain/);
    expect(JSON.parse(init?.body as string)).toEqual({ device, data: '^XA^FDHi^FS^XZ' });
  });

  it('tries the https port when http fails, and explains when neither answers', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.startsWith('https://localhost:9101/')) return new Response(JSON.stringify({ printer: [device] }));
      throw new TypeError('Failed to fetch');
    });
    vi.stubGlobal('fetch', fetchMock);
    expect(await listZebraPrinters()).toEqual([device]);

    resetBrowserPrint();
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    await expect(listZebraPrinters()).rejects.toBeInstanceOf(BrowserPrintUnavailableError);
  });
});
