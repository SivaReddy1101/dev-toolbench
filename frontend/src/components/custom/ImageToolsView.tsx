import { useEffect, useRef, useState } from 'react';
import { canvasToBlobAny } from '../../utils/image-encode';
import { Check, Download, Lock, Unlock, Upload } from 'lucide-react';

type ImageFormat = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/bmp' | 'image/x-icon';
type VisionFilter = 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'grayscale';

interface DominantColour {
  hex: string;
  rgb: string;
  percent: number;
}

const VISION_MATRICES: Record<Exclude<VisionFilter, 'none'>, readonly number[]> = {
  protanopia: [0.567, 0.433, 0, 0.558, 0.442, 0, 0, 0.242, 0.758],
  deuteranopia: [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7],
  tritanopia: [0.95, 0.05, 0, 0, 0.433, 0.567, 0, 0.475, 0.525],
  grayscale: [0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722],
};

function toHex(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0');
}

function extractDominantColours(img: HTMLImageElement, count = 6): DominantColour[] {
  const sampleSize = 64;
  const offscreen = document.createElement('canvas');
  offscreen.width = sampleSize;
  offscreen.height = sampleSize;
  const ctx = offscreen.getContext('2d');
  if (!ctx) return [];

  ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
  const { data } = ctx.getImageData(0, 0, sampleSize, sampleSize);

  const buckets = new Map<string, { r: number; g: number; b: number; count: number }>();
  let totalPixels = 0;

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 128) continue;
    totalPixels++;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const qr = Math.round(r / 24) * 24;
    const qg = Math.round(g / 24) * 24;
    const qb = Math.round(b / 24) * 24;
    const key = `${qr},${qg},${qb}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.r += r;
      existing.g += g;
      existing.b += b;
      existing.count += 1;
    } else {
      buckets.set(key, { r, g, b, count: 1 });
    }
  }

  if (totalPixels === 0) return [];

  return Array.from(buckets.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, count)
    .map((bucket) => {
      const r = Math.round(bucket.r / bucket.count);
      const g = Math.round(bucket.g / bucket.count);
      const b = Math.round(bucket.b / bucket.count);
      return {
        hex: `#${toHex(r)}${toHex(g)}${toHex(b)}`,
        rgb: `rgb(${r}, ${g}, ${b})`,
        percent: Math.round((bucket.count / totalPixels) * 1000) / 10,
      };
    });
}

function applyVisionFilter(ctx: CanvasRenderingContext2D, width: number, height: number, filter: VisionFilter) {
  if (filter === 'none') return;
  const matrix = VISION_MATRICES[filter];
  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    d[i] = Math.min(255, Math.max(0, Math.round(r * matrix[0] + g * matrix[1] + b * matrix[2])));
    d[i + 1] = Math.min(255, Math.max(0, Math.round(r * matrix[3] + g * matrix[4] + b * matrix[5])));
    d[i + 2] = Math.min(255, Math.max(0, Math.round(r * matrix[6] + g * matrix[7] + b * matrix[8])));
  }

  ctx.putImageData(imgData, 0, 0);
}

