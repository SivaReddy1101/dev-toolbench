import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, RefreshCw } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import { textOn } from '../../utils/colour';
import { formats, nearestName, parseColour } from '../../utils/colour-convert';
import { RANDOM_HARMONIES, RANDOM_TONES, randomColours, type RandomHarmony, type RandomTone } from '../../utils/random-colours';

const KEY = 'dev-toolbench:random-colour-v1';

interface Saved {
  count: number;
  harmony: RandomHarmony;
  tone: RandomTone;
}

function load(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null;
    if (s && s.count >= 1 && s.count <= 20) return s;
  } catch {
    /* ignore */
  }
  return { count: 5, harmony: 'analogous', tone: 'vibrant' };
}

export default function RandomColourView() {
  const [settings, setSettings] = useState<Saved>(load);
  const [colours, setColours] = useState<string[]>(() => randomColours(settings.count, settings.harmony, settings.tone));
  const [history, setHistory] = useState<string[][]>([]);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => localStorage.setItem(KEY, JSON.stringify(settings)), [settings]);

  const generate = useCallback(
    (s: Saved = settings) => {
      setHistory((h) => [colours, ...h].slice(0, 8));
      setColours(randomColours(s.count, s.harmony, s.tone));
    },
    [settings, colours],
  );
  const change = (patch: Partial<Saved>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    generate(next);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if (e.code !== 'Space' || (t instanceof HTMLElement && /INPUT|TEXTAREA|SELECT|BUTTON/.test(t.tagName))) return;
      e.preventDefault();
      generate();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [generate]);

  const copy = (v: string) => {
    void navigator.clipboard?.writeText(v);
    setCopied(v);
    setTimeout(() => setCopied((x) => (x === v ? null : x)), 1100);
  };
  const css = `:root {\n${colours.map((c, i) => `  --colour-${i + 1}: ${c};`).join('\n')}\n}`;

  return (
    <div className="tool-view">
      <section className="options-panel rc-bar">
        <label className="option-item option-stacked">
          <span className="option-label">How many</span>
          <input
            className="option-input"
            type="number"
            min={1}
            max={20}
            style={{ width: 80 }}
            value={settings.count}
            onChange={(e) => change({ count: Math.max(1, Math.min(20, Number(e.target.value) || 1)) })}
          />
        </label>
        <label className="option-item option-stacked">
          <span className="option-label">Colours that</span>
          <select className="option-input" value={settings.harmony} onChange={(e) => change({ harmony: e.target.value as RandomHarmony })}>
            {RANDOM_HARMONIES.map((h) => (
              <option key={h.value} value={h.value}>
                {h.label}
              </option>
            ))}
          </select>
        </label>
        <div className="option-item option-stacked">
          <span className="option-label">Tone</span>
          <div className="seg">
            {RANDOM_TONES.map((t) => (
              <button key={t.value} type="button" className={settings.tone === t.value ? 'seg-active' : ''} onClick={() => change({ tone: t.value })}>
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div className="rc-actions">
          <button type="button" className="btn btn-primary" onClick={() => generate()}>
            <RefreshCw size={15} /> Generate <kbd className="pl-kbd">Space</kbd>
          </button>
          <CopyButton text={colours.join('\n')} label="Copy all" />
          <CopyButton text={css} label="Copy as CSS" />
        </div>
      </section>

      <div className="rc-grid">
        {colours.map((c, i) => {
          const rgba = parseColour(c)!;
          const name = nearestName(rgba);
          const rows = formats(rgba).filter((f) => ['HEX', 'RGB', 'HSL', 'HSV / HSB', 'CMYK'].includes(f.label));
          return (
            <div key={i} className="rc-card">
              <button type="button" className="rc-swatch" style={{ background: c, color: textOn(c) }} onClick={() => copy(c)} title="Click to copy the hex code">
                <span className="rc-hex">{c}</span>
                <span className="rc-name">{copied === c ? 'Copied' : name.exact ? name.name : `≈ ${name.name}`}</span>
              </button>
              <div className="rc-rows">
                {rows.map((f) => (
                  <button key={f.label} type="button" className="rc-row" onClick={() => copy(f.value)} title="Click to copy">
                    <span>{f.label.split(' ')[0]}</span>
                    <code>{f.value}</code>
                    {copied === f.value ? <Check size={13} /> : <Copy size={13} />}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {history.length > 0 && (
        <section className="options-panel rc-history">
          <span className="option-label">Earlier sets (click to bring one back)</span>
          <div className="rc-history-list">
            {history.map((set, i) => (
              <button
                key={i}
                type="button"
                className="rc-history-set"
                onClick={() => {
                  setHistory((h) => [colours, ...h.filter((_, j) => j !== i)].slice(0, 8));
                  setColours(set);
                }}
                title={set.join(' ')}
              >
                {set.map((c, j) => (
                  <span key={j} style={{ background: c }} />
                ))}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
