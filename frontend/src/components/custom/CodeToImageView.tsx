import { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';

interface BackgroundPreset {
  id: string;
  label: string;
  from: string;
  to: string;
}

const BACKGROUNDS: BackgroundPreset[] = [
  { id: 'ocean', label: 'Ocean', from: '#2563eb', to: '#7c3aed' },
  { id: 'sunset', label: 'Sunset', from: '#f97316', to: '#db2777' },
  { id: 'emerald', label: 'Emerald', from: '#059669', to: '#0284c7' },
  { id: 'midnight', label: 'Midnight', from: '#1e293b', to: '#0f172a' },
  { id: 'amber', label: 'Amber', from: '#f59e0b', to: '#ef4444' },
];

const DEFAULT_CODE = `function greet(name: string): string {
  const message = \`Hello, \${name}!\`;
  return message;
}

console.log(greet('Dev Toolbench'));`;

interface Token {
  text: string;
  color: string;
}

const KEYWORDS = new Set([
  'const',
  'let',
  'var',
  'function',
  'return',
  'if',
  'else',
  'for',
  'while',
  'import',
  'export',
  'from',
  'type',
  'interface',
  'async',
  'await',
  'class',
  'new',
  'true',
  'false',
  'null',
  'undefined',
  'def',
  'print',
]);

function tokenizeLine(line: string, darkCard: boolean): Token[] {
  const palette = darkCard
    ? {
        plain: '#e2e8f0',
        keyword: '#c084fc',
        string: '#86efac',
        comment: '#64748b',
        number: '#fbbf24',
        type: '#38bdf8',
      }
    : {
        plain: '#1e293b',
        keyword: '#7c3aed',
        string: '#15803d',
        comment: '#94a3b8',
        number: '#d97706',
        type: '#0284c7',
      };

  const tokens: Token[] = [];
  const regex = /(\/\/.*$|#.*$|`[^`]*`|'[^']*'|"[^"]*"|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*\b)/g;
  let lastIndex = 0;

  for (const match of line.matchAll(regex)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      tokens.push({ text: line.slice(lastIndex, idx), color: palette.plain });
    }
    const word = match[0];
    let color = palette.plain;
    if (word.startsWith('//') || word.startsWith('#')) {
      color = palette.comment;
    } else if (word.startsWith("'") || word.startsWith('"') || word.startsWith('`')) {
      color = palette.string;
    } else if (/^\d/.test(word)) {
      color = palette.number;
    } else if (KEYWORDS.has(word)) {
      color = palette.keyword;
    } else if (/^[A-Z]/.test(word)) {
      color = palette.type;
    }
    tokens.push({ text: word, color });
    lastIndex = idx + word.length;
  }

  if (lastIndex < line.length) {
    tokens.push({ text: line.slice(lastIndex), color: palette.plain });
  }

  return tokens;
}

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export default function CodeToImageView() {
  const [code, setCode] = useState(DEFAULT_CODE);
  const [title, setTitle] = useState('snippet.ts');
  const [bgId, setBgId] = useState('ocean');
  const [darkCard, setDarkCard] = useState(true);
  const [padding, setPadding] = useState(40);
  const [fontSize, setFontSize] = useState(14);
  const [showLineNumbers, setShowLineNumbers] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const lines = (code || ' ').split('\n');
    const scale = 2;
    const lineHeight = Math.round(fontSize * 1.55);
    const fontFamily = 'ui-monospace, "Cascadia Code", Consolas, monospace';
    ctx.font = `${fontSize}px ${fontFamily}`;

    const lineNumWidth = showLineNumbers
      ? ctx.measureText(String(lines.length)).width + 20
      : 0;

    let maxLineWidth = 280;
    for (const line of lines) {
      const w = ctx.measureText(line).width;
      if (w > maxLineWidth) maxLineWidth = w;
    }

    const cardPadX = 24;
    const cardPadBottom = 22;
    const headerHeight = 40;
    const cardWidth = Math.ceil(Math.min(1080, maxLineWidth + lineNumWidth + cardPadX * 2));
    const cardHeight = Math.ceil(headerHeight + lines.length * lineHeight + cardPadBottom);

    const totalWidth = cardWidth + padding * 2;
    const totalHeight = cardHeight + padding * 2;

    canvas.width = totalWidth * scale;
    canvas.height = totalHeight * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    const preset = BACKGROUNDS.find((b) => b.id === bgId) ?? BACKGROUNDS[0];
    const grad = ctx.createLinearGradient(0, 0, totalWidth, totalHeight);
    grad.addColorStop(0, preset.from);
    grad.addColorStop(1, preset.to);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, totalWidth, totalHeight);

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = darkCard ? '#181825' : '#ffffff';
    drawRoundRect(ctx, padding, padding, cardWidth, cardHeight, 12);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = darkCard ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.12)';
    ctx.lineWidth = 1;
    drawRoundRect(ctx, padding, padding, cardWidth, cardHeight, 12);
    ctx.stroke();

    // Traffic lights
    const dots = ['#ff5f56', '#ffbd2e', '#27c93f'];
    dots.forEach((color, i) => {
      ctx.beginPath();
      ctx.arc(padding + 20 + i * 20, padding + 20, 6, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    });

    // Window title
    if (title.trim()) {
      ctx.font = '500 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = darkCard ? '#94a3b8' : '#64748b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title.trim(), padding + cardWidth / 2, padding + 20);
    }

    // Code lines
    ctx.font = `${fontSize}px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    lines.forEach((line, idx) => {
      const y = padding + headerHeight + idx * lineHeight;
      let x = padding + cardPadX;

      if (showLineNumbers) {
        ctx.fillStyle = darkCard ? '#475569' : '#94a3b8';
        ctx.fillText(String(idx + 1).padStart(String(lines.length).length, ' '), x, y);
        x += lineNumWidth;
      }

      const tokens = tokenizeLine(line, darkCard);
      for (const tok of tokens) {
        ctx.fillStyle = tok.color;
        ctx.fillText(tok.text, x, y);
        x += ctx.measureText(tok.text).width;
      }
    });
  }, [code, title, bgId, darkCard, padding, fontSize, showLineNumbers]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(title.trim() || 'code-snippet').replace(/[^a-z0-9._-]+/gi, '_')}.png`;
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  return (
    <div className="tool-view">
      <section className="options-bar" aria-label="Card styling options">
        <div className="options-grid">
          <label className="option-item">
            <span className="option-label">Title</span>
            <input
              type="text"
              className="option-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="snippet.ts"
            />
          </label>

          <label className="option-item">
            <span className="option-label">Background</span>
            <select
              className="option-input"
              value={bgId}
              onChange={(e) => setBgId(e.target.value)}
            >
              {BACKGROUNDS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>
          </label>

          <label className="option-item">
            <span className="option-label">Card Theme</span>
            <select
              className="option-input"
              value={darkCard ? 'dark' : 'light'}
              onChange={(e) => setDarkCard(e.target.value === 'dark')}
            >
              <option value="dark">Dark</option>
              <option value="light">Light</option>
            </select>
          </label>

          <label className="option-item">
            <span className="option-label">Padding</span>
            <select
              className="option-input"
              value={padding}
              onChange={(e) => setPadding(Number(e.target.value))}
            >
              <option value={24}>24 px</option>
              <option value={40}>40 px</option>
              <option value={64}>64 px</option>
            </select>
          </label>

          <label className="option-item">
            <span className="option-label">Font</span>
            <input
              type="number"
              className="option-input option-number"
              min={11}
              max={22}
              value={fontSize}
              onChange={(e) => setFontSize(Math.max(11, Math.min(22, Number(e.target.value) || 14)))}
            />
          </label>

          <label className="option-item option-checkbox">
            <input
              type="checkbox"
              checked={showLineNumbers}
              onChange={(e) => setShowLineNumbers(e.target.checked)}
            />
            <span className="option-label">Line numbers</span>
          </label>
        </div>

        <button type="button" className="btn btn-primary btn-sm" onClick={handleDownload}>
          <Download size={14} />
          <span>Download PNG</span>
        </button>
      </section>

      <div className="panes">
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">Code</span>
          </div>
          <textarea
            className="code-textarea"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Paste code snippet..."
            spellCheck={false}
            aria-label="Code"
          />
        </section>

        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">Card Preview</span>
          </div>
          <div
            className="custom-scroll-pane"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <canvas
              ref={canvasRef}
              style={{ maxWidth: '100%', height: 'auto', borderRadius: 8 }}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
