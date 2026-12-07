import { useEffect, useRef, useState } from 'react';
import { Download, FileArchive, Upload } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import { canvasToPng, encodeIco, squareCanvas } from '../../utils/image-encode';

type Source = 'text' | 'image';

const PNG_SIZES = [16, 32, 48, 180, 192, 512];

function drawText(text: string, fg: string, bg: string, radius: number, font: string, size = 512): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const r = (radius / 100) * (size / 2);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(0, 0, size, size, r);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const chars = [...text].length;
  const fontSize = size * (chars <= 1 ? 0.68 : chars === 2 ? 0.52 : 0.4);
  ctx.font = `700 ${fontSize}px ${font}`;
  ctx.fillText(text, size / 2, size / 2 + fontSize * 0.04);
  return c;
}

export default function FaviconView() {
  const [source, setSource] = useState<Source>('text');
  const [text, setText] = useState('D');
  const [fg, setFg] = useState('#ffffff');
  const [bg, setBg] = useState('#4f5bd5');
  const [radius, setRadius] = useState(22);
  const [font, setFont] = useState('system-ui, sans-serif');
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [imgBg, setImgBg] = useState('');
  const [pad, setPad] = useState(0);
  const [appName, setAppName] = useState('My App');
  const [master, setMaster] = useState<HTMLCanvasElement | null>(null);
  const previewRefs = useRef<Record<number, HTMLCanvasElement | null>>({});

  useEffect(() => {
    if (source === 'text') setMaster(text.trim() ? drawText(text.trim(), fg, bg, radius, font) : null);
    else if (image) setMaster(squareCanvas(image, 512, imgBg, pad));
    else setMaster(null);
  }, [source, text, fg, bg, radius, font, image, imgBg, pad]);

  useEffect(() => {
    for (const s of [16, 32, 48, 180]) {
      const cv = previewRefs.current[s];
      if (!cv) continue;
      cv.width = cv.height = s;
      const ctx = cv.getContext('2d')!;
      ctx.clearRect(0, 0, s, s);
      if (master) {
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(squareCanvas(master, s), 0, 0);
      }
    }
  }, [master]);

  const sized = (s: number) => squareCanvas(master!, s);

  const files = async () => {
    const out: Record<string, Uint8Array> = {};
    const icoParts = await Promise.all([16, 32, 48].map(async (s) => ({ size: s, png: await canvasToPng(sized(s)) })));
    out['favicon.ico'] = encodeIco(icoParts);
    for (const s of PNG_SIZES) {
      const nameFor = s === 180 ? 'apple-touch-icon.png' : s >= 192 ? `android-chrome-${s}x${s}.png` : `favicon-${s}x${s}.png`;
      out[nameFor] = await canvasToPng(sized(s));
    }
    out['site.webmanifest'] = new TextEncoder().encode(manifest);
    return out;
  };

  const manifest = JSON.stringify(
    {
      name: appName,
      short_name: appName,
      icons: [
        { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
      ],
      theme_color: source === 'text' ? bg : '#ffffff',
      background_color: '#ffffff',
      display: 'standalone',
    },
    null,
    2,
  );

  const html = `<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="${source === 'text' ? bg : '#ffffff'}">`;

  const save = (name: string, bytes: Uint8Array) => {
    const url = URL.createObjectURL(new Blob([bytes as BlobPart]));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const downloadZip = async () => {
    const { zipSync } = await import('fflate');
    save('favicons.zip', zipSync(await files(), { level: 6 }));
  };
  const downloadIco = async () => save('favicon.ico', (await files())['favicon.ico']);

  return (
    <div className="tool-view">
      <div className="panes">
        <section className="options-panel zpl-settings">
          <div className="seg" role="radiogroup" aria-label="Source">
            <button type="button" role="radio" aria-checked={source === 'text'} className={source === 'text' ? 'seg-active' : ''} onClick={() => setSource('text')}>
              Letter or emoji
            </button>
            <button type="button" role="radio" aria-checked={source === 'image'} className={source === 'image' ? 'seg-active' : ''} onClick={() => setSource('image')}>
              From an image
            </button>
          </div>
          {source === 'text' ? (
            <>
              <div className="zpl-setting-row">
                <span className="option-label">Text</span>
                <input className="option-input" value={text} maxLength={3} onChange={(e) => setText(e.target.value)} aria-label="Favicon text" />
              </div>
              <div className="zpl-setting-row">
                <span className="option-label">Colours</span>
                <div className="zpl-size">
                  <input type="color" className="bc-colour" value={fg} onChange={(e) => setFg(e.target.value)} aria-label="Text colour" />
                  <span className="muted">text</span>
                  <input type="color" className="bc-colour" value={bg} onChange={(e) => setBg(e.target.value)} aria-label="Background colour" />
                  <span className="muted">background</span>
                </div>
              </div>
              <div className="zpl-setting-row">
                <span className="option-label">Corner rounding</span>
                <div className="zpl-size">
                  <input type="range" min={0} max={100} value={radius} onChange={(e) => setRadius(Number(e.target.value))} aria-label="Corner rounding" />
                  <span className="muted">{radius === 100 ? 'circle' : `${radius}%`}</span>
                </div>
              </div>
              <div className="zpl-setting-row">
                <span className="option-label">Font</span>
                <select className="option-input" aria-label="Font" value={font} onChange={(e) => setFont(e.target.value)}>
                  <option value="system-ui, sans-serif">Sans-serif</option>
                  <option value="Georgia, serif">Serif</option>
                  <option value="ui-monospace, Consolas, monospace">Monospace</option>
                  <option value="'Segoe Script', cursive">Script</option>
                </select>
              </div>
            </>
          ) : (
            <>
              <label className="btn btn-ghost" style={{ width: 'fit-content' }}>
                <Upload size={14} /> {image ? 'Choose another image' : 'Choose an image (PNG, SVG, JPG…)'}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const img = new Image();
                    img.onload = () => setImage(img);
                    img.src = URL.createObjectURL(f);
                  }}
                />
              </label>
              <div className="zpl-setting-row">
                <span className="option-label">Background</span>
                <div className="zpl-size">
                  <label className="zpl-inline">
                    <input type="checkbox" checked={!imgBg} onChange={(e) => setImgBg(e.target.checked ? '' : '#ffffff')} /> transparent
                  </label>
                  {imgBg && <input type="color" className="bc-colour" value={imgBg} onChange={(e) => setImgBg(e.target.value)} aria-label="Background colour" />}
                </div>
              </div>
              <div className="zpl-setting-row">
                <span className="option-label">Padding</span>
                <div className="zpl-size">
                  <input type="range" min={0} max={25} value={pad} onChange={(e) => setPad(Number(e.target.value))} aria-label="Padding" />
                  <span className="muted">{pad}%</span>
                </div>
              </div>
            </>
          )}
          <div className="zpl-setting-row">
            <span className="option-label">App name (manifest)</span>
            <input className="option-input" aria-label="App name (manifest)" value={appName} onChange={(e) => setAppName(e.target.value)} />
          </div>
        </section>
        <section className="pane fav-preview">
          <div className="fav-row">
            {[16, 32, 48, 180].map((s) => (
              <figure key={s} className="fav-fig">
                <canvas ref={(el) => { previewRefs.current[s] = el; }} style={{ width: Math.max(s, 32), height: Math.max(s, 32), imageRendering: s < 32 ? 'pixelated' : 'auto' }} />
                <figcaption className="muted">{s}×{s}</figcaption>
              </figure>
            ))}
          </div>
          <div className="fav-tab">
            {master && <canvas className="fav-tab-icon" ref={(el) => { if (el && master) { el.width = el.height = 16; el.getContext('2d')!.drawImage(squareCanvas(master, 16), 0, 0); } }} />}
            <span>{appName}</span>
          </div>
          <div className="zpl-toolbar" style={{ padding: 10 }}>
            <button type="button" className="btn btn-primary btn-sm" disabled={!master} onClick={downloadZip}>
              <FileArchive size={14} /> All files (ZIP)
            </button>
            <button type="button" className="btn btn-ghost btn-sm" disabled={!master} onClick={downloadIco}>
              <Download size={14} /> favicon.ico only
            </button>
          </div>
          <div className="pane-header">
            <span className="pane-title">Add to your &lt;head&gt;</span>
            <CopyButton text={html} label="Copy" />
          </div>
          <pre className="cmd-output fav-html">{html}</pre>
          <p className="muted" style={{ fontSize: 12, margin: '0 10px 10px' }}>
            The ZIP has favicon.ico (16, 32, 48 inside), PNGs 16–512, apple-touch-icon.png and site.webmanifest. Put them in your site’s root folder.
          </p>
        </section>
      </div>
    </div>
  );
}
