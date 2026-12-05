import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';

/** Keyboard layout by KeyboardEvent.code; width in key units. */
type K = [code: string, label: string, w?: number];
const ROWS: K[][] = [
  [['Escape', 'Esc'], ['', '', 0.5], ['F1', 'F1'], ['F2', 'F2'], ['F3', 'F3'], ['F4', 'F4'], ['', '', 0.5], ['F5', 'F5'], ['F6', 'F6'], ['F7', 'F7'], ['F8', 'F8'], ['', '', 0.5], ['F9', 'F9'], ['F10', 'F10'], ['F11', 'F11'], ['F12', 'F12']],
  [['Backquote', '`'], ['Digit1', '1'], ['Digit2', '2'], ['Digit3', '3'], ['Digit4', '4'], ['Digit5', '5'], ['Digit6', '6'], ['Digit7', '7'], ['Digit8', '8'], ['Digit9', '9'], ['Digit0', '0'], ['Minus', '-'], ['Equal', '='], ['Backspace', 'Backspace', 2]],
  [['Tab', 'Tab', 1.5], ['KeyQ', 'Q'], ['KeyW', 'W'], ['KeyE', 'E'], ['KeyR', 'R'], ['KeyT', 'T'], ['KeyY', 'Y'], ['KeyU', 'U'], ['KeyI', 'I'], ['KeyO', 'O'], ['KeyP', 'P'], ['BracketLeft', '['], ['BracketRight', ']'], ['Backslash', '\\', 1.5]],
  [['CapsLock', 'Caps', 1.75], ['KeyA', 'A'], ['KeyS', 'S'], ['KeyD', 'D'], ['KeyF', 'F'], ['KeyG', 'G'], ['KeyH', 'H'], ['KeyJ', 'J'], ['KeyK', 'K'], ['KeyL', 'L'], ['Semicolon', ';'], ['Quote', "'"], ['Enter', 'Enter', 2.25]],
  [['ShiftLeft', 'Shift', 2.25], ['KeyZ', 'Z'], ['KeyX', 'X'], ['KeyC', 'C'], ['KeyV', 'V'], ['KeyB', 'B'], ['KeyN', 'N'], ['KeyM', 'M'], ['Comma', ','], ['Period', '.'], ['Slash', '/'], ['ShiftRight', 'Shift', 2.75]],
  [['ControlLeft', 'Ctrl', 1.25], ['MetaLeft', 'Win', 1.25], ['AltLeft', 'Alt', 1.25], ['Space', 'Space', 6.25], ['AltRight', 'Alt', 1.25], ['MetaRight', 'Win', 1.25], ['ContextMenu', 'Menu', 1.25], ['ControlRight', 'Ctrl', 1.25]],
];
const NAV: K[][] = [
  [['PrintScreen', 'PrtSc'], ['ScrollLock', 'ScrLk'], ['Pause', 'Pause']],
  [['Insert', 'Ins'], ['Home', 'Home'], ['PageUp', 'PgUp']],
  [['Delete', 'Del'], ['End', 'End'], ['PageDown', 'PgDn']],
  [['', '', 1], ['ArrowUp', '↑'], ['', '', 1]],
  [['ArrowLeft', '←'], ['ArrowDown', '↓'], ['ArrowRight', '→']],
];
const PAD: K[][] = [
  [['NumLock', 'Num'], ['NumpadDivide', '/'], ['NumpadMultiply', '*'], ['NumpadSubtract', '-']],
  [['Numpad7', '7'], ['Numpad8', '8'], ['Numpad9', '9'], ['NumpadAdd', '+']],
  [['Numpad4', '4'], ['Numpad5', '5'], ['Numpad6', '6'], ['', '', 1]],
  [['Numpad1', '1'], ['Numpad2', '2'], ['Numpad3', '3'], ['NumpadEnter', 'Ent']],
  [['Numpad0', '0', 2], ['NumpadDecimal', '.'], ['', '', 1]],
];

