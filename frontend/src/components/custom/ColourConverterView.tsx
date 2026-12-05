import { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Check, Copy, Dices, Pipette } from 'lucide-react';
import { contrast, randomNiceColour, textOn } from '../../utils/colour';
import { formats, parseColour, toHex, type RGBA } from '../../utils/colour-convert';

const KEY = 'dev-toolbench:colour-converter-v1';

interface Saved {
  text: string;
  bg: string;
}

function load(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null;
    if (s && typeof s.text === 'string' && typeof s.bg === 'string') return s;
  } catch {
    /* ignore */
  }
  return { text: '#3b82f6', bg: '#ffffff' };
}

type Dropper = new () => { open(): Promise<{ sRGBHex: string }> };
const dropper = (typeof window !== 'undefined' && (window as unknown as { EyeDropper?: Dropper }).EyeDropper) || null;

/** A colour seen over a background (alpha blended), as hex. */
function over(c: RGBA, bg: RGBA): string {
  const m = (a: number, b: number) => a * c.a + b * (1 - c.a);
  return toHex({ r: m(c.r, bg.r), g: m(c.g, bg.g), b: m(c.b, bg.b), a: 1 });
}

function Badge({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return <span className={`cc-badge ${ok ? 'is-ok' : 'is-bad'}`}>{ok ? '✓' : '✕'} {children}</span>;
}

export default function ColourConverterView() {
  const [saved] = useState(load);
  const [text, setText] = useState(saved.text);
  const [bgText, setBgText] = useState(saved.bg);
  const [last, setLast] = useState<RGBA>(() => parseColour(saved.text) ?? { r: 59, g: 130, b: 246, a: 1 });
  const [lastBg, setLastBg] = useState<RGBA>(() => parseColour(saved.bg) ?? { r: 255, g: 255, b: 255, a: 1 });
  const [copied, setCopied] = useState<string | null>(null);

  const parsed = parseColour(text);
  const parsedBg = parseColour(bgText);
  useEffect(() => {
    if (parsed) setLast(parsed);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (parsedBg) setLastBg({ ...parsedBg, a: 1 });
  }, [bgText]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify({ text, bg: bgText }));
  }, [text, bgText]);

  const c = last;
  const hex = toHex(c);
  const list = useMemo(() => formats(c), [c]);
  const bgHex = toHex(lastBg);
  const seen = over(c, lastBg);
  const ratio = contrast(seen, bgHex);
  const r2 = Math.floor(ratio * 100) / 100;

  const copy = (v: string) => {
    void navigator.clipboard?.writeText(v);
    setCopied(v);
    setTimeout(() => setCopied((x) => (x === v ? null : x)), 1100);
  };
  const write = (next: RGBA) => (next.a < 1 ? formats(next).find((f) => f.label === 'RGBA')!.value : toHex(next));
  const setColour = (next: RGBA) => setText(write(next));
  const setAlpha = (a: number) => setText(write({ ...c, a }));
  const pick = async (setter: (v: string) => void) => {
    if (!dropper) return;
    try {
      setter((await new dropper().open()).sRGBHex);
    } catch {
      /* cancelled */
    }
  };

  const groups: { name: string; items: typeof list }[] = [
    { name: 'CSS', items: list.filter((f) => f.group === 'CSS') },
    { name: 'Other models', items: list.filter((f) => f.group === 'Other') },
    { name: 'In code', items: list.filter((f) => f.group === 'Code') },
  ];
  const fg = textOn(seen);

  return (
    <div className="tool-view">
      <section className="options-panel cc-panel">
        <div className="cc-top">
          <div className="cc-swatch-wrap" aria-hidden>
            <div className="cc-swatch" style={{ background: `rgba(${c.r}, ${c.g}, ${c.b}, ${c.a})`, color: textOn(over(c, { r: 255, g: 255, b: 255, a: 1 })) }}>
              <span className="cc-swatch-hex">{c.a < 1 ? `${hex} · ${Math.round(c.a * 100)}%` : hex}</span>
            </div>
          </div>
          <div className="cc-controls">
            <label className="cc-label" htmlFor="cc-in">
              Colour <span className="hint">— paste HEX, RGB(A), HSL(A), HSV, HWB, CMYK, a CSS name or 0xAARRGGBB</span>
            </label>
            <div className="cc-row">
              <input type="color" className="cc-picker" value={hex} onChange={(e) => setColour({ ...parseColour(e.target.value)!, a: c.a })} aria-label="Pick a colour" />
              <input
                id="cc-in"
                className={`option-input cc-text ${parsed ? '' : 'is-invalid'}`}
                value={text}
                spellCheck={false}
                onChange={(e) => setText(e.target.value)}
                placeholder="#3b82f6"
              />
              {dropper && (
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => void pick(setText)} title="Pick a colour from the screen">
                  <Pipette size={15} />
                </button>
              )}
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setText(randomNiceColour())} title="Random colour">
                <Dices size={15} />
              </button>
            </div>
            {!parsed && text.trim() && <div className="cc-err">Not a colour I can read yet. Try #3b82f6, rgb(59 130 246), hsl(217 91% 60%) or “tomato”.</div>}
            <div className="cc-alpha">
              <span className="cc-label">Opacity</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(c.a * 100)}
                onChange={(e) => setAlpha(Number(e.target.value) / 100)}
                style={{ background: `linear-gradient(to right, rgba(${c.r},${c.g},${c.b},0), rgb(${c.r},${c.g},${c.b})), repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0 0 / 12px 12px` }}
                aria-label="Opacity"
              />
              <span className="cc-alpha-val">{Math.round(c.a * 100)}%</span>
            </div>
            <div className="cc-onbg">
              <div style={{ background: '#ffffff' }}>
                <span style={{ background: `rgba(${c.r}, ${c.g}, ${c.b}, ${c.a})` }} />
                On white
              </div>
              <div style={{ background: '#111318', color: '#e5e7eb' }}>
                <span style={{ background: `rgba(${c.r}, ${c.g}, ${c.b}, ${c.a})` }} />
                On dark
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="options-panel cc-panel">
        <div className="cc-groups">
          {groups.map((g) => (
            <div key={g.name} className="cc-group">
              <div className="cc-group-name">{g.name}</div>
              {g.items.map((f) => (
                <button key={f.label} type="button" className="cc-format" onClick={() => copy(f.value)} title="Click to copy">
                  <span className="cc-format-label">{f.label}</span>
                  <code className="cc-format-value">{f.value}</code>
                  <span className="cc-format-copy">{copied === f.value ? <Check size={14} /> : <Copy size={14} />}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section className="options-panel cc-panel">
        <div className="cc-contrast-head">
          <div>
            <div className="pl-title">Contrast check (WCAG 2)</div>
            <div className="hint">This colour as text on a background. Transparent colours are blended over the background first.</div>
          </div>
          <div className="cc-row">
            <span className="cc-label">Background</span>
            <input type="color" className="cc-picker" value={bgHex} onChange={(e) => setBgText(e.target.value)} aria-label="Pick a background colour" />
            <input className={`option-input cc-bg ${parsedBg ? '' : 'is-invalid'}`} value={bgText} spellCheck={false} onChange={(e) => setBgText(e.target.value)} aria-label="Background colour" />
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              title="Swap text and background"
              onClick={() => {
                setText(bgHex);
                setBgText(hex);
              }}
            >
              <ArrowLeftRight size={15} /> Swap
            </button>
          </div>
        </div>
        <div className="cc-contrast">
          <div className="cc-sample" style={{ background: bgHex, color: `rgba(${c.r}, ${c.g}, ${c.b}, ${c.a})` }}>
            <div className="cc-sample-big">Large heading text</div>
            <div className="cc-sample-small">Body text at normal size. The quick brown fox jumps over the lazy dog.</div>
          </div>
          <div className="cc-score">
            <div className="cc-ratio" style={{ background: seen, color: fg }}>
              {r2.toFixed(2)}
              <span>: 1</span>
            </div>
            <div className="cc-badges">
              <Badge ok={ratio >= 4.5}>AA normal text (4.5)</Badge>
              <Badge ok={ratio >= 3}>AA large text (3)</Badge>
              <Badge ok={ratio >= 7}>AAA normal text (7)</Badge>
              <Badge ok={ratio >= 4.5}>AAA large text (4.5)</Badge>
              <Badge ok={ratio >= 3}>Icons and borders (3)</Badge>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
