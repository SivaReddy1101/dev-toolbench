import { useEffect, useRef, useState } from 'react';
import { Check, Copy, ImageIcon, Pipette, Upload, X } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import { extractColours, type Swatch } from '../../utils/colour-extract';
import { textOn } from '../../utils/colour';
import { formats, nearestName, parseColour } from '../../utils/colour-convert';

interface EyeDropperResult {
  sRGBHex: string;
}
declare global {
  interface Window {
    EyeDropper?: new () => { open(): Promise<EyeDropperResult> };
  }
}

export default function ColourPickerView() {
  const [colour, setColour] = useState('#4f5bd5');
  const [history, setHistory] = useState<string[]>([]);
  const [image, setImage] = useState<HTMLCanvasElement | null>(null);
  const [palette, setPalette] = useState<Swatch[]>([]);
  const [count, setCount] = useState(8);
  const [copied, setCopied] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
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

  const rgba = parseColour(colour) ?? { r: 79, g: 91, b: 213, a: 1 };
  const list = formats(rgba).filter((f) => !/alpha|HSLA|RGBA|HWB|Swift|.NET|0–1/.test(f.label));
  const css = palette.map((s, i) => `  --colour-${i + 1}: ${s.hex}; /* ${(s.share * 100).toFixed(1)}% */`).join('\n');
  const copy = (v: string) => {
    void navigator.clipboard?.writeText(v);
    setCopied(v);
    setTimeout(() => setCopied((x) => (x === v ? null : x)), 1100);
  };

  return (
    <div className="tool-view">
      <section className="options-panel pk-panel">
        <div className="pk-layout">
          <div className="pk-left">
            <div className="pk-tools">
              <input type="color" className="cc-picker" value={colour} onChange={(e) => choose(e.target.value)} aria-label="Colour" />
              <button type="button" className="btn btn-primary btn-sm" onClick={dropper} disabled={!hasDropper} title={hasDropper ? 'Pick any pixel on your screen' : 'Your browser has no screen eyedropper; open an image instead'}>
                <Pipette size={14} /> Pick from screen
              </button>
            </div>
            <div className="pk-swatch" style={{ background: colour, color: textOn(colour) }}>
              <span>{colour}</span>
              <small>{nearestName(rgba).exact ? nearestName(rgba).name : `close to ${nearestName(rgba).name}`}</small>
            </div>
            <div className="pk-formats">
              {list.map((f) => (
                <button key={f.label} type="button" className="cc-format" onClick={() => copy(f.value)} title="Click to copy">
                  <span className="cc-format-label">{f.label}</span>
                  <code className="cc-format-value">{f.value}</code>
                  <span className="cc-format-copy">{copied === f.value ? <Check size={14} /> : <Copy size={14} />}</span>
                </button>
              ))}
            </div>
            {history.length > 0 && (
              <div className="pick-history">
                <span className="option-label">Picked</span>
                {history.map((h) => (
                  <button key={h} type="button" className="pick-chip" style={{ background: h }} title={h} aria-label={h} onClick={() => setColour(h)} />
                ))}
              </div>
            )}
          </div>

          <div className="pk-right">
            {!image ? (
              <label
                className={`pk-drop ${dragOver ? 'is-over' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  const f = [...e.dataTransfer.files].find((x) => x.type.startsWith('image/'));
                  if (f) loadImage(f);
                }}
              >
                <ImageIcon size={34} />
                <strong>Pick colours from an image or screenshot</strong>
                <span>Drop an image here, paste a screenshot with Ctrl+V, or click to open one.</span>
                <span className="muted">Then click anywhere on it to pick that colour, and see its main colours with percentages.</span>
                <span className="btn btn-sm">
                  <Upload size={14} /> Open image
                </span>
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && loadImage(e.target.files[0])} />
              </label>
            ) : (
              <div className="pk-image">
                <div className="pk-image-bar">
                  <span className="muted">Click the image to pick a colour</span>
                  <label className="btn btn-ghost btn-sm">
                    <Upload size={14} /> Another image
                    <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && loadImage(e.target.files[0])} />
                  </label>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setImage(null)}>
                    <X size={14} /> Close
                  </button>
                </div>
                <div className="pick-stage">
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
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {image && (
        <section className="options-panel pk-panel">
          <div className="pl-head">
            <div className="pl-title">Main colours in this image</div>
            <div className="pl-actions">
              <select className="option-input" style={{ width: 'auto' }} value={count} onChange={(e) => setCount(Number(e.target.value))} aria-label="Number of colours">
                {[3, 5, 8, 10, 12, 16].map((n) => (
                  <option key={n} value={n}>
                    {n} colours
                  </option>
                ))}
              </select>
              <CopyButton text={`:root {\n${css}\n}`} label="Copy as CSS variables" />
            </div>
          </div>
          <div className="palette-bar">
            {palette.map((s) => (
              <span key={s.hex} style={{ background: s.hex, flexGrow: Math.max(0.02, s.share) }} title={`${s.hex} · ${(s.share * 100).toFixed(1)}%`} />
            ))}
          </div>
          <div className="pk-main">
            {palette.map((s) => (
              <button key={s.hex} type="button" className="pk-main-chip" onClick={() => choose(s.hex)} title="Use this colour">
                <span style={{ background: s.hex }} />
                <code>{s.hex}</code>
                <small className="muted">{(s.share * 100).toFixed(1)}%</small>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
