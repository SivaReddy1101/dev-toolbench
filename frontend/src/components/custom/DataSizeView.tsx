import { useEffect, useMemo, useState } from 'react';
import { CopyButton } from '../CopyButton';
import {
  SIZE_UNITS,
  bestUnit,
  convertSize,
  formatSize,
  parseSize,
  type SizeSystem,
  type SizeUnit,
} from '../../tools/datetime/data-size';

const EXAMPLES = ['1 GB', '1 TB', '500 MiB', '10g', '4.7 GB', '100 Mbit', '1048576'];

const SYSTEMS: { id: SizeSystem; title: string; rule: string }[] = [
  { id: 'decimal', title: 'Decimal (SI)', rule: 'steps of 1000 · used by disk makers, macOS, networks' },
  { id: 'binary', title: 'Binary (IEC)', rule: 'steps of 1024 · what Windows shows as “GB”' },
  { id: 'bits', title: 'Bits', rule: '1 byte = 8 bits · used for internet speeds' },
];

function plain(n: number): string {
  return formatSize(n).replace(/,/g, '');
}

function Working({ value, unit }: { value: number; unit: SizeUnit }) {
  const bytes = value * unit.bytes;
  const toDecimal = bestUnit(bytes, 'decimal');
  const toBinary = bestUnit(bytes, 'binary');
  const fmt = formatSize;
  const steps: { label: string; math: string }[] = [];

  steps.push({
    label: `1. Turn ${fmt(value)} ${unit.symbol} into bytes`,
    math:
      unit.id === 'B'
        ? `${fmt(value)} B is already in bytes`
        : `1 ${unit.symbol} = ${unit.formula}${unit.system === 'bits' ? ' = ' + fmt(unit.bytes) + ' bytes' : ''}\n${fmt(value)} × ${fmt(unit.bytes)} = ${fmt(bytes)} bytes`,
  });
  steps.push({
    label: `2. Decimal: divide by 1000 for each step (KB → MB → GB…)`,
    math: `${fmt(bytes)} ÷ ${fmt(toDecimal.bytes)} (${toDecimal.formula}) = ${fmt(bytes / toDecimal.bytes)} ${toDecimal.symbol}`,
  });
  steps.push({
    label: `3. Binary: divide by 1024 for each step (KiB → MiB → GiB…)`,
    math: `${fmt(bytes)} ÷ ${fmt(toBinary.bytes)} (${toBinary.formula}) = ${fmt(bytes / toBinary.bytes)} ${toBinary.symbol}`,
  });
  steps.push({
    label: '4. Bits: multiply bytes by 8',
    math: `${fmt(bytes)} × 8 = ${fmt(bytes * 8)} bits`,
  });

  const gap = toDecimal.id !== 'B' ? (1 - (bytes / toBinary.bytes) / (bytes / toDecimal.bytes)) * 100 : 0;

  return (
    <section className="size-working">
      <h3 className="size-heading">How it’s calculated</h3>
      <ol className="size-steps">
        {steps.map((s) => (
          <li key={s.label}>
            <div className="size-step-label">{s.label}</div>
            <pre className="size-math">{s.math}</pre>
          </li>
        ))}
      </ol>
      <div className="size-note">
        <strong>Why are there two answers?</strong> Disk makers and most of the metric world count in thousands
        (1 GB = 1,000,000,000 bytes). Computers count memory in powers of two (1 GiB = 1,073,741,824 bytes), and
        Windows uses that, but still labels it “GB”. So a drive sold as <strong>1 TB</strong> shows as about{' '}
        <strong>931 GB</strong> in Windows: 1,000,000,000,000 ÷ 1024³ = 931.32. Nothing is missing, it is the same
        number of bytes counted two ways.
        {gap > 0.5 && (
          <>
            {' '}
            For your value the binary number is {gap.toFixed(1)}% smaller.
          </>
        )}
      </div>
    </section>
  );
}

