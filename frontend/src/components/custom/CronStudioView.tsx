import { useEffect, useMemo, useState } from 'react';
import { CopyButton } from '../CopyButton';
import cronExplainer from '../../utils/cron-explain';
import { buildCron } from '../../utils/cron-build';

type Freq = 'minutes' | 'hours' | 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'last-day' | 'yearly';
const FREQS: [Freq, string][] = [
  ['minutes', 'Every N minutes'],
  ['hours', 'Every N hours'],
  ['daily', 'Every day'],
  ['weekdays', 'Mon–Fri'],
  ['weekly', 'Chosen weekdays'],
  ['monthly', 'Monthly'],
  ['last-day', 'Last day of month'],
  ['yearly', 'Yearly'],
];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const FIELD_NAMES = ['Minute', 'Hour', 'Day of month', 'Month', 'Day of week'];
const ZONES = ['UTC', Intl.DateTimeFormat().resolvedOptions().timeZone, 'Asia/Kolkata', 'Europe/London', 'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'Europe/Berlin', 'Asia/Singapore', 'Australia/Sydney'].filter((z, i, a) => z && a.indexOf(z) === i);

export default function CronStudioView() {
  const [expr, setExpr] = useState('0 9 * * 1-5');
  const [freq, setFreq] = useState<Freq>('weekdays');
  const [every, setEvery] = useState(15);
  const [time, setTime] = useState('09:00');
  const [days, setDays] = useState<string[]>(['Mon', 'Wed', 'Fri']);
  const [dom, setDom] = useState(1);
  const [month, setMonth] = useState(1);
  const [tz, setTz] = useState('UTC');
  const [command, setCommand] = useState('/usr/local/bin/backup.sh');
  const [result, setResult] = useState<{ output: string; error?: string; info?: string }>({ output: '' });

  const applyBuilder = (patch: Partial<{ freq: Freq; every: number; time: string; days: string[]; dom: number; month: number }>) => {
    const s = { freq, every, time, days, dom, month, ...patch };
    if (patch.freq !== undefined) setFreq(patch.freq);
    if (patch.every !== undefined) setEvery(patch.every);
    if (patch.time !== undefined) setTime(patch.time);
    if (patch.days !== undefined) setDays(patch.days);
    if (patch.dom !== undefined) setDom(patch.dom);
    if (patch.month !== undefined) setMonth(patch.month);
    const [h, m] = s.time.split(':').map(Number);
    setExpr(buildCron({ frequency: s.freq, every: s.every, hour: h, minute: m, days: s.days.join(','), dayOfMonth: s.dom, month: s.month }));
  };

  useEffect(() => {
    let alive = true;
    Promise.resolve(cronExplainer.run(expr, { tz, count: 8, use24Hour: true, verbose: false, dowZero: true })).then((r) => alive && setResult(r));
    return () => {
      alive = false;
    };
  }, [expr, tz]);

  const parts = expr.trim().split(/\s+/);
  const fiveFields = parts.length === 5 || parts.length === 6;
  const fieldNames = parts.length === 6 ? ['Second', ...FIELD_NAMES] : FIELD_NAMES;
  const setField = (i: number, v: string) => {
    const p = [...parts];
    p[i] = v.replace(/\s/g, '') || '*';
    setExpr(p.join(' '));
  };

  const deploy = useMemo(
    () =>
      [
        `# crontab -e`,
        `${expr} ${command}`,
        '',
        `# Kubernetes CronJob`,
        `spec:`,
        `  schedule: "${expr}"`,
        tz !== 'UTC' ? `  timeZone: "${tz}"` : '',
        '',
        `# GitHub Actions (always UTC)`,
        `on:`,
        `  schedule:`,
        `    - cron: '${expr}'`,
      ]
        .filter((l, i, a) => !(l === '' && a[i - 1] === ''))
        .join('\n'),
    [expr, command, tz],
  );

  const showTime = !['minutes', 'hours'].includes(freq);
  return (
    <div className="tool-view">
      <section className="options-panel cron-top">
        <label className="cron-expr-label" htmlFor="cron-expr">Cron expression: type or paste one, or build it below</label>
        <div className="cron-expr-row">
          <input id="cron-expr" className="option-input cron-expr" value={expr} onChange={(e) => setExpr(e.target.value)} spellCheck={false} />
          <CopyButton text={expr} label="Copy" primary />
        </div>
        <div className={`cron-meaning ${result.error ? 'is-error' : ''}`}>{result.error ?? (result.info ? `“${result.info}”` : '')}</div>
        {fiveFields && (
          <div className="cron-fields">
            {parts.map((p, i) => (
              <label key={i} className="cron-field">
                <input className="option-input" value={p} onChange={(e) => setField(i, e.target.value)} aria-label={fieldNames[i]} />
                <span>{fieldNames[i]}</span>
              </label>
            ))}
          </div>
        )}
      </section>

      <div className="panes">
        <section className="options-panel zpl-settings">
          <div className="options-group-title">Build it</div>
          <div className="cron-freqs">
            {FREQS.map(([v, l]) => (
              <button key={v} type="button" className={`chip ${freq === v ? 'chip-active' : ''}`} onClick={() => applyBuilder({ freq: v })}>
                {l}
              </button>
            ))}
          </div>
          {(freq === 'minutes' || freq === 'hours') && (
            <div className="zpl-setting-row">
              <span className="option-label">Every</span>
              <div className="zpl-size">
                <input className="option-input" type="number" min={1} max={freq === 'minutes' ? 59 : 23} aria-label="Every" value={every} onChange={(e) => applyBuilder({ every: Math.max(1, Number(e.target.value) || 1) })} style={{ maxWidth: 90 }} />
                <span className="muted">{freq}</span>
              </div>
            </div>
          )}
          {freq === 'hours' && (
            <div className="zpl-setting-row">
              <span className="option-label">At minute</span>
              <input className="option-input" type="number" min={0} max={59} aria-label="At minute" value={Number(time.split(':')[1])} onChange={(e) => applyBuilder({ time: `${time.split(':')[0]}:${String(Math.min(59, Math.max(0, Number(e.target.value) || 0))).padStart(2, '0')}` })} style={{ maxWidth: 90 }} />
            </div>
          )}
          {showTime && (
            <div className="zpl-setting-row">
              <span className="option-label">At</span>
              <input className="option-input" type="time" aria-label="Time of day" value={time} onChange={(e) => e.target.value && applyBuilder({ time: e.target.value })} style={{ maxWidth: 140 }} />
            </div>
          )}
          {freq === 'weekly' && (
            <div className="zpl-setting-row">
              <span className="option-label">On</span>
              <div className="cron-freqs">
                {DAYS.map((d) => (
                  <button key={d} type="button" className={`chip ${days.includes(d) ? 'chip-active' : ''}`} onClick={() => applyBuilder({ days: days.includes(d) ? days.filter((x) => x !== d) : DAYS.filter((x) => x === d || days.includes(x)) })}>
                    {d}
                  </button>
                ))}
              </div>
            </div>
          )}
          {(freq === 'monthly' || freq === 'yearly') && (
            <div className="zpl-setting-row">
              <span className="option-label">Day of month</span>
              <input className="option-input" type="number" min={1} max={31} aria-label="Day of month" value={dom} onChange={(e) => applyBuilder({ dom: Math.min(31, Math.max(1, Number(e.target.value) || 1)) })} style={{ maxWidth: 90 }} />
            </div>
          )}
          {freq === 'yearly' && (
            <div className="zpl-setting-row">
              <span className="option-label">Month</span>
              <select className="option-input" aria-label="Month" value={month} onChange={(e) => applyBuilder({ month: Number(e.target.value) })} style={{ maxWidth: 160 }}>
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i} value={i + 1}>{new Date(2000, i, 1).toLocaleString(undefined, { month: 'long' })}</option>
                ))}
              </select>
            </div>
          )}
          <div className="zpl-setting-row">
            <span className="option-label">Time zone for next runs</span>
            <select className="option-input" aria-label="Time zone for next runs" value={tz} onChange={(e) => setTz(e.target.value)} style={{ maxWidth: 220 }}>
              {ZONES.map((z) => <option key={z} value={z}>{z}</option>)}
            </select>
          </div>
          <div className="zpl-setting-row">
            <span className="option-label">Command (for crontab)</span>
            <input className="option-input" aria-label="Command for crontab" value={command} onChange={(e) => setCommand(e.target.value)} />
          </div>
          <div className="pane-header" style={{ padding: '8px 0 0' }}>
            <span className="pane-title">Use it</span>
            <CopyButton text={deploy} label="Copy" />
          </div>
          <pre className="cmd-output">{deploy}</pre>
        </section>
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">What it means &amp; next runs</span>
          </div>
          <pre className="cmd-output cron-explain">{result.error ? '' : result.output}</pre>
        </section>
      </div>
    </div>
  );
}
