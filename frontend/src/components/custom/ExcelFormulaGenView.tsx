import { useMemo, useState } from 'react';
import { CheckCircle2, Plus, Trash2, Wand2, XCircle } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import {
  synthesizeExcelFormulas,
  type ExcelExamplePair,
} from '../../utils/excel-formula-gen';

interface Preset {
  label: string;
  startCell: string;
  colDelim: string;
  pairs: ExcelExamplePair[];
}

const PRESETS: Preset[] = [
  {
    label: 'Swap First Last → Last, First',
    startCell: 'A2',
    colDelim: '|',
    pairs: [
      { input: 'Jane Developer', output: 'Developer, Jane' },
      { input: 'John Smith', output: 'Smith, John' },
    ],
  },
  {
    label: 'Sum Range (A2 | B2 | C2)',
    startCell: 'A2',
    colDelim: '|',
    pairs: [
      { input: '10 | 20 | 30', output: '60' },
      { input: '5 | 15 | 25', output: '45' },
    ],
  },
  {
    label: 'Extract inside <...>',
    startCell: 'A2',
    colDelim: '|',
    pairs: [
      { input: 'Jane <jane@example.com>', output: 'jane@example.com' },
      { input: 'Bob <bob@toolbench.dev>', output: 'bob@toolbench.dev' },
    ],
  },
  {
    label: 'Format Date (dd/mm/yyyy)',
    startCell: 'A2',
    colDelim: '|',
    pairs: [
      { input: '2026-12-05', output: '05/12/2026' },
      { input: '2025-01-19', output: '19/01/2025' },
    ],
  },
  {
    label: 'Pass / Fail IF (>= 50)',
    startCell: 'A2',
    colDelim: '|',
    pairs: [
      { input: '85', output: 'Pass' },
      { input: '40', output: 'Fail' },
      { input: '50', output: 'Pass' },
    ],
  },
  {
    label: 'Join Columns (A2 | B2)',
    startCell: 'A2',
    colDelim: '|',
    pairs: [
      { input: 'Jane | Developer', output: 'Jane Developer' },
      { input: 'John | Smith', output: 'John Smith' },
    ],
  },
];

