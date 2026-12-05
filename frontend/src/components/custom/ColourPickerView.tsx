import { useEffect, useRef, useState } from 'react';
import { Pipette, Upload } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import { colourFormats, extractColours, type Swatch } from '../../utils/colour-extract';

interface EyeDropperResult {
  sRGBHex: string;
}
declare global {
  interface Window {
    EyeDropper?: new () => { open(): Promise<EyeDropperResult> };
  }
}

const hexToRgb = (hex: string): [number, number, number] => {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
};

export default function ColourPickerView() {
  const [colour, setColour] = useState('#4f5bd5');
  const [history, setHistory] = useState<string[]>([]);
  const [image, setImage] = useState<HTMLCanvasElement | null>(null);
  const [palette, setPalette] = useState<Swatch[]>([]);
  const [count, setCount] = useState(8);
  const [hover, setHover] = useState<{ x: number; y: number; hex: string } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lensRef = useRef<HTMLCanvasElement>(null);
  const hasDropper = typeof window !== 'undefined' && 'EyeDropper' in window;

  const choose = (hex: string) => {
    const h = hex.toLowerCase();
    setColour(h);
    setHistory((list) => [h, ...list.filter((x) => x !== h)].slice(0, 16));
  };

  const loadImage = (file: Blob) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      c.getContext('2d', { willReadFrequently: true })!.drawImage(img, 0, 0);
      setImage(c);
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(file);
  };

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const f = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith('image/'))?.getAsFile();
      if (f) loadImage(f);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv || !image) return;
    const s = Math.min(1, 720 / image.width, 520 / image.height);
    cv.width = Math.round(image.width * s);
    cv.height = Math.round(image.height * s);
    cv.getContext('2d')!.drawImage(image, 0, 0, cv.width, cv.height);
    const data = image.getContext('2d')!.getImageData(0, 0, image.width, image.height).data;
    setPalette(extractColours(data, count));
  }, [image, count]);

  const pickAt = (e: React.MouseEvent<HTMLCanvasElement>, click: boolean) => {
    if (!image || !canvasRef.current) return;
    const b = canvasRef.current.getBoundingClientRect();
    const x = Math.floor(((e.clientX - b.left) / b.width) * image.width);
    const y = Math.floor(((e.clientY - b.top) / b.height) * image.height);
    const p = image.getContext('2d')!.getImageData(x, y, 1, 1).data;
    const hex = `#${[p[0], p[1], p[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    if (click) choose(hex);
    else {
      setHover({ x, y, hex });
      const lens = lensRef.current;
      if (lens) {
        const ctx = lens.getContext('2d')!;
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, 110, 110);
        ctx.drawImage(image, x - 5, y - 5, 11, 11, 0, 0, 110, 110);
        ctx.strokeStyle = '#fff';
        ctx.strokeRect(50, 50, 10, 10);
      }
    }
  };

  const dropper = async () => {
    try {
      const r = await new window.EyeDropper!().open();
      choose(r.sRGBHex);
    } catch {
      // cancelled
    }
  };

  const [r, g, b] = hexToRgb(colour);
  const css = palette.map((s, i) => `  --colour-${i + 1}: ${s.hex}; /* ${(s.share * 100).toFixed(1)}% */`).join('\n');

  return (
    <div className="tool-view">
      <section className="options-panel zpl-settings">
        <div className="zpl-toolbar">
          <input type="color" className="bc-colour pick-big" value={colour} onChange={(e) => choose(e.target.value)} aria-label="Colour" />
          <button type="button" className="btn btn-primary btn-sm" onClick={dropper} disabled={!hasDropper} title={hasDropper ? 'Pick any pixel on your screen' : 'Your browser has no screen eyedropper; open an image below instead'}>
            <Pipette size={14} /> Pick from screen
          </button>
          <label className="btn btn-ghost btn-sm">
            <Upload size={14} /> Open image
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && loadImage(e.target.files[0])} />
          </label>
          <span className="muted" style={{ fontSize: 12 }}>or paste a screenshot (Ctrl+V), then click on it to pick a colour.</span>
        </div>
        <div className="pick-formats">
          <div className="pick-swatch" style={{ background: colour }} />
          <table className="data-table size-table">
            <tbody>
              {colourFormats(r, g, b).map(([label, value]) => (
                <tr key={label}>
                  <td className="muted">{label}</td>
                  <td>
                    <code>{value}</code>
                  </td>
                  <td>
                    <CopyButton text={value} label="" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {history.length > 0 && (
          <div className="pick-history">
            <span className="option-label">Picked</span>
            {history.map((h) => (
              <button key={h} type="button" className="pick-chip" style={{ background: h }} title={h} aria-label={h} onClick={() => setColour(h)} />
            ))}
          </div>
        )}
      </section>

      {image && (
        <div className="panes">
          <section className="pane pick-stage">
            <canvas ref={canvasRef} className="pick-canvas" onMouseMove={(e) => pickAt(e, false)} onMouseLeave={() => setHover(null)} onClick={(e) => pickAt(e, true)} />
            {hover && (
              <div className="pick-lens">
                <canvas ref={lensRef} width={110} height={110} />
                <code>{hover.hex}</code>
                <span className="muted">
                  {hover.x}, {hover.y}
                </span>
              </div>
            )}
          </section>
          <section className="size-table-card">
            <header className="zpl-toolbar" style={{ padding: 10 }}>
              <div className="size-heading">Main colours in this image</div>
              <select className="option-input" style={{ width: 'auto' }} value={count} onChange={(e) => setCount(Number(e.target.value))} aria-label="Number of colours">
                {[3, 5, 8, 10, 12, 16].map((n) => (
                  <option key={n} value={n}>
                    {n} colours
                  </option>
                ))}
              </select>
            </header>
            <div className="palette-bar">
              {palette.map((s) => (
                <span key={s.hex} style={{ background: s.hex, flexGrow: Math.max(0.02, s.share) }} title={`${s.hex} · ${(s.share * 100).toFixed(1)}%`} />
              ))}
            </div>
            <table className="data-table size-table">
              <tbody>
                {palette.map((s) => (
                  <tr key={s.hex}>
                    <td>
                      <button type="button" className="pick-chip" style={{ background: s.hex }} onClick={() => choose(s.hex)} aria-label={`Use ${s.hex}`} />
                    </td>
                    <td>
                      <code>{s.hex}</code>
                    </td>
                    <td className="muted">rgb({s.r}, {s.g}, {s.b})</td>
                    <td className="num">{(s.share * 100).toFixed(1)}%</td>
                    <td>
                      <CopyButton text={s.hex} label="" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="pane-header">
              <span className="pane-title">As CSS variables</span>
              <CopyButton text={`:root {\n${css}\n}`} label="Copy" />
            </div>
            <pre className="cmd-output" style={{ margin: '0 10px 10px' }}>{`:root {\n${css}\n}`}</pre>
          </section>
        </div>
      )}
    </div>
  );
}
