import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { ArrowLeftRight, Dices, Plus, Trash2 } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import { normHex, textOn } from '../../utils/colour';
import {
  DEFAULT_GRADIENT,
  GRADIENT_PRESETS,
  colourAt,
  gradientCss,
  gradientDeclarations,
  gradientTailwind,
  parseGradient,
  randomGradient,
  sortedStops,
  type Gradient,
  type GradientType,
} from '../../utils/gradient';

const KEY = 'dev-toolbench:gradient-v1';
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function load(): Gradient {
  try {
    const g = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Gradient | null;
    if (g && Array.isArray(g.stops) && g.stops.length >= 2) return { ...DEFAULT_GRADIENT, ...g };
  } catch {
    /* ignore */
  }
  return DEFAULT_GRADIENT;
}

/** Hex text box that only commits a valid colour, so typing "#3b8" does not break the gradient. */
function HexInput({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const ok = normHex(text) !== null;
  return (
    <input
      className={`option-input gx-hex ${ok ? '' : 'is-invalid'}`}
      value={text}
      spellCheck={false}
      aria-label="Hex colour"
      onChange={(e) => {
        setText(e.target.value);
        const h = normHex(e.target.value);
        if (h) onChange(h);
      }}
      onBlur={() => setText(value)}
    />
  );
}

/** Round dial for the angle; drag it or click a point on it. */
function AngleDial({ angle, onChange }: { angle: number; onChange: (a: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const fromEvent = (e: RPointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    let a = (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI + 90;
    a = Math.round((a + 360) % 360);
    const snap = Math.round(a / 45) * 45;
    if (Math.abs(snap - a) <= 4) a = snap % 360;
    onChange(a);
  };
  return (
    <div
      ref={ref}
      className="gx-dial"
      role="slider"
      aria-label="Angle"
      aria-valuenow={angle}
      aria-valuemin={0}
      aria-valuemax={359}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onChange((angle + (e.shiftKey ? 15 : 1)) % 360);
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onChange((angle + 360 - (e.shiftKey ? 15 : 1)) % 360);
      }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        fromEvent(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) fromEvent(e);
      }}
    >
      <div className="gx-dial-hand" style={{ transform: `rotate(${angle}deg)` }} />
      <span className="gx-dial-text">{angle}°</span>
    </div>
  );
}

const DIRECTIONS: [number, string][] = [
  [315, '↖'], [0, '↑'], [45, '↗'],
  [270, '←'], [-1, ''], [90, '→'],
  [225, '↙'], [180, '↓'], [135, '↘'],
];
const CENTRES: [number, number][] = [
  [0, 0], [50, 0], [100, 0],
  [0, 50], [50, 50], [100, 50],
  [0, 100], [50, 100], [100, 100],
];

export default function GradientView() {
  const [g, setG] = useState<Gradient>(load);
  const [selected, setSelected] = useState<number>(() => load().stops[0].id);
  const [out, setOut] = useState<'css' | 'tailwind'>('css');
  const [fallback, setFallback] = useState(true);
  const [paste, setPaste] = useState('');
  const [pasteError, setPasteError] = useState('');
  const barRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: number; moved: boolean } | null>(null);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(g));
  }, [g]);

  const set = (patch: Partial<Gradient>) => setG((cur) => ({ ...cur, ...patch }));
  const css = gradientCss(g);
  const stops = sortedStops(g);
  const sel = g.stops.find((s) => s.id === selected) ?? g.stops[0];
  const updateStop = (id: number, patch: Partial<{ colour: string; pos: number }>) =>
    setG((cur) => ({ ...cur, stops: cur.stops.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
  const removeStop = (id: number) => {
    if (g.stops.length <= 2) return;
    const rest = g.stops.filter((s) => s.id !== id);
    setG({ ...g, stops: rest });
    setSelected(rest[0].id);
  };
  const addStop = (pos: number) => {
    const id = Math.max(...g.stops.map((s) => s.id)) + 1;
    setG({ ...g, stops: [...g.stops, { id, pos: Math.round(pos), colour: colourAt(g, pos) }] });
    setSelected(id);
  };
  const addInBiggestGap = () => {
    let best = { gap: -1, at: 50 };
    for (let i = 0; i < stops.length - 1; i++) {
      const gap = stops[i + 1].pos - stops[i].pos;
      if (gap > best.gap) best = { gap, at: stops[i].pos + gap / 2 };
    }
    addStop(best.at);
  };
  const randomise = () => {
    const r = randomGradient(Math.random, g);
    setG(r);
    setSelected(r.stops[0].id);
  };
  const applyCss = (text: string) => {
    const p = parseGradient(text);
    if (!p) return false;
    setG(p);
    setSelected(p.stops[0].id);
    return true;
  };

  // Space bar = new random gradient (like palette tools), unless typing in a field
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target instanceof HTMLElement ? e.target : null;
      const typing = t && (/INPUT|TEXTAREA|SELECT|BUTTON/.test(t.tagName) || t.isContentEditable || t.getAttribute('role') === 'slider');
      if (e.code === 'Space' && !typing && !e.repeat) {
        e.preventDefault();
        randomise();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const posFromBar = (clientX: number) => {
    const r = barRef.current!.getBoundingClientRect();
    return clamp(((clientX - r.left) / r.width) * 100, 0, 100);
  };

  const moveCentre = (e: RPointerEvent) => {
    const r = previewRef.current!.getBoundingClientRect();
    set({ x: Math.round(clamp(((e.clientX - r.left) / r.width) * 100, 0, 100)), y: Math.round(clamp(((e.clientY - r.top) / r.height) * 100, 0, 100)) });
  };

  const outText = useMemo(() => (out === 'css' ? gradientDeclarations(g, fallback) : gradientTailwind(g)), [g, out, fallback]);

  return (
    <div className="tool-view">
      <section className="options-panel gx-top">
        <div className="gx-presets">
          <span className="muted gx-small">Start from</span>
          {GRADIENT_PRESETS.map((p) => (
            <button key={p.name} type="button" className="gx-preset" style={{ background: p.css }} title={p.name} aria-label={p.name} onClick={() => applyCss(p.css)} />
          ))}
          <button type="button" className="btn btn-sm" onClick={randomise} title="Random gradient (Space)">
            <Dices size={14} /> Random <kbd>Space</kbd>
          </button>
        </div>
      </section>

      <div className="gx-layout">
        <section className="options-panel gx-stage-panel">
          <div
            ref={previewRef}
            className={`gx-preview ${g.type !== 'linear' ? 'is-movable' : ''}`}
            style={{ backgroundImage: css }}
            onPointerDown={(e) => {
              if (g.type === 'linear') return;
              e.currentTarget.setPointerCapture(e.pointerId);
              moveCentre(e);
            }}
            onPointerMove={(e) => {
              if (g.type !== 'linear' && e.currentTarget.hasPointerCapture(e.pointerId)) moveCentre(e);
            }}
          >
            {g.type !== 'linear' && <div className="gx-centre" style={{ left: `${g.x}%`, top: `${g.y}%` }} title="Drag to move the centre" />}
          </div>
          {g.type !== 'linear' && <p className="gx-small muted">Drag on the preview to move the centre.</p>}

          <div className="gx-stops-head">
            <span className="fg-label">Colour stops</span>
            <span className="gx-small muted">Click the bar to add a colour · drag a marker to move it</span>
          </div>
          <div
            ref={barRef}
            className="gx-bar"
            style={{ backgroundImage: `linear-gradient(90deg, ${stops.map((s) => `${s.colour} ${s.pos}%`).join(', ')})` }}
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).closest('.gx-handle')) return;
              addStop(posFromBar(e.clientX));
            }}
          >
            {g.stops.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`gx-handle ${s.id === sel.id ? 'is-selected' : ''}`}
                style={{ left: `${s.pos}%`, background: s.colour }}
                aria-label={`Stop ${s.colour} at ${Math.round(s.pos)}%`}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  dragRef.current = { id: s.id, moved: false };
                  setSelected(s.id);
                }}
                onPointerMove={(e) => {
                  if (!dragRef.current || dragRef.current.id !== s.id) return;
                  dragRef.current.moved = true;
                  updateStop(s.id, { pos: Math.round(posFromBar(e.clientX)) });
                }}
                onPointerUp={() => {
                  dragRef.current = null;
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') updateStop(s.id, { pos: clamp(s.pos - (e.shiftKey ? 10 : 1), 0, 100) });
                  if (e.key === 'ArrowRight') updateStop(s.id, { pos: clamp(s.pos + (e.shiftKey ? 10 : 1), 0, 100) });
                  if (e.key === 'Delete' || e.key === 'Backspace') removeStop(s.id);
                }}
              />
            ))}
          </div>

          <div className="gx-stop-editor">
            <label className="gx-swatch" style={{ background: sel.colour, color: textOn(sel.colour) }} title="Pick a colour">
              <input type="color" value={sel.colour} onChange={(e) => updateStop(sel.id, { colour: e.target.value })} aria-label="Pick stop colour" />
              Pick
            </label>
            <HexInput value={sel.colour} onChange={(h) => updateStop(sel.id, { colour: h })} />
            <label className="gx-pos">
              <span className="gx-small muted">Position</span>
              <input
                className="option-input"
                type="number"
                min={0}
                max={100}
                value={Math.round(sel.pos)}
                onChange={(e) => updateStop(sel.id, { pos: clamp(Number(e.target.value) || 0, 0, 100) })}
              />
              <span className="gx-small muted">%</span>
            </label>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => removeStop(sel.id)} disabled={g.stops.length <= 2} title={g.stops.length <= 2 ? 'A gradient needs at least two colours' : 'Remove this colour'}>
              <Trash2 size={14} /> Remove
            </button>
            <span className="gx-spacer" />
            <button type="button" className="btn btn-sm" onClick={addInBiggestGap}>
              <Plus size={14} /> Add colour
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setG({ ...g, stops: g.stops.map((s) => ({ ...s, pos: 100 - s.pos })) })} title="Reverse the colours">
              <ArrowLeftRight size={14} /> Reverse
            </button>
          </div>
        </section>

        <section className="options-panel gx-controls">
          <div>
            <div className="fg-label">Type</div>
            <div className="seg" role="group" aria-label="Gradient type">
              {(['linear', 'radial', 'conic'] as GradientType[]).map((t) => (
                <button key={t} type="button" className={g.type === t ? 'seg-active' : ''} onClick={() => set({ type: t, angle: t === 'conic' && g.type === 'linear' ? 0 : g.angle })}>
                  {t === 'linear' ? 'Linear' : t === 'radial' ? 'Radial' : 'Conic'}
                </button>
              ))}
            </div>
            <p className="gx-small muted gx-typehint">
              {g.type === 'linear' && 'Colours change along a straight line.'}
              {g.type === 'radial' && 'Colours spread out from a centre point.'}
              {g.type === 'conic' && 'Colours sweep around a centre point, like a pie chart.'}
            </p>
          </div>

          {g.type !== 'radial' && (
            <div>
              <div className="fg-label">{g.type === 'linear' ? 'Direction' : 'Start angle'}</div>
              <div className="gx-angle">
                <AngleDial angle={g.angle} onChange={(a) => set({ angle: a })} />
                {g.type === 'linear' && (
                  <div className="gx-dirs">
                    {DIRECTIONS.map(([a, label], i) =>
                      a < 0 ? (
                        <span key={i} />
                      ) : (
                        <button key={i} type="button" className={`gx-dir ${g.angle === a ? 'is-active' : ''}`} onClick={() => set({ angle: a })} aria-label={`${a} degrees`}>
                          {label}
                        </button>
                      ),
                    )}
                  </div>
                )}
                <input className="option-input gx-num" type="number" min={0} max={359} value={g.angle} onChange={(e) => set({ angle: ((Number(e.target.value) % 360) + 360) % 360 })} aria-label="Angle in degrees" />
              </div>
            </div>
          )}

          {g.type === 'radial' && (
            <div>
              <div className="fg-label">Shape</div>
              <div className="seg" role="group" aria-label="Radial shape">
                {(['circle', 'ellipse'] as const).map((sh) => (
                  <button key={sh} type="button" className={g.shape === sh ? 'seg-active' : ''} onClick={() => set({ shape: sh })}>
                    {sh === 'circle' ? 'Circle' : 'Ellipse'}
                  </button>
                ))}
              </div>
              <p className="gx-small muted gx-typehint">
                {g.shape === 'circle' ? 'Round rings, whatever the box shape.' : 'Rings stretch to the box shape (wide box, wide rings).'}
              </p>
            </div>
          )}

          {g.type !== 'linear' && (
            <div>
              <div className="fg-label">Centre</div>
              <div className="gx-centres">
                <div className="gx-dirs">
                  {CENTRES.map(([x, y]) => (
                    <button key={`${x}-${y}`} type="button" className={`gx-dir ${g.x === x && g.y === y ? 'is-active' : ''}`} onClick={() => set({ x, y })} aria-label={`Centre ${x}% ${y}%`}>
                      •
                    </button>
                  ))}
                </div>
                <label className="gx-pos">
                  <span className="gx-small muted">X</span>
                  <input className="option-input gx-num" type="number" min={0} max={100} value={g.x} onChange={(e) => set({ x: clamp(Number(e.target.value) || 0, 0, 100) })} />
                  <span className="gx-small muted">Y</span>
                  <input className="option-input gx-num" type="number" min={0} max={100} value={g.y} onChange={(e) => set({ y: clamp(Number(e.target.value) || 0, 0, 100) })} />
                </label>
              </div>
            </div>
          )}

          <label className="fg-check">
            <input type="checkbox" checked={g.repeating} onChange={(e) => set({ repeating: e.target.checked })} />
            Repeat the pattern
            <span className="gx-small muted"> (stripes; works best when the last stop is below 100%)</span>
          </label>

          <div>
            <div className="fg-label">Paste a gradient</div>
            <div className="gx-paste">
              <input
                className={`option-input ${pasteError ? 'is-invalid' : ''}`}
                placeholder="linear-gradient(90deg, #f00, #00f)"
                value={paste}
                onChange={(e) => {
                  setPaste(e.target.value);
                  setPasteError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (applyCss(paste)) setPaste('');
                    else setPasteError('Not a gradient this editor can read.');
                  }
                }}
                aria-label="Paste CSS gradient"
              />
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  if (applyCss(paste)) setPaste('');
                  else setPasteError('Not a gradient this editor can read.');
                }}
                disabled={!paste.trim()}
              >
                Load
              </button>
            </div>
            {pasteError && <p className="gx-small gx-error">{pasteError}</p>}
          </div>
        </section>
      </div>

      <section className="options-panel fg-output">
        <div className="fg-outbar">
          <div className="seg" role="group" aria-label="Output">
            <button type="button" className={out === 'css' ? 'seg-active' : ''} onClick={() => setOut('css')}>
              CSS
            </button>
            <button type="button" className={out === 'tailwind' ? 'seg-active' : ''} onClick={() => setOut('tailwind')}>
              Tailwind
            </button>
          </div>
          {out === 'css' && (
            <label className="fg-check gx-small">
              <input type="checkbox" checked={fallback} onChange={(e) => setFallback(e.target.checked)} />
              Solid colour first (shows while loading and in very old browsers)
            </label>
          )}
          <CopyButton text={outText} label={out === 'css' ? 'Copy CSS' : 'Copy class'} primary />
        </div>
        <pre className="fg-code">{outText}</pre>
      </section>
    </div>
  );
}
