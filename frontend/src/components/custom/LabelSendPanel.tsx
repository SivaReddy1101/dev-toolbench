import { useState } from 'react';
import { Printer, RefreshCw } from 'lucide-react';
import { BACKEND_URL, callBackend, isWebBuild } from '../../utils/backend';
import { listZebraPrinters, sendToZebra, type ZebraDevice } from '../../utils/zebra-browser-print';
import { listQzPrinters, sendToQz } from '../../utils/qz-tray';

type Via = 'windows' | 'network' | 'zebra' | 'qz';

const PREFS_KEY = 'dev-toolbench:label-send';

interface Prefs {
  via: Via;
  host: string;
  port: number;
}

/** Routes that need the desktop helper; the website doesn't offer them. */
const DESKTOP_VIAS: Via[] = ['windows', 'network'];

function loadPrefs(): Prefs {
  const fallback: Via = isWebBuild() ? 'zebra' : 'windows';
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') as Partial<Prefs>;
    const saved = p.via === 'windows' || p.via === 'network' || p.via === 'zebra' || p.via === 'qz' ? p.via : fallback;
    return {
      via: isWebBuild() && DESKTOP_VIAS.includes(saved) ? fallback : saved,
      host: typeof p.host === 'string' ? p.host : '',
      port: typeof p.port === 'number' ? p.port : 9100,
    };
  } catch {
    return { via: fallback, host: '', port: 9100 };
  }
}

const VIAS: { id: Via; label: string; hint: string }[] = [
  { id: 'windows', label: 'Windows printer', hint: 'A label printer installed in Windows. Needs the Dev Toolbench desktop app.' },
  { id: 'network', label: 'Network printer (IP)', hint: 'A label printer on your network, sent straight to its raw port (9100 on Zebra, TSC, Honeywell…). Needs the Dev Toolbench desktop app.' },
  { id: 'zebra', label: 'Zebra Browser Print', hint: 'Works on the website: Zebra’s free Browser Print program passes the label to a USB, network or Bluetooth Zebra printer.' },
  { id: 'qz', label: 'QZ Tray', hint: 'Works on the website, any brand (Zebra, TSC, Honeywell, Godex…): the free QZ Tray program (qz.io) sends the label to a printer installed on this computer. It asks you to Allow this site, as the site does not sign its requests.' },
];

interface Props {
  /** The label code with values filled in, exactly as it should reach the printer. */
  code: string;
  lang: 'zpl' | 'epl' | 'tspl';
  labelCount: number;
  /** True when the code holds raw image bytes (EPL GW / TSPL BITMAP). */
  binary: boolean;
  onNotice: (msg: string) => void;
}