export default function DataSizeView() {
  const [input, setInput] = useState('1 GB');
  const [forced, setForced] = useState('auto');
  const [showError, setShowError] = useState(false);

  const parsed = useMemo(() => parseSize(input, forced), [input, forced]);

  // While typing, hold errors back ("10g" on the way to "10gb" is not a mistake). Show them when the
  // user presses Enter, leaves the box, or clicks "Check input".
  useEffect(() => {
    if (parsed.ok) setShowError(false);
  }, [parsed]);

  const result = parsed.ok ? convertSize(parsed.value, parsed.unit) : null;
  const copyAll = result
    ? result.rows.map((r) => `${plain(r.value)} ${r.unit.symbol}`).join('\n')
    : '';

  return (
    <div className="tool-view size-view">
      <div className="line-input-row size-input-row">
        <span className="line-input-label">Size</span>
        <input
          className="line-input"
          value={input}
          onChange={(e) => {
            setShowError(false);
            setInput(e.target.value);
          }}
          onBlur={() => setShowError(true)}
          onKeyDown={(e) => e.key === 'Enter' && setShowError(true)}
          placeholder="e.g. 10 GB, 512mib, 1.5t, 100 Mbit"
          aria-label="Size to convert"
          autoFocus
        />
        <select className="option-input size-unit" value={forced} onChange={(e) => setForced(e.target.value)} aria-label="Unit">
          <option value="auto">Unit from text</option>
          {SIZE_UNITS.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name} ({u.symbol})
            </option>
          ))}
        </select>
      </div>
      <div className="examples-row">
        <span className="presets-label">Examples</span>
        <div className="chip-row">
          {EXAMPLES.map((ex) => (
            <button key={ex} type="button" className="chip chip-code" onClick={() => { setInput(ex); setForced('auto'); }}>
              {ex}
            </button>
          ))}
        </div>
      </div>

      {!parsed.ok && parsed.error && showError && <div className="inline-error">{parsed.error}</div>}
      {!parsed.ok && parsed.error && !showError && (
        <div className="input-pending">
          <span className="muted">Not a complete size yet.</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowError(true)}>
            Check input
          </button>
          <span className="muted">or press Enter</span>
        </div>
      )}

      {result && parsed.ok && (
        <>
          <div className="size-summary">
            <span className="size-summary-in">
              {formatSize(parsed.value)} {parsed.unit.symbol}
            </span>
            <span className="muted">=</span>
            <span>{formatSize(result.bytes)} bytes</span>
            <span className="muted">·</span>
            <span>
              {formatSize(result.bytes / bestUnit(result.bytes, 'decimal').bytes)} {bestUnit(result.bytes, 'decimal').symbol}
            </span>
            <span className="muted">·</span>
            <span>
              {formatSize(result.bytes / bestUnit(result.bytes, 'binary').bytes)} {bestUnit(result.bytes, 'binary').symbol}
            </span>
            <span className="size-summary-copy">
              <CopyButton text={copyAll} label="Copy all" />
            </span>
          </div>

          <div className="size-tables">
            {SYSTEMS.map((sys) => (
              <section key={sys.id} className="size-table-card">
                <header>
                  <div className="size-heading">{sys.title}</div>
                  <div className="muted size-rule">{sys.rule}</div>
                </header>
                <table className="data-table size-table">
                  <tbody>
                    {result.rows
                      .filter((r) => r.unit.system === sys.id || (sys.id === 'binary' && r.unit.id === 'B'))
                      .map((r) => (
                        <tr key={r.unit.id} className={r.unit.id === parsed.unit.id ? 'size-row-active' : ''}>
                          <td className="num size-value">{formatSize(r.value)}</td>
                          <td className="size-symbol">{r.unit.symbol}</td>
                          <td className="muted size-def">{r.unit.formula}</td>
                          <td className="size-copy">
                            <CopyButton text={plain(r.value)} label="" />
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </section>
            ))}
          </div>

          <Working value={parsed.value} unit={parsed.unit} />
        </>
      )}
    </div>
  );
}
