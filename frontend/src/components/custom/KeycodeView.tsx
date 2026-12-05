import { useEffect, useState } from 'react';
import { CopyButton } from '../CopyButton';

interface KeyInfo {
  key: string;
  code: string;
  keyCode: number;
  which: number;
  location: number;
  ctrl: boolean;
  shift: boolean;
  alt: boolean;
  meta: boolean;
  repeat: boolean;
}

const LOCATIONS = ['Standard', 'Left', 'Right', 'Numpad'];

export default function KeycodeView() {
  const [info, setInfo] = useState<KeyInfo | null>(null);
  const [history, setHistory] = useState<string[]>([]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      e.preventDefault();
      setInfo({
        key: e.key,
        code: e.code,
        keyCode: e.keyCode,
        which: e.which,
        location: e.location,
        ctrl: e.ctrlKey,
        shift: e.shiftKey,
        alt: e.altKey,
        meta: e.metaKey,
        repeat: e.repeat,
      });
      const combo = [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Meta', !['Control', 'Alt', 'Shift', 'Meta'].includes(e.key) && (e.key === ' ' ? 'Space' : e.key)]
        .filter(Boolean)
        .join(' + ');
      setHistory((h) => [combo, ...h].slice(0, 12));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const snippet = info
    ? `document.addEventListener('keydown', (e) => {\n  if (${[info.ctrl && 'e.ctrlKey', info.alt && 'e.altKey', info.shift && 'e.shiftKey', info.meta && 'e.metaKey', `e.code === '${info.code}'`].filter(Boolean).join(' && ')}) {\n    e.preventDefault();\n    // your action\n  }\n});`
    : '';

  return (
    <div className="tool-view">
      <section className="key-stage" aria-live="polite">
        {info ? (
          <>
            <div className="key-big">{info.key === ' ' ? 'Space' : info.key}</div>
            <div className="muted">keyCode {info.keyCode} · code {info.code}</div>
          </>
        ) : (
          <div className="key-big muted">Press any key</div>
        )}
      </section>
      {info && (
        <div className="info-grid">
          <section className="size-table-card">
            <header>
              <div className="size-heading">Event properties</div>
            </header>
            <table className="data-table size-table info-table">
              <tbody>
                {[
                  ['event.key', JSON.stringify(info.key)],
                  ['event.code', JSON.stringify(info.code)],
                  ['event.keyCode (old)', String(info.keyCode)],
                  ['event.which (old)', String(info.which)],
                  ['event.location', `${info.location} (${LOCATIONS[info.location] ?? '?'})`],
                  ['ctrlKey / shiftKey', `${info.ctrl} / ${info.shift}`],
                  ['altKey / metaKey', `${info.alt} / ${info.meta}`],
                  ['repeat (held down)', String(info.repeat)],
                ].map(([k, v]) => (
                  <tr key={k}>
                    <td className="muted mono">{k}</td>
                    <td className="info-value mono">{v}</td>
                    <td className="size-copy">
                      <CopyButton text={v} label="" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <section className="size-table-card">
            <header>
              <div className="size-heading">Use it in JavaScript</div>
            </header>
            <pre className="size-math" style={{ margin: 12 }}>{snippet}</pre>
            <div style={{ padding: '0 12px 12px' }}>
              <CopyButton text={snippet} label="Copy code" />
            </div>
          </section>
          <section className="size-table-card">
            <header>
              <div className="size-heading">Recent keys</div>
            </header>
            <ul className="key-history">
              {history.map((h, i) => (
                <li key={`${h}-${i}`}>
                  <kbd className="kbd">{h}</kbd>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