export function LabelSendPanel({ code, lang, labelCount, binary, onNotice }: Props) {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const [winPrinters, setWinPrinters] = useState<string[] | null>(null);
  const [winPrinter, setWinPrinter] = useState('');
  const [zebras, setZebras] = useState<ZebraDevice[] | null>(null);
  const [zebraUid, setZebraUid] = useState('');
  const [qzPrinters, setQzPrinters] = useState<string[] | null>(null);
  const [qzPrinter, setQzPrinter] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const update = (p: Partial<Prefs>) => {
    const next = { ...prefs, ...p };
    setPrefs(next);
    setMessage(null);
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const encoding = binary ? 'latin-1' : 'utf-8';
  const what = `${labelCount} label${labelCount === 1 ? '' : 's'} (${lang.toUpperCase()})`;

  const run = async (target: string, job: () => Promise<string>) => {
    if (!code.trim()) return;
    if (!window.confirm(`Send ${what} to ${target}?`)) return;
    setBusy(true);
    setMessage(null);
    try {
      const text = await job();
      setMessage({ kind: 'ok', text });
      onNotice(text);
    } catch (e) {
      setMessage({ kind: 'err', text: e instanceof Error ? e.message : 'Printing failed.' });
    } finally {
      setBusy(false);
    }
  };

  const postBackend = async (path: string, body: unknown): Promise<{ sent: number }> => {
    let res: Response;
    try {
      res = await fetch(`${BACKEND_URL}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Dev-Toolbench': '1' },
        body: JSON.stringify(body),
      });
    } catch {
      throw new Error('This needs the Dev Toolbench desktop app, which is not running. On the website, use Zebra Browser Print or Print.');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : `Error ${res.status}`);
    return data as { sent: number };
  };

  const findWindowsPrinters = async () => {
    setMessage(null);
    try {
      const r = await callBackend<{ printers: string[]; error?: string }>('/api/printers');
      setWinPrinters(r.printers);
      const labelLike = r.printers.find((p) => /zebra|zdesigner|tsc|godex|honeywell|intermec|label|zd\d|gk|gx|tlp/i.test(p));
      setWinPrinter((cur) => cur || labelLike || r.printers[0] || '');
      if (!r.printers.length) setMessage({ kind: 'err', text: r.error ? `No printers: ${r.error}` : 'No printers are installed in Windows.' });
    } catch (e) {
      setMessage({ kind: 'err', text: e instanceof Error ? e.message : 'Could not list printers.' });
    }
  };

  const findZebras = async () => {
    setMessage(null);
    setBusy(true);
    try {
      const list = await listZebraPrinters();
      setZebras(list);
      setZebraUid((cur) => (list.some((d) => d.uid === cur) ? cur : list[0]?.uid ?? ''));
      if (!list.length) setMessage({ kind: 'err', text: 'Browser Print is running but sees no Zebra printers. Check the printer is on and connected.' });
    } catch (e) {
      setZebras(null);
      setMessage({ kind: 'err', text: e instanceof Error ? e.message : 'Could not reach Zebra Browser Print.' });
    } finally {
      setBusy(false);
    }
  };

  const findQzPrinters = async () => {
    setMessage(null);
    setBusy(true);
    try {
      const { printers, defaultPrinter } = await listQzPrinters();
      setQzPrinters(printers);
      const labelLike = printers.find((p) => /zebra|zdesigner|tsc|godex|honeywell|intermec|label|zd\d|gk|gx|tlp/i.test(p));
      setQzPrinter((cur) => (printers.includes(cur) ? cur : labelLike || defaultPrinter || printers[0] || ''));
      if (!printers.length) setMessage({ kind: 'err', text: 'QZ Tray is running but found no printers on this computer.' });
    } catch (e) {
      setQzPrinters(null);
      setMessage({ kind: 'err', text: e instanceof Error ? e.message : 'Could not reach QZ Tray.' });
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <div className="zpl-toolbar">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(true)} title="Send the code itself to a label printer">
          <Printer size={14} /> Send to a label printer…
        </button>
      </div>
    );
  }

  const via = VIAS.find((v) => v.id === prefs.via)!;
  const zebra = zebras?.find((d) => d.uid === zebraUid);
  const zebraWarning =
    lang === 'tspl'
      ? 'Zebra printers don’t understand TSPL. Convert the label to ZPL first (below).'
      : binary
        ? 'Browser Print sends text, so the raw image bytes in this label may arrive damaged. ZPL images (^GF) are safe.'
        : '';

  return (
    <div className="label-send">
      <div className="seg" role="radiogroup" aria-label="Send through">
        {VIAS.filter((v) => !isWebBuild() || !DESKTOP_VIAS.includes(v.id)).map((v) => (
          <button
            key={v.id}
            type="button"
            role="radio"
            aria-checked={prefs.via === v.id}
            className={prefs.via === v.id ? 'seg-active' : ''}
            onClick={() => {
              update({ via: v.id });
              setMessage(null);
            }}
          >
            {v.label}
          </button>
        ))}
      </div>
      <p className="muted label-send-hint">{via.hint}</p>

      {prefs.via === 'windows' && (
        <div className="zpl-toolbar">
          {winPrinters === null ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={findWindowsPrinters}>
              <RefreshCw size={14} /> Find installed printers
            </button>
          ) : (
            <>
              <select className="option-input" style={{ maxWidth: 260 }} value={winPrinter} onChange={(e) => setWinPrinter(e.target.value)} aria-label="Windows printer">
                {winPrinters.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={!winPrinter || busy}
                onClick={() =>
                  run(`“${winPrinter}”`, async () => {
                    const r = await postBackend('/api/print/raw', { printer: winPrinter, data: code, encoding });
                    return `Sent ${r.sent} bytes to ${winPrinter}.`;
                  })
                }
              >
                <Printer size={14} /> Send {lang.toUpperCase()}
              </button>
            </>
          )}
        </div>
      )}

      {prefs.via === 'network' && (
        <div className="zpl-toolbar">
          <label className="option-item">
            <span className="option-label">Printer address</span>
            <input
              className="option-input"
              style={{ width: 170 }}
              value={prefs.host}
              placeholder="192.168.1.50"
              spellCheck={false}
              onChange={(e) => update({ host: e.target.value.trim() })}
            />
          </label>
          <label className="option-item">
            <span className="option-label">Port</span>
            <input
              className="option-input option-number"
              type="number"
              min={1}
              max={65535}
              value={prefs.port}
              onChange={(e) => {
                const n = Math.floor(Number(e.target.value));
                if (n >= 1 && n <= 65535) update({ port: n });
              }}
            />
          </label>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!prefs.host || busy}
            onClick={() =>
              run(`${prefs.host}:${prefs.port}`, async () => {
                const r = await postBackend('/api/print/network', { host: prefs.host, port: prefs.port, data: code, encoding });
                return `Sent ${r.sent} bytes to ${prefs.host}:${prefs.port}.`;
              })
            }
          >
            <Printer size={14} /> Send {lang.toUpperCase()}
          </button>
        </div>
      )}

      {prefs.via === 'zebra' && (
        <>
          <div className="zpl-toolbar">
            <button type="button" className="btn btn-ghost btn-sm" onClick={findZebras} disabled={busy}>
              <RefreshCw size={14} /> {zebras === null ? 'Find Zebra printers' : 'Look again'}
            </button>
            {zebras && zebras.length > 0 && (
              <>
                <select className="option-input" style={{ maxWidth: 260 }} value={zebraUid} onChange={(e) => setZebraUid(e.target.value)} aria-label="Zebra printer">
                  {zebras.map((d) => (
                    <option key={d.uid} value={d.uid}>
                      {d.name} ({d.connection})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={!zebra || busy || lang === 'tspl'}
                  onClick={() =>
                    zebra &&
                    run(`“${zebra.name}”`, async () => {
                      await sendToZebra(zebra, code);
                      return `Sent to ${zebra.name} through Zebra Browser Print.`;
                    })
                  }
                >
                  <Printer size={14} /> Send {lang.toUpperCase()}
                </button>
              </>
            )}
          </div>
          {zebraWarning && <p className="label-send-msg err">{zebraWarning}</p>}
        </>
      )}

      {prefs.via === 'qz' && (
        <div className="zpl-toolbar">
          <button type="button" className="btn btn-ghost btn-sm" onClick={findQzPrinters} disabled={busy}>
            <RefreshCw size={14} /> {qzPrinters === null ? 'Find printers' : 'Look again'}
          </button>
          {qzPrinters && qzPrinters.length > 0 && (
            <>
              <select className="option-input" style={{ maxWidth: 260 }} value={qzPrinter} onChange={(e) => setQzPrinter(e.target.value)} aria-label="QZ Tray printer">
                {qzPrinters.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={!qzPrinter || busy}
                onClick={() =>
                  run(`“${qzPrinter}”`, async () => {
                    const sent = await sendToQz(qzPrinter, code, binary);
                    return `Sent ${sent} bytes to ${qzPrinter} through QZ Tray.`;
                  })
                }
              >
                <Printer size={14} /> Send {lang.toUpperCase()}
              </button>
            </>
          )}
        </div>
      )}

      {message && <p className={`label-send-msg ${message.kind}`}>{message.text}</p>}
    </div>
  );
}
