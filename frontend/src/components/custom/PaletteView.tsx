import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Dices, Lock, Pipette, Undo2, Unlock } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import { contrast, normHex, randomNiceColour, textOn } from '../../utils/colour';
import { HARMONIES, exportColours, generatePalette, harmony, scale, type ExportFormat, type PaletteMode, type PaletteSlot } from '../../utils/palette';

const KEY = 'dev-toolbench:palette-v1';

interface Saved {
  slots: PaletteSlot[];
  mode: PaletteMode;
  base: string;
  name: string;
}

function load(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null;
    if (s && Array.isArray(s.slots) && s.slots.length === 5 && normHex(s.base)) return s;
  } catch {
    /* ignore */
  }
  return {
    slots: generatePalette(Array.from({ length: 5 }, () => ({ hex: '#000000', locked: false })), 'surprise'),
    mode: 'surprise',
    base: '#3b82f6',
    name: 'brand',
  };
}

function useCopied(): [string | null, (text: string) => void] {
  const [copied, setCopied] = useState<string | null>(null);
  return [
    copied,
    (text: string) => {
      void navigator.clipboard?.writeText(text);
      setCopied(text);
      setTimeout(() => setCopied((c) => (c === text ? null : c)), 1000);
    },
  ];
}

/** Hex text box that only commits a valid colour. */
function HexInput({ value, onChange, label }: { value: string; onChange: (hex: string) => void; label: string }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <input
      className={`option-input gx-hex ${normHex(text) ? '' : 'is-invalid'}`}
      value={text}
      aria-label={label}
      spellCheck={false}
      onChange={(e) => {
        setText(e.target.value);
        const h = normHex(e.target.value);
        if (h) onChange(h);
      }}
      onBlur={() => setText(value)}
    />
  );
}

interface EyeDropperCtor {
  new (): { open(): Promise<{ sRGBHex: string }> };
}

