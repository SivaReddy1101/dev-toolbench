import { beforeEach, describe, expect, it, vi } from 'vitest';

const qz = {
  active: false,
  websocket: {
    isActive: () => qz.active,
    connect: vi.fn(async () => {
      qz.active = true;
    }),
  },
  printers: {
    find: vi.fn(async () => ['ZDesigner ZD421', 'TSC TE210']),
    getDefault: vi.fn(async () => 'TSC TE210'),
  },
  configs: { create: vi.fn((printer: string) => ({ printer })) },
  print: vi.fn(async () => {}),
};

vi.mock('qz-tray', () => ({ default: qz }));

const { listQzPrinters, sendToQz, toBase64Bytes, QzTrayUnavailableError } = await import('./qz-tray');

beforeEach(() => {
  qz.active = false;
  vi.clearAllMocks();
});

describe('qz tray', () => {
  it('connects once and lists printers with the default', async () => {
    expect(await listQzPrinters()).toEqual({ printers: ['ZDesigner ZD421', 'TSC TE210'], defaultPrinter: 'TSC TE210' });
    await listQzPrinters();
    expect(qz.websocket.connect).toHaveBeenCalledTimes(1);
  });

  it('sends the exact bytes as a raw base64 job', async () => {
    const sent = await sendToQz('TSC TE210', 'TEXT 10,10,"3",0,1,1,"é"', false);
    const [config, data] = qz.print.mock.calls[0] as unknown as [unknown, { type: string; format: string; flavor: string; data: string }[]];
    expect(config).toEqual({ printer: 'TSC TE210' });
    expect(data[0]).toMatchObject({ type: 'raw', format: 'command', flavor: 'base64' });
    const bytes = Uint8Array.from(atob(data[0].data), (c) => c.charCodeAt(0));
    expect(new TextDecoder().decode(bytes)).toBe('TEXT 10,10,"3",0,1,1,"é"');
    expect(sent).toBe(bytes.length);
  });

  it('keeps raw image bytes one byte per character', () => {
    const code = 'GW10,10,1,2,\x00\xff\n';
    const bytes = Uint8Array.from(atob(toBase64Bytes(code, true)), (c) => c.charCodeAt(0));
    expect([...bytes.slice(-3)]).toEqual([0x00, 0xff, 0x0a]);
  });

  it('explains when QZ Tray is not running', async () => {
    qz.websocket.connect.mockRejectedValueOnce(new Error('Unable to establish connection with QZ'));
    await expect(listQzPrinters()).rejects.toBeInstanceOf(QzTrayUnavailableError);
  });
});