export default function KeyboardTesterView() {
  const [down, setDown] = useState<Set<string>>(new Set());
  const [tested, setTested] = useState<Set<string>>(new Set());
  const [maxRollover, setMaxRollover] = useState(0);
  const [last, setLast] = useState<{ key: string; code: string; keyCode: number; location: number } | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const downRef = useRef(new Set<string>());

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      // keep browser shortcuts from firing while testing (Ctrl+W etc. cannot all be blocked)
      if (!(e.ctrlKey && ['KeyR', 'F5'].includes(e.code))) e.preventDefault();
      downRef.current.add(e.code);
      setDown(new Set(downRef.current));
      setTested((t) => (t.has(e.code) ? t : new Set(t).add(e.code)));
      setMaxRollover((m) => Math.max(m, downRef.current.size));
      setLast({ key: e.key, code: e.code, keyCode: e.keyCode, location: e.location });
      if (!e.repeat) setLog((l) => [`${e.code}${e.key.length === 1 ? ` "${e.key}"` : ''}`, ...l].slice(0, 12));
    };
    const onUp = (e: KeyboardEvent) => {
      e.preventDefault();
      downRef.current.delete(e.code);
      setDown(new Set(downRef.current));
      // PrintScreen only sends keyup on Windows
      if (e.code === 'PrintScreen') setTested((t) => new Set(t).add('PrintScreen'));
    };
    const clear = () => {
      downRef.current.clear();
      setDown(new Set());
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', clear);
    };
  }, []);

  const all = [...ROWS, ...NAV, ...PAD].flat().filter((k) => k[0]).length;
  const block = (rows: K[][], cls: string) => (
    <div className={`kb-block ${cls}`}>
      {rows.map((row, i) => (
        <div key={i} className="kb-row">
          {row.map(([code, label, w = 1], j) =>
            code ? (
              <span key={code} className={`kb-key${down.has(code) ? ' is-down' : tested.has(code) ? ' is-tested' : ''}`} style={{ flexGrow: w, flexBasis: `${w * 2.6}em` }}>
                {label}
              </span>
            ) : (
              <span key={`g${j}`} className="kb-gap" style={{ flexGrow: w, flexBasis: `${w * 2.6}em` }} />
            ),
          )}
        </div>
      ))}
    </div>
  );

  return (
    <div className="tool-view">
      <section className="options-panel cmd-toolbar">
        <span>Press every key. Keys turn <span className="kb-legend is-tested">green</span> once they work; held keys are <span className="kb-legend is-down">blue</span>.</span>
        <span className="badge">{tested.size} keys tested</span>
        <span className="badge">Most keys at once: {maxRollover}</span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setTested(new Set()); setMaxRollover(0); setLog([]); setLast(null); }}><RotateCcw size={14} /> Reset</button>
      </section>
      <section className="kb-wrap" tabIndex={0} aria-label={`Keyboard. ${tested.size} of about ${all} keys tested.`}>
        {block(ROWS, 'kb-main')}
        {block(NAV, 'kb-nav')}
        {block(PAD, 'kb-pad')}
      </section>
      <div className="panes">
        <section className="size-table-card">
          <header><div className="size-heading">Last key</div></header>
          {last ? (
            <table className="data-table size-table">
              <tbody>
                <tr><td className="muted">event.key</td><td><code>{JSON.stringify(last.key)}</code></td></tr>
                <tr><td className="muted">event.code</td><td><code>{last.code}</code></td></tr>
                <tr><td className="muted">keyCode (old)</td><td><code>{last.keyCode}</code></td></tr>
                <tr><td className="muted">location</td><td>{['standard', 'left', 'right', 'numpad'][last.location] ?? last.location}</td></tr>
              </tbody>
            </table>
          ) : <p className="muted" style={{ padding: 12 }}>Press a key.</p>}
        </section>
        <section className="size-table-card">
          <header><div className="size-heading">Recent presses</div></header>
          <pre className="cmd-output" style={{ margin: 10 }}>{log.join('\n') || '—'}</pre>
          <p className="muted" style={{ fontSize: 12, margin: '0 10px 10px' }}>
            Hold several keys together to test rollover: cheap keyboards often stop at 2–3 keys in some combinations (“ghosting”). Fn and some media keys never reach the browser.
          </p>
        </section>
      </div>
    </div>
  );
}