export default function PaletteView() {
  const [state, setState] = useState<Saved>(load);
  const [history, setHistory] = useState<PaletteSlot[][]>([]);
  const [format, setFormat] = useState<ExportFormat>('css');
  const [what, setWhat] = useState<'palette' | 'scale' | 'both'>('both');
  const [copied, copy] = useCopied();
  const { slots, mode, base, name } = state;
  const dropper = (window as unknown as { EyeDropper?: EyeDropperCtor }).EyeDropper;

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);

  const patch = (p: Partial<Saved>) => setState((s) => ({ ...s, ...p }));
  const setSlots = (next: PaletteSlot[]) => {
    setHistory((h) => [...h.slice(-29), slots]);
    patch({ slots: next });
  };
  const generate = () => setSlots(generatePalette(slots, mode));
  const undo = () => {
    const prev = history[history.length - 1];
    if (!prev) return;
    setHistory((h) => h.slice(0, -1));
    patch({ slots: prev });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target instanceof HTMLElement ? e.target : null;
      const typing = t && (/INPUT|TEXTAREA|SELECT|BUTTON/.test(t.tagName) || t.isContentEditable);
      if (e.code === 'Space' && !typing && !e.repeat) {
        e.preventDefault();
        generate();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) {
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const scaleList = useMemo(() => scale(base), [base]);
  const safeName = name.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '') || 'brand';
  const exportText = useMemo(() => {
    const entries = [
      ...(what !== 'scale' ? slots.map((s, i) => ({ name: `color-${i + 1}`, hex: s.hex })) : []),
      ...(what !== 'palette' ? scaleList.map((s) => ({ name: `${safeName}-${s.step}`, hex: s.hex })) : []),
    ];
    return exportColours(entries, format);
  }, [slots, scaleList, safeName, format, what]);

  return (
    <div className="tool-view">
      {/* ---------- generator ---------- */}
      <section className="options-panel pl-panel">
        <div className="pl-head">
          <div>
            <div className="pl-title">Palette generator</div>
            <div className="gx-small muted">Press <kbd className="pl-kbd">Space</kbd> for a new palette. Lock the colours you like and they stay.</div>
          </div>
          <div className="pl-actions">
            <select className="option-input" value={mode} onChange={(e) => patch({ mode: e.target.value as PaletteMode })} aria-label="Palette style">
              <option value="surprise">Surprise me (a different scheme each time)</option>
              <option value="random">Any colours</option>
              {HARMONIES.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.label}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn-sm" onClick={undo} disabled={!history.length} title="Previous palette (Ctrl+Z)">
              <Undo2 size={14} /> Undo
            </button>
            <button type="button" className="btn btn-sm btn-primary" onClick={generate}>
              <Dices size={14} /> Generate
            </button>
          </div>
        </div>
        <p className="gx-small muted pl-modehint">{mode === 'surprise'
            ? 'Each press picks a new colour scheme and hue.'
            : mode === 'random'
              ? 'Any mix of colours.'
              : HARMONIES.find((h) => h.id === mode)?.hint + '.'}
          {slots.some((x) => x.locked) && (
            <>
              {' '}
              <strong>{slots.filter((x) => x.locked).length} locked</strong> — new colours are built around them.{' '}
              <button type="button" className="fg-linkbtn" onClick={() => patch({ slots: slots.map((x) => ({ ...x, locked: false })) })}>
                Unlock all
              </button>
            </>
          )}</p>

        <div className="pl-strip">
          {slots.map((s, i) => {
            const fg = textOn(s.hex);
            return (
              <div key={i} className={`pl-slot ${s.locked ? 'is-locked' : ''}`} style={{ background: s.hex, color: fg }}>
                <div className="pl-slot-tools">
                  <button
                    type="button"
                    className={`pl-icon ${s.locked ? 'is-on' : ''}`}
                    onClick={() => patch({ slots: slots.map((x, j) => (j === i ? { ...x, locked: !x.locked } : x)) })}
                    title={s.locked ? 'Unlock' : 'Lock (keep this colour)'}
                    aria-label={s.locked ? 'Unlock colour' : 'Lock colour'}
                    aria-pressed={s.locked}
                  >
                    {s.locked ? <Lock size={16} /> : <Unlock size={16} />}
                  </button>
                  <button type="button" className="pl-icon" onClick={() => copy(s.hex)} title="Copy hex" aria-label="Copy hex">
                    {copied === s.hex ? <Check size={16} /> : <Copy size={16} />}
                  </button>
                  <label className="pl-icon" title="Change this colour">
                    <Pipette size={16} />
                    <input
                      type="color"
                      value={s.hex}
                      onChange={(e) => patch({ slots: slots.map((x, j) => (j === i ? { hex: e.target.value, locked: true } : x)) })}
                      aria-label="Change colour"
                    />
                  </label>
                </div>
                <div className="pl-slot-info">
                  <div className="pl-hex">{s.hex.toUpperCase().slice(1)}</div>
                  {s.locked && <div className="pl-locked-tag"><Lock size={11} /> Locked</div>}
                  <button type="button" className="pl-use" style={{ color: fg, borderColor: fg }} onClick={() => patch({ base: s.hex })}>
                    Use for scale ↓
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ---------- from one colour ---------- */}
      <section className="options-panel pl-panel">
        <div className="pl-head">
          <div>
            <div className="pl-title">From one colour</div>
            <div className="gx-small muted">Colours that go with it, and lighter and darker versions for a design system.</div>
          </div>
          <div className="pl-actions">
            <label className="gx-swatch" style={{ background: base, color: textOn(base) }} title="Pick a colour">
              <input type="color" value={base} onChange={(e) => patch({ base: e.target.value })} aria-label="Pick base colour" />
              Pick
            </label>
            <HexInput value={base} onChange={(h) => patch({ base: h })} label="Base colour hex" />
            {dropper && (
              <button
                type="button"
                className="btn btn-sm"
                title="Pick a colour from anywhere on screen"
                onClick={async () => {
                  try {
                    const r = await new dropper().open();
                    patch({ base: r.sRGBHex.toLowerCase() });
                  } catch {
                    /* cancelled */
                  }
                }}
              >
                <Pipette size={14} /> From screen
              </button>
            )}
            <button type="button" className="btn btn-sm" onClick={() => patch({ base: randomNiceColour() })}>
              <Dices size={14} /> Random
            </button>
          </div>
        </div>

        <div className="pl-harmonies">
          {HARMONIES.map((h) => (
            <div key={h.id} className="pl-harmony">
              <div className="pl-harmony-name" title={h.hint}>
                {h.label}
              </div>
              <div className="pl-chips">
                {harmony(base, h.id).map((hex, i) => (
                  <button key={i} type="button" className="pl-chip" style={{ background: hex, color: textOn(hex) }} onClick={() => copy(hex)} title={`Copy ${hex}`}>
                    {copied === hex ? 'Copied' : hex.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="pl-scale-head">
          <span className="fg-label">Tints and shades</span>
          <span className="gx-small muted">Click to copy · the numbers show text contrast (AA needs 4.5)</span>
        </div>
        <div className="pl-scale">
          {scaleList.map((s) => {
            const fg = textOn(s.hex);
            return (
              <button key={s.step} type="button" className={`pl-step ${s.step === 500 ? 'is-base' : ''}`} style={{ background: s.hex, color: fg }} onClick={() => copy(s.hex)} title={`Copy ${s.hex}`}>
                <span className="pl-step-n">{s.step}</span>
                <span className="pl-step-hex">{copied === s.hex ? 'Copied' : s.hex.toUpperCase()}</span>
                <span className="pl-step-c">{contrast(s.hex, fg).toFixed(1)}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ---------- export ---------- */}
      <section className="options-panel fg-output">
        <div className="fg-outbar">
          <div className="seg" role="group" aria-label="Export format">
            {(
              [
                ['css', 'CSS variables'],
                ['scss', 'SCSS'],
                ['tailwind', 'Tailwind'],
                ['json', 'JSON'],
              ] as [ExportFormat, string][]
            ).map(([k, l]) => (
              <button key={k} type="button" className={format === k ? 'seg-active' : ''} onClick={() => setFormat(k)}>
                {l}
              </button>
            ))}
          </div>
          <div className="pl-actions">
            <select className="option-input" value={what} onChange={(e) => setWhat(e.target.value as typeof what)} aria-label="What to export">
              <option value="both">Palette and scale</option>
              <option value="palette">Palette only</option>
              <option value="scale">Scale only</option>
            </select>
            {what !== 'palette' && (
              <label className="gx-pos">
                <span className="gx-small muted">Scale name</span>
                <input className="option-input pl-name" value={name} onChange={(e) => patch({ name: e.target.value })} aria-label="Scale name" />
              </label>
            )}
            <CopyButton text={exportText} label="Copy" primary />
          </div>
        </div>
        <pre className="fg-code">{exportText}</pre>
      </section>
    </div>
  );
}
