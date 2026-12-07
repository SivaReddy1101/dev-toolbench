import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Dices, Plus, X } from 'lucide-react';
import { normHex, randomNiceColour, textOn } from '../../utils/colour';
import { parseColour, toHex } from '../../utils/colour-convert';
import { VISIONS, clashes, simulateHex } from '../../utils/colour-vision';

const KEY = 'dev-toolbench:colour-vision-v1';
const START = ['#e74c3c', '#2ecc71', '#3498db', '#f1c40f', '#9b59b6'];
const BARS = [0.55, 0.85, 0.4, 0.7, 0.95, 0.6, 0.75, 0.5, 0.8, 0.65];

function load(): string[] {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as string[] | null;
    if (Array.isArray(s) && s.length && s.every((c) => normHex(c))) return s;
  } catch {
    /* ignore */
  }
  return START;
}

function ColourChip({ value, onChange, onRemove }: { value: string; onChange: (hex: string) => void; onRemove?: () => void }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <div className="cv-chip">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={`Colour ${value}`} />
      <input
        className={`option-input cv-hex ${normHex(text) ? '' : 'is-invalid'}`}
        value={text}
        spellCheck={false}
        aria-label="Hex value"
        onChange={(e) => {
          setText(e.target.value);
          const p = parseColour(e.target.value);
          if (p) onChange(toHex(p));
        }}
      />
      {onRemove && (
        <button type="button" className="cv-remove" onClick={onRemove} title="Remove this colour" aria-label="Remove this colour">
          <X size={14} />
        </button>
      )}
    </div>
  );
}

export default function ColourBlindnessView() {
  const [colours, setColours] = useState<string[]>(load);
  const [paste, setPaste] = useState('');
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(colours)), [colours]);

  const found = useMemo(() => clashes(colours), [colours]);
  const pasted = paste
    .split(/[\n,;]+(?![^(]*\))/)
    .map((t) => t.trim())
    .filter(Boolean);
  const pastedOk = pasted.map((t) => parseColour(t)).filter(Boolean);

  const set = (i: number, hex: string) => setColours((cs) => cs.map((c, j) => (j === i ? hex : c)));
  const bad = (vision: string, i: number) => found.some((f) => f.vision === vision && (f.a === i || f.b === i));

  return (
    <div className="tool-view">
      <section className="options-panel cv-panel">
        <div className="pl-head">
          <div>
            <div className="pl-title">Your colours</div>
            <div className="hint">Use the colours of a chart, a status set or a brand palette. Change any colour and every view updates.</div>
          </div>
          <div className="pl-actions">
            <button type="button" className="btn btn-sm" onClick={() => setColours((cs) => [...cs, randomNiceColour()])} disabled={colours.length >= 12}>
              <Plus size={15} /> Add colour
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setColours(Array.from({ length: Math.max(3, colours.length) }, () => randomNiceColour()))}>
              <Dices size={15} /> Random set
            </button>
          </div>
        </div>
        <div className="cv-chips">
          {colours.map((c, i) => (
            <ColourChip key={i} value={c} onChange={(h) => set(i, h)} onRemove={colours.length > 2 ? () => setColours((cs) => cs.filter((_, j) => j !== i)) : undefined} />
          ))}
        </div>
        <details className="cv-paste">
          <summary>Paste a list of colours</summary>
          <textarea
            className="code-textarea"
            rows={3}
            value={paste}
            aria-label="Colours to simulate"
            onChange={(e) => setPaste(e.target.value)}
            placeholder="#e74c3c, rgb(46 204 113), hsl(204 70% 53%), gold"
            spellCheck={false}
          />
          <div className="cv-paste-row">
            <span className="hint">
              {pasted.length ? `${pastedOk.length} of ${pasted.length} read as colours` : 'One per line, or separated by commas. Any CSS colour works.'}
            </span>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              disabled={pastedOk.length < 1}
              onClick={() => {
                setColours(pastedOk.slice(0, 12).map((p) => toHex(p!)));
                setPaste('');
              }}
            >
              Use these colours
            </button>
          </div>
        </details>
      </section>

      <section className="options-panel cv-panel">
        <div className={`cv-verdict ${found.length ? 'is-warn' : 'is-ok'}`}>
          {found.length ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
          <div>
            {found.length ? (
              <>
                <strong>
                  {found.length} pair{found.length > 1 ? 's' : ''} become hard to tell apart.
                </strong>{' '}
                Make one colour of each pair lighter or darker, or add labels, patterns or icons so colour is not the only clue.
              </>
            ) : (
              <>
                <strong>All colours stay distinguishable</strong> for each type of colour blindness below.
              </>
            )}
          </div>
        </div>
        {found.length > 0 && (
          <ul className="cv-clashes">
            {found.map((f, k) => {
              const v = VISIONS.find((x) => x.id === f.vision)!;
              return (
                <li key={k}>
                  <span className="cv-pair">
                    <span style={{ background: colours[f.a] }} />
                    <span style={{ background: colours[f.b] }} />
                  </span>
                  <span className="cv-arrow">→</span>
                  <span className="cv-pair">
                    <span style={{ background: simulateHex(colours[f.a], f.vision) }} />
                    <span style={{ background: simulateHex(colours[f.b], f.vision) }} />
                  </span>
                  <span>
                    <code>{colours[f.a]}</code> and <code>{colours[f.b]}</code> with <strong>{v.name}</strong>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        <div className="cv-grid">
          {VISIONS.map((v) => {
            const sim = colours.map((c) => simulateHex(c, v.id));
            return (
              <div key={v.id} className="cv-row">
                <div className="cv-row-head">
                  <div className="cv-row-name">{v.name}</div>
                  <div className="cv-row-note">{v.note}</div>
                </div>
                <div className="cv-strip">
                  {sim.map((s, i) => (
                    <div key={i} className={`cv-swatch ${bad(v.id, i) ? 'is-clash' : ''}`} style={{ background: s, color: textOn(s) }} title={`${colours[i]} looks like ${s}`}>
                      <span>{s}</span>
                      {bad(v.id, i) && <AlertTriangle size={13} />}
                    </div>
                  ))}
                </div>
                <div className="cv-chart" aria-hidden>
                  {sim.map((s, i) => (
                    <div key={i} style={{ background: s, height: `${BARS[i % BARS.length] * 100}%` }} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
