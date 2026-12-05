import { useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';

const BUTTONS = ['Left', 'Middle (wheel)', 'Right', 'Back', 'Forward'];

export default function MouseTesterView() {
  const [down, setDown] = useState<Set<number>>(new Set());
  const [counts, setCounts] = useState<number[]>([0, 0, 0, 0, 0]);
  const [dbl, setDbl] = useState(0);
  const [lastGap, setLastGap] = useState<number | null>(null);
  const [wheel, setWheel] = useState({ up: 0, down: 0, left: 0, right: 0, mode: '' });
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [rate, setRate] = useState(0);
  const [chatter, setChatter] = useState(0);
  const lastClick = useRef<number[]>([0, 0, 0, 0, 0]);
  const moves = useRef<number[]>([]);
  const padRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<HTMLCanvasElement>(null);

  const onDown = (e: React.MouseEvent) => {
    e.preventDefault();
    const b = e.button;
    setDown((d) => new Set(d).add(b));
    setCounts((c) => c.map((v, i) => (i === b ? v + 1 : v)));
    const now = performance.now();
    const gap = now - lastClick.current[b];
    if (b === 0) setLastGap(Math.round(gap));
    // two presses closer than 60 ms usually means a worn switch "double clicking" by itself
    if (gap < 60) setChatter((c) => c + 1);
    lastClick.current[b] = now;
  };
  const onUp = (e: React.MouseEvent) => {
    setDown((d) => {
      const n = new Set(d);
      n.delete(e.button);
      return n;
    });
  };
  const onMove = (e: React.MouseEvent) => {
    const r = padRef.current!.getBoundingClientRect();
    const x = Math.round(e.clientX - r.left);
    const y = Math.round(e.clientY - r.top);
    setPos({ x, y });
    const now = performance.now();
    moves.current.push(now);
    while (moves.current.length && now - moves.current[0] > 1000) moves.current.shift();
    setRate(moves.current.length);
    const cv = trailRef.current;
    if (cv) {
      if (cv.width !== r.width) {
        cv.width = r.width;
        cv.height = r.height;
      }
      const g = cv.getContext('2d')!;
      g.fillStyle = 'rgba(124,140,255,0.55)';
      g.fillRect(x - 1, y - 1, 3, 3);
    }
  };
  const onWheel = (e: React.WheelEvent) => {
    setWheel((w) => ({
      up: w.up + (e.deltaY < 0 ? 1 : 0),
      down: w.down + (e.deltaY > 0 ? 1 : 0),
      left: w.left + (e.deltaX < 0 ? 1 : 0),
      right: w.right + (e.deltaX > 0 ? 1 : 0),
      mode: `${Math.abs(Math.round(e.deltaY || e.deltaX))} ${['px', 'lines', 'pages'][e.deltaMode]} per step`,
    }));
  };
  const reset = () => {
    setCounts([0, 0, 0, 0, 0]);
    setDbl(0);
    setChatter(0);
    setLastGap(null);
    setWheel({ up: 0, down: 0, left: 0, right: 0, mode: '' });
    const cv = trailRef.current;
    cv?.getContext('2d')?.clearRect(0, 0, cv.width, cv.height);
  };

  return (
    <div className="tool-view">
      <section className="options-panel cmd-toolbar">
        <span>Click every button, scroll the wheel and move the mouse inside the box.</span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={reset}><RotateCcw size={14} /> Reset</button>
      </section>
      <div
        ref={padRef}
        className="mouse-pad"
        onMouseDown={onDown}
        onMouseUp={onUp}
        onMouseMove={onMove}
        onWheel={onWheel}
        onDoubleClick={() => setDbl((d) => d + 1)}
        onContextMenu={(e) => e.preventDefault()}
        onAuxClick={(e) => e.preventDefault()}
      >
        <canvas ref={trailRef} className="mouse-trail" />
        <div className="mouse-visual">
          <div className="mouse-shell">
            <span className={`mouse-btn mouse-l ${down.has(0) ? 'is-down' : counts[0] ? 'is-tested' : ''}`}>L</span>
            <span className={`mouse-btn mouse-m ${down.has(1) ? 'is-down' : counts[1] || wheel.up || wheel.down ? 'is-tested' : ''}`} />
            <span className={`mouse-btn mouse-r ${down.has(2) ? 'is-down' : counts[2] ? 'is-tested' : ''}`}>R</span>
            <span className={`mouse-side mouse-back ${down.has(3) ? 'is-down' : counts[3] ? 'is-tested' : ''}`} title="Back" />
            <span className={`mouse-side mouse-fwd ${down.has(4) ? 'is-down' : counts[4] ? 'is-tested' : ''}`} title="Forward" />
          </div>
        </div>
        <span className="mouse-pos">{pos.x}, {pos.y}</span>
      </div>
      <div className="panes">
        <section className="size-table-card">
          <header><div className="size-heading">Buttons</div></header>
          <table className="data-table size-table">
            <tbody>
              {BUTTONS.map((b, i) => (
                <tr key={b}><td className="muted">{b}</td><td className="num">{counts[i]}</td><td>{counts[i] ? '✓' : ''}</td></tr>
              ))}
              <tr><td className="muted">Double-clicks</td><td className="num">{dbl}</td><td /></tr>
              <tr><td className="muted">Time between last two left clicks</td><td className="num">{lastGap !== null && lastGap < 5000 ? `${lastGap} ms` : '—'}</td><td /></tr>
            </tbody>
          </table>
          {chatter > 0 && <div className="inline-error" style={{ margin: 10 }}>{chatter} press{chatter > 1 ? 'es' : ''} came less than 60 ms after the previous one. If you only clicked once, the switch may be double-clicking by itself (a common fault).</div>}
        </section>
        <section className="size-table-card">
          <header><div className="size-heading">Wheel &amp; movement</div></header>
          <table className="data-table size-table">
            <tbody>
              <tr><td className="muted">Scroll up / down</td><td className="num">{wheel.up} / {wheel.down}</td></tr>
              <tr><td className="muted">Tilt left / right</td><td className="num">{wheel.left} / {wheel.right}</td></tr>
              <tr><td className="muted">Step size</td><td>{wheel.mode || '—'}</td></tr>
              <tr><td className="muted">Move events per second</td><td className="num">{rate} {rate > 0 && <span className="muted">(about the polling rate the browser sees while moving fast; screens cap it)</span>}</td></tr>
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
