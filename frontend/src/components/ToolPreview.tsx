import { useState, type CSSProperties } from 'react';
import { Check, X } from 'lucide-react';
import type { ToolPreview } from '../tools/types';

/** Black or white, whichever reads better on this colour (used for swatch labels). */
function labelColour(css: string): string {
  const m = /^#([0-9a-f]{6})$/i.exec(css.trim());
  if (!m) return 'var(--text)';
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#111' : '#fff';
}

const camel = (k: string) => k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

function Swatch({ value, label }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="pv-swatch"
      style={{ background: value, color: labelColour(value) }}
      title={`${value}: click to copy`}
      onClick={() => {
        void navigator.clipboard?.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1000);
      }}
    >
      {label && <span className="pv-swatch-label">{label}</span>}
      <span className="pv-swatch-value">{copied ? 'Copied' : value}</span>
    </button>
  );
}

function Verdict({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className={`pv-verdict ${ok ? 'pv-pass' : 'pv-fail'}`}>
      {ok ? <Check size={12} /> : <X size={12} />} {label}
    </span>
  );
}

export function ToolPreviewView({ preview }: { preview: ToolPreview }) {
  const [backdrop, setBackdrop] = useState<'light' | 'dark' | 'checker'>('light');

  return (
    <section className="options-panel pv" aria-label="Preview">
      <div className="pv-head">
        <span className="options-group-title">Preview</span>
        {preview.kind === 'box' && (
          <div className="seg" role="group" aria-label="Background">
            {(['light', 'dark', 'checker'] as const).map((b) => (
              <button key={b} type="button" className={backdrop === b ? 'seg-active' : ''} onClick={() => setBackdrop(b)}>
                {b === 'checker' ? 'Transparent' : b === 'light' ? 'Light' : 'Dark'}
              </button>
            ))}
          </div>
        )}
      </div>

      {preview.kind === 'swatches' && (
        <div className="pv-rows">
          {preview.rows.map((row, i) => (
            <div key={i} className="pv-row">
              {row.label && <div className="pv-row-label">{row.label}</div>}
              <div className="pv-swatches">
                {row.colours.map((c, j) => (
                  <Swatch key={j} value={c.value} label={c.label} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {preview.kind === 'box' && (
        <div className={`pv-stage pv-${backdrop}`}>
          <div className="pv-box" style={Object.fromEntries(Object.entries(preview.style).map(([k, v]) => [camel(k), v])) as CSSProperties}>
            {preview.text}
          </div>
        </div>
      )}

      {preview.kind === 'contrast' && (
        <div className="pv-contrast">
          {[
            [preview.a, preview.b],
            [preview.b, preview.a],
          ].map(([fg, bg], i) => (
            <div key={i} className="pv-sample" style={{ color: fg, background: bg }}>
              <div className="pv-sample-big">Large heading text</div>
              <div className="pv-sample-small">Normal body text. The quick brown fox jumps over the lazy dog.</div>
              <div className="pv-sample-tiny">
                {fg} on {bg}
              </div>
            </div>
          ))}
          <div className="pv-verdicts">
            <strong>{preview.ratio.toFixed(2)}:1</strong>
            <Verdict ok={preview.ratio >= 4.5} label="AA normal text" />
            <Verdict ok={preview.ratio >= 3} label="AA large text" />
            <Verdict ok={preview.ratio >= 7} label="AAA normal text" />
            <Verdict ok={preview.ratio >= 4.5} label="AAA large text" />
          </div>
        </div>
      )}
    </section>
  );
}
