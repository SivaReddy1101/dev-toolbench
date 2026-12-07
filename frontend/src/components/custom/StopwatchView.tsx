import { useEffect, useRef, useState } from 'react';

function fmt(ms: number, showMs = true): string {
  const neg = ms < 0;
  const t = Math.abs(ms);
  const h = Math.floor(t / 3600000);
  const m = Math.floor((t % 3600000) / 60000);
  const s = Math.floor((t % 60000) / 1000);
  const cs = Math.floor((t % 1000) / 10);
  const base = `${h ? `${String(h).padStart(2, '0')}:` : ''}${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${neg ? '-' : ''}${base}${showMs ? `.${String(cs).padStart(2, '0')}` : ''}`;
}

function beep() {
  try {
    const ctx = new AudioContext();
    [0, 0.35, 0.7].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      osc.connect(gain);
      gain.connect(ctx.destination);
      gain.gain.setValueAtTime(0.25, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.3);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.3);
    });
  } catch {
    // audio blocked
  }
}

function Stopwatch() {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const startRef = useRef(0);
  const baseRef = useRef(0);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const tick = () => {
      setElapsed(baseRef.current + performance.now() - startRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  const toggle = () => {
    if (running) {
      baseRef.current += performance.now() - startRef.current;
      setRunning(false);
    } else {
      startRef.current = performance.now();
      setRunning(true);
    }
  };

  return (
    <section className="size-working timer-card">
      <h2 className="size-heading">Stopwatch</h2>
      <div className="timer-display">{fmt(elapsed)}</div>
      <div className="zpl-toolbar timer-buttons">
        <button type="button" className="btn btn-primary" onClick={toggle}>
          {running ? 'Pause' : elapsed ? 'Resume' : 'Start'}
        </button>
        <button type="button" className="btn btn-ghost" disabled={!running} onClick={() => setLaps((l) => [elapsed, ...l])}>
          Lap
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setRunning(false);
            baseRef.current = 0;
            setElapsed(0);
            setLaps([]);
          }}
        >
          Reset
        </button>
      </div>
      {laps.length > 0 && (
        <table className="data-table size-table">
          <tbody>
            {laps.map((t, i) => {
              const prev = laps[i + 1] ?? 0;
              return (
                <tr key={t}>
                  <td className="muted">Lap {laps.length - i}</td>
                  <td className="num">{fmt(t - prev)}</td>
                  <td className="num muted">{fmt(t)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}

function Countdown() {
  const [minutes, setMinutes] = useState(5);
  const [seconds, setSeconds] = useState(0);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const endRef = useRef(0);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const left = endRef.current - performance.now();
      if (left <= 0) {
        setRemaining(0);
        setRunning(false);
        beep();
        const title = document.title;
        document.title = '⏰ Time is up';
        window.setTimeout(() => (document.title = title), 5000);
      } else setRemaining(left);
    }, 50);
    return () => window.clearInterval(id);
  }, [running]);

  const start = () => {
    const ms = remaining && remaining > 0 && !running ? remaining : (minutes * 60 + seconds) * 1000;
    if (ms <= 0) return;
    endRef.current = performance.now() + ms;
    setRemaining(ms);
    setRunning(true);
  };

  return (
    <section className="size-working timer-card">
      <h2 className="size-heading">Countdown timer</h2>
      <div className={`timer-display ${remaining === 0 ? 'timer-done' : ''}`}>{remaining === null ? fmt((minutes * 60 + seconds) * 1000, false) : fmt(remaining, false)}</div>
      {!running && (
        <div className="zpl-size timer-inputs">
          <label className="zpl-inline">
            <input className="option-input" type="number" min={0} max={999} value={minutes} onChange={(e) => { setMinutes(Math.max(0, Number(e.target.value) || 0)); setRemaining(null); }} /> min
          </label>
          <label className="zpl-inline">
            <input className="option-input" type="number" min={0} max={59} value={seconds} onChange={(e) => { setSeconds(Math.max(0, Math.min(59, Number(e.target.value) || 0))); setRemaining(null); }} /> sec
          </label>
          {[1, 5, 10, 25, 60].map((m) => (
            <button key={m} type="button" className="chip" onClick={() => { setMinutes(m); setSeconds(0); setRemaining(null); }}>
              {m} min
            </button>
          ))}
        </div>
      )}
      <div className="zpl-toolbar timer-buttons">
        {running ? (
          <button type="button" className="btn btn-primary" onClick={() => setRunning(false)}>
            Pause
          </button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={start}>
            {remaining && remaining > 0 ? 'Resume' : 'Start'}
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={() => { setRunning(false); setRemaining(null); }}>
          Reset
        </button>
      </div>
      <p className="muted" style={{ fontSize: 12, margin: 0 }}>A short beep plays and the tab title changes when the time is up.</p>
    </section>
  );
}

export default function StopwatchView() {
  return (
    <div className="tool-view">
      <div className="timer-grid">
        <Stopwatch />
        <Countdown />
      </div>
    </div>
  );
}
