import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, FlipHorizontal2, FlipVertical2, RotateCcw, RotateCw, Upload } from 'lucide-react';
import { canvasToBlobAny } from '../../utils/image-encode';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const RATIOS: { label: string; value: number | null }[] = [
  { label: 'Free', value: null },
  { label: '1:1', value: 1 },
  { label: '4:3', value: 4 / 3 },
  { label: '3:2', value: 3 / 2 },
  { label: '16:9', value: 16 / 9 },
  { label: '9:16', value: 9 / 16 },
  { label: '3:4', value: 3 / 4 },
];

type Handle = 'move' | 'nw' | 'ne' | 'sw' | 'se';

export default function ImageCropView() {
  const [src, setSrc] = useState<HTMLCanvasElement | null>(null);
  const [name, setName] = useState('image');
  const [rect, setRect] = useState<Rect>({ x: 0, y: 0, w: 0, h: 0 });
  const [ratio, setRatio] = useState<number | null>(null);
  const [format, setFormat] = useState('image/png');
  const [scale, setScale] = useState(1);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ handle: Handle; start: { x: number; y: number }; rect: Rect } | null>(null);

  const load = (file: File | Blob, fileName = 'image') => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      c.getContext('2d')!.drawImage(img, 0, 0);
      setSrc(c);
      setName(fileName.replace(/\.[^.]+$/, ''));
      setRect({ x: Math.round(c.width * 0.1), y: Math.round(c.height * 0.1), w: Math.round(c.width * 0.8), h: Math.round(c.height * 0.8) });
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(file);
  };

  // paste an image with Ctrl+V
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith('image/'));
      const f = item?.getAsFile();
      if (f) load(f, 'pasted');
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  // draw preview with dimmed outside area
  useEffect(() => {
    const cv = previewRef.current;
    if (!cv || !src) return;
    const max = 760;
    const s = Math.min(1, max / src.width, 560 / src.height);
    setScale(s);
    cv.width = Math.round(src.width * s);
    cv.height = Math.round(src.height * s);
    const ctx = cv.getContext('2d')!;
    ctx.drawImage(src, 0, 0, cv.width, cv.height);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    const r = { x: rect.x * s, y: rect.y * s, w: rect.w * s, h: rect.h * s };
    ctx.fillRect(0, 0, cv.width, r.y);
    ctx.fillRect(0, r.y + r.h, cv.width, cv.height - r.y - r.h);
    ctx.fillRect(0, r.y, r.x, r.h);
    ctx.fillRect(r.x + r.w, r.y, cv.width - r.x - r.w, r.h);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w, r.h);
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    for (const f of [1 / 3, 2 / 3]) {
      ctx.beginPath();
      ctx.moveTo(r.x + r.w * f, r.y);
      ctx.lineTo(r.x + r.w * f, r.y + r.h);
      ctx.moveTo(r.x, r.y + r.h * f);
      ctx.lineTo(r.x + r.w, r.y + r.h * f);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.fillStyle = '#fff';
    for (const [hx, hy] of [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]]) ctx.fillRect(hx - 5, hy - 5, 10, 10);
  }, [src, rect]);

  const clamp = useCallback(
    (r: Rect): Rect => {
      if (!src) return r;
      let { x, y, w, h } = r;
      w = Math.max(1, Math.min(w, src.width));
      h = Math.max(1, Math.min(h, src.height));
      x = Math.max(0, Math.min(x, src.width - w));
      y = Math.max(0, Math.min(y, src.height - h));
      return { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) };
    },
    [src],
  );

  const applyRatio = (value: number | null) => {
    setRatio(value);
    if (!value || !src) return;
    let w = rect.w;
    let h = w / value;
    if (h > src.height) {
      h = src.height;
      w = h * value;
    }
    if (w > src.width) {
      w = src.width;
      h = w / value;
    }
    setRect(clamp({ x: rect.x + (rect.w - w) / 2, y: rect.y + (rect.h - h) / 2, w, h }));
  };

  const pointer = (e: React.PointerEvent) => {
    const b = previewRef.current!.getBoundingClientRect();
    return { x: (e.clientX - b.left) / scale, y: (e.clientY - b.top) / scale };
  };

  const onDown = (e: React.PointerEvent) => {
    if (!src) return;
    const p = pointer(e);
    const near = (a: number, b: number) => Math.abs(a - b) < 12 / scale;
    let handle: Handle | null = null;
    if (near(p.x, rect.x) && near(p.y, rect.y)) handle = 'nw';
    else if (near(p.x, rect.x + rect.w) && near(p.y, rect.y)) handle = 'ne';
    else if (near(p.x, rect.x) && near(p.y, rect.y + rect.h)) handle = 'sw';
    else if (near(p.x, rect.x + rect.w) && near(p.y, rect.y + rect.h)) handle = 'se';
    else if (p.x > rect.x && p.x < rect.x + rect.w && p.y > rect.y && p.y < rect.y + rect.h) handle = 'move';
    if (!handle) {
      // start a new selection
      drag.current = { handle: 'se', start: p, rect: { x: p.x, y: p.y, w: 1, h: 1 } };
      setRect(clamp({ x: p.x, y: p.y, w: 1, h: 1 }));
    } else drag.current = { handle, start: p, rect };
    (e.target as Element).setPointerCapture(e.pointerId);
  };

  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !src) return;
    const p = pointer(e);
    const dx = p.x - d.start.x;
    const dy = p.y - d.start.y;
    const r = { ...d.rect };
    if (d.handle === 'move') {
      r.x += dx;
      r.y += dy;
      setRect(clamp(r));
      return;
    }
    let { x, y } = r;
    let x2 = r.x + r.w;
    let y2 = r.y + r.h;
    if (d.handle.includes('w')) x += dx;
    else x2 += dx;
    if (d.handle.includes('n')) y += dy;
    else y2 += dy;
    let w = Math.max(1, x2 - x);
    let h = Math.max(1, y2 - y);
    if (ratio) {
      h = w / ratio;
      if (d.handle.includes('n')) y = y2 - h;
    }
    x = Math.max(0, x);
    y = Math.max(0, y);
    w = Math.min(w, src.width - x);
    h = Math.min(h, src.height - y);
    if (ratio) w = Math.min(w, h * ratio);
    setRect(clamp({ x, y, w, h }));
  };

  const transform = (kind: 'cw' | 'ccw' | 'h' | 'v') => {
    if (!src) return;
    const c = document.createElement('canvas');
    const turn = kind === 'cw' || kind === 'ccw';
    c.width = turn ? src.height : src.width;
    c.height = turn ? src.width : src.height;
    const ctx = c.getContext('2d')!;
    if (kind === 'cw') {
      ctx.translate(c.width, 0);
      ctx.rotate(Math.PI / 2);
    } else if (kind === 'ccw') {
      ctx.translate(0, c.height);
      ctx.rotate(-Math.PI / 2);
    } else if (kind === 'h') {
      ctx.translate(c.width, 0);
      ctx.scale(-1, 1);
    } else {
      ctx.translate(0, c.height);
      ctx.scale(1, -1);
    }
    ctx.drawImage(src, 0, 0);
    setSrc(c);
    setRect({ x: 0, y: 0, w: c.width, h: c.height });
  };

  const save = async () => {
    if (!src) return;
    const out = document.createElement('canvas');
    out.width = rect.w;
    out.height = rect.h;
    const ctx = out.getContext('2d')!;
    if (format === 'image/jpeg') {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, rect.w, rect.h);
    }
    ctx.drawImage(src, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h);
    const blob = await canvasToBlobAny(out, format, 0.92);
    const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/bmp': 'bmp' }[format] ?? 'png';
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name}-crop-${rect.w}x${rect.h}.${ext}`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const num = (key: keyof Rect) => (
    <label className="zpl-inline">
      {key.toUpperCase()}
      <input
        className="option-input crop-num"
        type="number"
        value={rect[key]}
        onChange={(e) => {
          const v = Number(e.target.value) || 0;
          const next = { ...rect, [key]: v };
          if (ratio && key === 'w') next.h = v / ratio;
          if (ratio && key === 'h') next.w = v * ratio;
          setRect(clamp(next));
        }}
      />
    </label>
  );

  return (
    <div className="tool-view">
      <section className="options-panel zpl-settings">
        <div className="zpl-toolbar">
          <label className="btn btn-primary btn-sm">
            <Upload size={14} /> Open image
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && load(e.target.files[0], e.target.files[0].name)} />
          </label>
          <span className="muted" style={{ fontSize: 12 }}>or paste one with Ctrl+V. Drag on the picture to choose the area.</span>
        </div>
        {src && (
          <>
            <div className="zpl-toolbar">
              <div className="seg" role="radiogroup" aria-label="Aspect ratio">
                {RATIOS.map((r) => (
                  <button key={r.label} type="button" role="radio" aria-checked={ratio === r.value} className={ratio === r.value ? 'seg-active' : ''} onClick={() => applyRatio(r.value)}>
                    {r.label}
                  </button>
                ))}
              </div>
              <button type="button" className="btn btn-ghost btn-sm btn-icon" title="Rotate left" aria-label="Rotate left" onClick={() => transform('ccw')}>
                <RotateCcw size={15} />
              </button>
              <button type="button" className="btn btn-ghost btn-sm btn-icon" title="Rotate right" aria-label="Rotate right" onClick={() => transform('cw')}>
                <RotateCw size={15} />
              </button>
              <button type="button" className="btn btn-ghost btn-sm btn-icon" title="Flip horizontally" aria-label="Flip horizontally" onClick={() => transform('h')}>
                <FlipHorizontal2 size={15} />
              </button>
              <button type="button" className="btn btn-ghost btn-sm btn-icon" title="Flip vertically" aria-label="Flip vertically" onClick={() => transform('v')}>
                <FlipVertical2 size={15} />
              </button>
            </div>
            <div className="zpl-toolbar">
              {num('x')}
              {num('y')}
              {num('w')}
              {num('h')}
              <span className="muted">of {src.width} × {src.height} px</span>
              <select className="option-input" style={{ width: 'auto' }} value={format} onChange={(e) => setFormat(e.target.value)} aria-label="Format">
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPEG</option>
                <option value="image/webp">WebP</option>
                <option value="image/bmp">BMP</option>
              </select>
              <button type="button" className="btn btn-primary btn-sm" onClick={save}>
                <Download size={14} /> Download crop
              </button>
            </div>
          </>
        )}
      </section>
      <div className="zpl-stage crop-stage">
        {src ? (
          <canvas ref={previewRef} className="crop-canvas" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => (drag.current = null)} aria-label="Crop area: drag to select" />
        ) : (
          <div className="muted">Open or paste an image to start.</div>
        )}
      </div>
    </div>
  );
}
