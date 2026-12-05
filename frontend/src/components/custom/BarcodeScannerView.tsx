import { useEffect, useRef, useState } from 'react';
import { Camera, Square, Upload, ScanLine } from 'lucide-react';
import { CopyButton } from '../CopyButton';

type ReadResult = {
  format: string;
  text: string;
  isValid: boolean;
  position: { topLeft: { x: number; y: number }; topRight: { x: number; y: number }; bottomRight: { x: number; y: number }; bottomLeft: { x: number; y: number } };
  error?: string;
};

let readerP: Promise<typeof import('zxing-wasm/reader')> | null = null;
async function reader() {
  readerP ??= (async () => {
    const mod = await import('zxing-wasm/reader');
    const wasmUrl = (await import('zxing-wasm/reader/zxing_reader.wasm?url')).default;
    // load the decoder from this app, not from a CDN, so scanning works offline
    mod.prepareZXingModule({ overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) }, fireImmediately: true });
    return mod;
  })();
  return readerP;
}

const describe = (text: string) => {
  if (/^https?:\/\//i.test(text)) return 'Web link';
  if (/^WIFI:/i.test(text)) return 'Wi-Fi network';
  if (/^BEGIN:VCARD/i.test(text)) return 'Contact card (vCard)';
  if (/^BEGIN:VEVENT|^BEGIN:VCALENDAR/i.test(text)) return 'Calendar event';
  if (/^mailto:/i.test(text)) return 'Email';
  if (/^(tel|sms|smsto):/i.test(text)) return 'Phone / SMS';
  if (/^geo:/i.test(text)) return 'Map location';
  if (/^upi:\/\//i.test(text)) return 'UPI payment request';
  return '';
};

export default function BarcodeScannerView() {
  const [results, setResults] = useState<ReadResult[]>([]);
  const [status, setStatus] = useState('Open an image, paste a screenshot (Ctrl+V) or use the camera.');
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState(false);
  const [hasImage, setHasImage] = useState(false);
  const [over, setOver] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const drawBoxes = (found: ReadResult[]) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.lineWidth = Math.max(3, canvasRef.current!.width / 250);
    ctx.strokeStyle = '#22c55e';
    for (const r of found) {
      const p = r.position;
      ctx.beginPath();
      ctx.moveTo(p.topLeft.x, p.topLeft.y);
      ctx.lineTo(p.topRight.x, p.topRight.y);
      ctx.lineTo(p.bottomRight.x, p.bottomRight.y);
      ctx.lineTo(p.bottomLeft.x, p.bottomLeft.y);
      ctx.closePath();
      ctx.stroke();
    }
  };

  const scanCanvas = async (cv: HTMLCanvasElement) => {
    const mod = await reader();
    const data = cv.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, cv.width, cv.height);
    const found = (await mod.readBarcodes(data, { tryHarder: true, maxNumberOfSymbols: 20, formats: [] })) as unknown as ReadResult[];
    return found.filter((r) => r.isValid);
  };

  const scanImage = async (file: Blob) => {
    setBusy(true);
    setStatus('Reading…');
    try {
      const img = await createImageBitmap(file);
      const cv = canvasRef.current!;
      cv.width = img.width;
      cv.height = img.height;
      cv.getContext('2d')!.drawImage(img, 0, 0);
      setHasImage(true);
      const found = await scanCanvas(cv);
      setResults(found);
      drawBoxes(found);
      setStatus(found.length ? `Found ${found.length} code${found.length > 1 ? 's' : ''}.` : 'No barcode or QR code found. Try a sharper, larger or straighter picture.');
    } catch (e) {
      setStatus(`Could not read the image: ${e instanceof Error ? e.message : ''}`);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const f = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith('image/'))?.getAsFile();
      if (f) void scanImage(f);
    };
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('paste', onPaste);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setLive(false);
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setLive(true);
      setStatus('Point the camera at a code…');
      const v = videoRef.current!;
      v.srcObject = stream;
      await v.play();
      const cv = document.createElement('canvas');
      const loop = async () => {
        if (!streamRef.current) return;
        cv.width = v.videoWidth;
        cv.height = v.videoHeight;
        if (cv.width) {
          cv.getContext('2d', { willReadFrequently: true })!.drawImage(v, 0, 0);
          const found = await scanCanvas(cv);
          if (found.length) {
            setResults(found);
            setStatus(`Found ${found.length} code${found.length > 1 ? 's' : ''} from the camera.`);
            const out = canvasRef.current!;
            out.width = cv.width;
            out.height = cv.height;
            out.getContext('2d')!.drawImage(cv, 0, 0);
            drawBoxes(found);
            stopCamera();
            return;
          }
        }
        window.setTimeout(loop, 250);
      };
      void loop();
    } catch (e) {
      setStatus(`Camera not available: ${e instanceof Error ? e.message : ''}`);
      stopCamera();
    }
  };

  return (
    <div className="tool-view">
      <section className="options-panel zpl-settings">
        <div className="zpl-toolbar">
          <label className="btn btn-primary btn-sm">
            <Upload size={14} /> Open image
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && scanImage(e.target.files[0])} />
          </label>
          {live ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={stopCamera}>
              <Square size={14} /> Stop camera
            </button>
          ) : (
            <button type="button" className="btn btn-ghost btn-sm" onClick={startCamera}>
              <Camera size={14} /> Use camera
            </button>
          )}
          <span className={busy ? 'badge' : 'muted'} style={{ fontSize: 12.5 }}>{status}</span>
        </div>
        <p className="muted" style={{ margin: 0, fontSize: 12 }}>
          Reads QR, Data Matrix, Aztec, PDF417, MaxiCode, Code 128/39/93, EAN/UPC, ITF, Codabar, DataBar and more. Decoding runs on this computer.
        </p>
      </section>
      <div className="panes">
        <section className="pane">
          <div
            className="zpl-stage"
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(false);
              const f = [...e.dataTransfer.files].find((x) => x.type.startsWith('image/'));
              if (f) void scanImage(f);
            }}
          >
            {!live && !hasImage && (
              <label className={`pk-drop scan-empty ${over ? 'is-over' : ''}`}>
                <ScanLine size={34} />
                <strong>Drop a picture of a QR code or barcode here</strong>
                <span>Or paste a screenshot with Ctrl+V, click to open an image, or use the camera.</span>
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && scanImage(e.target.files[0])} />
              </label>
            )}
            <video ref={videoRef} className="cam-video" muted playsInline style={{ display: live ? 'block' : 'none' }} />
            <canvas ref={canvasRef} className="scan-canvas" style={{ display: live || !hasImage ? 'none' : 'block' }} />
          </div>
        </section>
        <section className="size-table-card scan-results">
          <header>
            <div className="size-heading">Results</div>
          </header>
          {results.length === 0 && <p className="muted empty-centre">{hasImage || live ? 'No code found yet.' : 'What the code says appears here: text, links, Wi-Fi details, contacts.'}</p>}
          {results.map((r, i) => (
            <div key={i} className="scan-result">
              <div className="zpl-toolbar">
                <span className="badge">{r.format}</span>
                {describe(r.text) && <span className="muted">{describe(r.text)}</span>}
                <CopyButton text={r.text} label="Copy" />
              </div>
              <pre className="cmd-output">{r.text}</pre>
              {/^https?:\/\//i.test(r.text) && <p className="muted" style={{ fontSize: 12, margin: '4px 0 0' }}>Check the link before opening it: QR codes are a common way to hide phishing links.</p>}
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