export default function ExcelFormulaGenView() {
  const [startCell, setStartCell] = useState('A2');
  const [colDelim, setColDelim] = useState('|');
  const [pairs, setPairs] = useState<ExcelExamplePair[]>(PRESETS[0].pairs);
  const [selectedId, setSelectedId] = useState('');

  const candidates = useMemo(
    () => synthesizeExcelFormulas(pairs, startCell, colDelim),
    [pairs, startCell, colDelim],
  );

  const active = useMemo(() => {
    if (candidates.length === 0) return null;
    return candidates.find((c) => c.id === selectedId) ?? candidates[0];
  }, [candidates, selectedId]);

  const updatePair = (idx: number, field: 'input' | 'output', value: string) => {
    setPairs((prev) => prev.map((p, i) => (i === idx ? { ...p, [field]: value } : p)));
  };

  const addPair = () => setPairs((prev) => [...prev, { input: '', output: '' }]);
  const removePair = (idx: number) =>
    setPairs((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));

  const applyPreset = (p: Preset) => {
    setStartCell(p.startCell);
    setColDelim(p.colDelim);
    setPairs(p.pairs);
    setSelectedId('');
  };

  return (
    <div className="tool-view">
      <div className="options-bar" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
        <div className="options-grid">
          <label className="option-item">
            <span className="option-label">First cell</span>
            <input
              type="text"
              className="option-input"
              style={{ width: 72, fontFamily: 'ui-monospace, monospace' }}
              value={startCell}
              onChange={(e) => setStartCell(e.target.value)}
              placeholder="A2"
            />
          </label>
          <label className="option-item">
            <span className="option-label">Multi-column delimiter</span>
            <select
              className="option-input"
              value={colDelim}
              onChange={(e) => setColDelim(e.target.value)}
            >
              <option value="|">Pipe (|)</option>
              <option value={'\t'}>Tab</option>
              <option value=";">Semicolon (;)</option>
            </select>
          </label>
        </div>
        <div className="options-grid" style={{ gap: 8 }}>
          <span className="option-label">Examples:</span>
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className="btn btn-sm"
              onClick={() => applyPreset(p)}
            >
              <Wand2 size={13} />
              <span>{p.label}</span>
            </button>
          ))}
        </div>
      </div>

      <section className="pane">
        <div className="pane-header">
          <span className="pane-title">1. Input Cell Value(s) → Expected Excel Output</span>
          <button type="button" className="btn btn-primary btn-sm" onClick={addPair}>
            <Plus size={14} />
            <span>Add example</span>
          </button>
        </div>
        <div className="custom-scroll-pane" style={{ minHeight: 0 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {pairs.map((pair, idx) => (
              <div
                key={idx}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) auto',
                  gap: 8,
                  alignItems: 'center',
                }}
              >
                <input
                  type="text"
                  className="option-input"
                  style={{ fontFamily: 'ui-monospace, monospace', minWidth: 0, width: '100%' }}
                  value={pair.input}
                  onChange={(e) => updatePair(idx, 'input', e.target.value)}
                  placeholder={`Cell ${startCell} value (or A2 ${colDelim} B2)`}
                  aria-label={`Excel input ${idx + 1}`}
                />
                <input
                  type="text"
                  className="option-input"
                  style={{ fontFamily: 'ui-monospace, monospace', minWidth: 0, width: '100%' }}
                  value={pair.output}
                  onChange={(e) => updatePair(idx, 'output', e.target.value)}
                  placeholder={`Expected formula output #${idx + 1}`}
                  aria-label={`Excel expected output ${idx + 1}`}
                />
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  onClick={() => removePair(idx)}
                  disabled={pairs.length <= 1}
                  title="Remove example"
                  aria-label={`Remove example ${idx + 1}`}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="panes">
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">2. Generated Excel Formulas ({candidates.length})</span>
          </div>
          <div className="custom-scroll-pane">
            {candidates.length === 0 ? (
              <div className="muted-hint">
                Enter Input and Expected Output examples above to synthesize matching Excel formulas.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {candidates.map((c) => {
                  const isSelected = active?.id === c.id;
                  const allPassed = c.matchedCount === c.totalCount;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      className="tool-card"
                      style={{
                        borderColor: isSelected ? 'var(--accent)' : undefined,
                        background: isSelected ? 'var(--bg-hover)' : undefined,
                      }}
                      onClick={() => setSelectedId(c.id)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                        <strong>{c.label}</strong>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                          <span className="offline-badge">{c.compatibility}</span>
                          {allPassed ? (
                            <CheckCircle2 size={14} color="#22c55e" />
                          ) : (
                            <XCircle size={14} color="#f59e0b" />
                          )}
                          {c.matchedCount}/{c.totalCount}
                        </span>
                      </div>
                      <div style={{ fontFamily: 'ui-monospace, monospace', fontSize: 13, marginTop: 4 }}>
                        <code>{c.classicFormula}</code>
                      </div>
                      <div className="tool-card-desc">{c.explanation}</div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">3. Newer &amp; Older Excel Formulas</span>
          </div>
          <div className="custom-scroll-pane">
            {active ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <div className="pane-subtitle">Older Excel (2007–2019 / Google Sheets Compatible)</div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <code
                      style={{
                        flex: 1,
                        padding: '10px 12px',
                        background: 'var(--bg-subtle)',
                        borderRadius: 6,
                        fontSize: 13.5,
                      }}
                    >
                      {active.classicFormula}
                    </code>
                    <CopyButton text={active.classicFormula} label="Copy Older" />
                  </div>
                </div>

                <div>
                  <div className="pane-subtitle">
                    Newer Excel (2021 / Microsoft 365)
                    {active.modernFormula === active.classicFormula ? ' — Same (Universal)' : ''}
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <code
                      style={{
                        flex: 1,
                        padding: '10px 12px',
                        background: 'var(--bg-subtle)',
                        borderRadius: 6,
                        fontSize: 13.5,
                      }}
                    >
                      {active.modernFormula}
                    </code>
                    <CopyButton text={active.modernFormula} label="Copy Newer" />
                  </div>
                </div>

                <div>
                  <div className="pane-subtitle">How it works</div>
                  <p style={{ margin: 0 }}>{active.explanation}</p>
                </div>

                <div>
                  <div className="pane-subtitle">Example Verification</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12.5 }}>
                    {active.results.map((r, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {r.passed ? (
                          <CheckCircle2 size={14} color="#22c55e" />
                        ) : (
                          <XCircle size={14} color="#ef4444" />
                        )}
                        <code>{r.input}</code> → <code>{r.actual}</code>
                        {!r.passed && <span className="muted-hint">(expected: {r.expected})</span>}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="muted-hint">Select a formula on the left to inspect and copy it.</div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
