import { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { analyseDuplicates, type DuplicateOptions } from '../../tools/text/duplicate-finder';
import type { SplitMode } from '../../utils/list-format';
import { CopyButton } from '../CopyButton';

const SAMPLE = 'apple\nbanana\napple\ncherry\nBanana\napple\ndate\ncherry';

type JoinMode = 'newline' | 'comma' | 'comma-space' | 'quoted';
type DupFormat = 'value-count' | 'tab' | 'csv' | 'value-only' | 'repeat';

function joinUnique(values: string[], mode: JoinMode): string {
  if (mode === 'comma') return values.join(',');
  if (mode === 'comma-space') return values.join(', ');
  if (mode === 'quoted') return values.map((v) => `'${v.replace(/'/g, "''")}'`).join(', ');
  return values.join('\n');
}

export default function DuplicateFinderView() {
  const [input, setInput] = useState(SAMPLE);
  const [split, setSplit] = useState<SplitMode>('newline');
  const [caseSensitive, setCaseSensitive] = useState(true);
  const [trim, setTrim] = useState(true);
  const [ignoreEmpty, setIgnoreEmpty] = useState(true);
  const [order, setOrder] = useState<DuplicateOptions['order']>('original');
  const [joinMode, setJoinMode] = useState<JoinMode>('newline');
  const [dupFormat, setDupFormat] = useState<DupFormat>('value-count');

  const report = useMemo(
    () => analyseDuplicates(input, { split, caseSensitive, trim, ignoreEmpty, order }),
    [input, split, caseSensitive, trim, ignoreEmpty, order],
  );

  const uniqueText = joinUnique(report.unique, joinMode);
  const dupText = report.duplicates
    .map((d) => {
      switch (dupFormat) {
        case 'tab':
          return `${d.value}\t${d.count}`;
        case 'csv':
          return `"${d.value.replace(/"/g, '""')}",${d.count}`;
        case 'value-only':
          return d.value;
        case 'repeat':
          return `${d.value} (${d.count} times, lines ${d.positions.join(', ')})`;
        default:
          return `${d.value} × ${d.count}`;
      }
    })
    .join('\n');
  const dupCopy = dupFormat === 'csv' ? `value,count\n${dupText}` : dupText;
  const maxCount = report.duplicates.reduce((m, d) => Math.max(m, d.count), 0);

  return (
    <div className="tool-view">
      <section className="options-panel" aria-label="Options">
        <div className="options-groups">
          <div className="options-group">
            <div className="options-group-title">Input</div>
            <div className="options-grid">
              <label className="option-item option-stacked">
                <span className="option-label">Values separated by</span>
                <select className="option-input" value={split} onChange={(e) => setSplit(e.target.value as SplitMode)}>
                  <option value="newline">New lines</option>
                  <option value="auto">Lines, commas, tabs, ;</option>
                  <option value="comma">Commas</option>
                  <option value="tab">Tabs</option>
                  <option value="semicolon">Semicolons</option>
                  <option value="whitespace">Any whitespace</option>
                </select>
              </label>
              <label className="option-item option-checkbox">
                <input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} />
                <span className="option-label">Case sensitive</span>
              </label>
              <label className="option-item option-checkbox">
                <input type="checkbox" checked={trim} onChange={(e) => setTrim(e.target.checked)} />
                <span className="option-label">Trim spaces</span>
              </label>
              <label className="option-item option-checkbox">
                <input type="checkbox" checked={ignoreEmpty} onChange={(e) => setIgnoreEmpty(e.target.checked)} />
                <span className="option-label">Ignore empty</span>
              </label>
            </div>
          </div>
          <div className="options-group">
            <div className="options-group-title">Output</div>
            <div className="options-grid">
              <label className="option-item option-stacked">
                <span className="option-label">Order</span>
                <select className="option-input" value={order} onChange={(e) => setOrder(e.target.value as DuplicateOptions['order'])}>
                  <option value="original">As first seen</option>
                  <option value="asc">A → Z</option>
                  <option value="count">Most repeated first</option>
                </select>
              </label>
              <label className="option-item option-stacked">
                <span className="option-label">Unique list as</span>
                <select className="option-input" value={joinMode} onChange={(e) => setJoinMode(e.target.value as JoinMode)}>
                  <option value="newline">One per line</option>
                  <option value="comma">a,b</option>
                  <option value="comma-space">a, b</option>
                  <option value="quoted">'a', 'b'</option>
                </select>
              </label>
              <label className="option-item option-stacked">
                <span className="option-label">Copy duplicates as</span>
                <select className="option-input" value={dupFormat} onChange={(e) => setDupFormat(e.target.value as DupFormat)}>
                  <option value="value-count">value × count</option>
                  <option value="tab">value [tab] count (Excel)</option>
                  <option value="csv">CSV with header</option>
                  <option value="repeat">value (n times, lines …)</option>
                  <option value="value-only">Values only</option>
                </select>
              </label>
            </div>
          </div>
        </div>
      </section>

      <div className="stat-row">
        <div className="stat">
          <span className="stat-value">{report.total}</span>
          <span className="stat-label">values in</span>
        </div>
        <div className="stat">
          <span className="stat-value">{report.unique.length}</span>
          <span className="stat-label">unique</span>
        </div>
        <div className="stat stat-warn">
          <span className="stat-value">{report.duplicates.length}</span>
          <span className="stat-label">values repeated</span>
        </div>
        <div className="stat">
          <span className="stat-value">{report.extraCopies}</span>
          <span className="stat-label">extra copies removed</span>
        </div>
        {report.empties > 0 && (
          <div className="stat">
            <span className="stat-value">{report.empties}</span>
            <span className="stat-label">empty skipped</span>
          </div>
        )}
      </div>

      <div className="panes-3">
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">Input</span>
            <div className="pane-actions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setInput('')} disabled={!input}>
                <Trash2 size={14} />
                <span>Clear</span>
              </button>
            </div>
          </div>
          <textarea
            className="code-textarea"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste your list here..."
            spellCheck={false}
            aria-label="Input list"
          />
        </section>

        <section className="pane">
          <div className="pane-header">
            <div className="pane-title-group">
              <span className="pane-title">Without duplicates</span>
              <span className="badge">{report.unique.length}</span>
            </div>
            <div className="pane-actions">
              <CopyButton text={uniqueText} primary />
            </div>
          </div>
          <textarea className="code-textarea" value={uniqueText} readOnly spellCheck={false} aria-label="Unique values" />
        </section>

        <section className="pane">
          <div className="pane-header">
            <div className="pane-title-group">
              <span className="pane-title">Duplicates & counts</span>
              <span className="badge badge-warn">{report.duplicates.length}</span>
            </div>
            <div className="pane-actions">
              <CopyButton text={dupCopy} primary />
            </div>
          </div>
          <div className="custom-scroll-pane">
            {report.duplicates.length === 0 ? (
              <p className="muted-hint">{report.total ? 'No duplicates found.' : 'Duplicated values will be listed here.'}</p>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Value</th>
                    <th className="num">Count</th>
                    <th>Lines</th>
                  </tr>
                </thead>
                <tbody>
                  {report.duplicates.map((d) => (
                    <tr key={d.value}>
                      <td>
                        <code>{d.value === '' ? '(empty)' : d.value}</code>
                      </td>
                      <td className="num">
                        <span className="count-bar" style={{ width: `${(d.count / maxCount) * 48}px` }} />
                        {d.count}
                      </td>
                      <td className="muted">{d.positions.join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