export default function ImageToolsView() {
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState('image');
  const [origWidth, setOrigWidth] = useState(0);
  const [origHeight, setOrigHeight] = useState(0);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [lockAspect, setLockAspect] = useState(true);
  const [format, setFormat] = useState<ImageFormat>('image/png');
  const [quality, setQuality] = useState(0.9);
  const [visionFilter, setVisionFilter] = useState<VisionFilter>('none');
  const [palette, setPalette] = useState<DominantColour[]>([]);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [estimatedSize, setEstimatedSize] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const loadImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPEG, WebP, SVG, GIF).');
      return;
    }

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      setError(null);
      setImageEl(img);
      setFileName(file.name.replace(/\.[^.]+$/, '') || 'image');
      setOrigWidth(img.naturalWidth);
      setOrigHeight(img.naturalHeight);
      setWidth(img.naturalWidth);
      setHeight(img.naturalHeight);
      setPalette(extractDominantColours(img));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError(`Could not decode image "${file.name}".`);
    };
    img.src = url;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageEl || width <= 0 || height <= 0) return;

    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (format === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
    } else {
      ctx.clearRect(0, 0, width, height);
    }

    ctx.drawImage(imageEl, 0, 0, width, height);
    applyVisionFilter(ctx, width, height, visionFilter);

    void canvasToBlobAny(canvas, format, quality)
      .then((blob) => {
        const kb = blob.size / 1024;
        setEstimatedSize(kb < 1024 ? `${kb.toFixed(1)} KB` : `${(kb / 1024).toFixed(2)} MB`);
      })
      .catch(() => setEstimatedSize(''));
  }, [imageEl, width, height, format, quality, visionFilter]);

  const handleWidthChange = (nextW: number) => {
    const clamped = Math.max(1, Math.min(8192, nextW || 1));
    setWidth(clamped);
    if (lockAspect && origWidth > 0 && origHeight > 0) {
      setHeight(Math.max(1, Math.round((clamped * origHeight) / origWidth)));
    }
  };

  const handleHeightChange = (nextH: number) => {
    const clamped = Math.max(1, Math.min(8192, nextH || 1));
    setHeight(clamped);
    if (lockAspect && origWidth > 0 && origHeight > 0) {
      setWidth(Math.max(1, Math.round((clamped * origWidth) / origHeight)));
    }
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas || !imageEl) return;
    const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/bmp': 'bmp', 'image/x-icon': 'ico' }[format];
    void canvasToBlobAny(canvas, format, quality).then((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fileName}-${width}x${height}.${ext}`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    });
  };

  const handleCopyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      window.setTimeout(() => setCopiedHex(null), 1200);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="tool-view">
      <section className="options-bar" aria-label="Image controls">
        <div className="options-grid">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label="Choose an image"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) loadImageFile(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={14} />
            <span>Load Image</span>
          </button>

          <label className="option-item">
            <span className="option-label">W</span>
            <input
              type="number"
              className="option-input option-number"
              min={1}
              max={8192}
              value={width || ''}
              disabled={!imageEl}
              onChange={(e) => handleWidthChange(Number(e.target.value))}
            />
          </label>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setLockAspect((v) => !v)}
            title={lockAspect ? 'Aspect ratio locked' : 'Aspect ratio unlocked'}
            disabled={!imageEl}
          >
            {lockAspect ? <Lock size={14} /> : <Unlock size={14} />}
          </button>

          <label className="option-item">
            <span className="option-label">H</span>
            <input
              type="number"
              className="option-input option-number"
              min={1}
              max={8192}
              value={height || ''}
              disabled={!imageEl}
              onChange={(e) => handleHeightChange(Number(e.target.value))}
            />
          </label>

          <label className="option-item">
            <span className="option-label">Format</span>
            <select
              className="option-input"
              value={format}
              onChange={(e) => setFormat(e.target.value as ImageFormat)}
            >
              <option value="image/png">PNG</option>
              <option value="image/jpeg">JPEG</option>
              <option value="image/webp">WebP</option>
              <option value="image/bmp">BMP (Windows bitmap)</option>
              <option value="image/x-icon">ICO (Windows icon, max 256×256)</option>
            </select>
          </label>

          {(format === 'image/jpeg' || format === 'image/webp') && (
            <label className="option-item">
              <span className="option-label">Quality ({Math.round(quality * 100)}%)</span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
              />
            </label>
          )}

          <label className="option-item">
            <span className="option-label">Vision</span>
            <select
              className="option-input"
              value={visionFilter}
              onChange={(e) => setVisionFilter(e.target.value as VisionFilter)}
            >
              <option value="none">Normal</option>
              <option value="protanopia">Protanopia (Red-blind)</option>
              <option value="deuteranopia">Deuteranopia (Green-blind)</option>
              <option value="tritanopia">Tritanopia (Blue-blind)</option>
              <option value="grayscale">Grayscale</option>
            </select>
          </label>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={handleDownload}
          disabled={!imageEl}
        >
          <Download size={14} />
          <span>Download</span>
        </button>
      </section>

      {error && (
        <div className="inline-error" role="alert">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className="panes">
        <section
          className="pane"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files?.[0];
            if (file) loadImageFile(file);
          }}
        >
          <div className="pane-header">
            <div className="pane-title-group">
              <span className="pane-title">Canvas Preview</span>
              {imageEl && (
                <span className="pane-info">
                  {origWidth}×{origHeight} → {width}×{height} {estimatedSize && `(${estimatedSize})`}
                </span>
              )}
            </div>
          </div>
          <div className="custom-scroll-pane" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {imageEl ? (
              <canvas
                ref={canvasRef}
                style={{
                  maxWidth: '100%',
                  maxHeight: '420px',
                  objectFit: 'contain',
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                }}
              />
            ) : (
              <div style={{ textAlign: 'center', padding: 24 }}>
                <p className="muted-hint">Load or drop an image here to resize, convert, and inspect colours.</p>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Choose Image
                </button>
              </div>
            )}
          </div>
        </section>

        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">Dominant Colour Palette</span>
            <span className="pane-info">Click swatch to copy hex</span>
          </div>
          <div className="custom-scroll-pane">
            {palette.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {palette.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    className="btn"
                    onClick={() => void handleCopyHex(c.hex)}
                    style={{
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      width: '100%',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                      <span
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 4,
                          background: c.hex,
                          border: '1px solid var(--border)',
                          display: 'inline-block',
                        }}
                      />
                      <code style={{ fontFamily: 'ui-monospace, Consolas, monospace' }}>{c.hex}</code>
                      <span className="muted-hint">{c.rgb}</span>
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <span className="muted-hint">{c.percent}%</span>
                      {copiedHex === c.hex && <Check size={14} />}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="muted-hint empty-centre">Load an image to extract its dominant colours.</div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
