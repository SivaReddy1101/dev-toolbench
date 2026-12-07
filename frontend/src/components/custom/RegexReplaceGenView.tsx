import { useMemo, useState } from 'react';
import { CheckCircle2, Plus, Trash2, Wand2, XCircle } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import {
  buildReplaceSnippets,
  synthesizeFromTextBlocks,
  synthesizeRegexReplace,
  type ExamplePair,
} from '../../utils/regex-replace-gen';

interface Preset {
  label: string;
  pairs: ExamplePair[];
  sampleTest: string;
  blockInput?: string;
  blockOutput?: string;
}

const PRESETS: Preset[] = [
  {
    label: 'Date YYYY-MM-DD → DD/MM/YYYY',
    pairs: [
      { input: '2026-12-05', output: '05/12/2026' },
      { input: '2025-01-19', output: '19/01/2025' },
    ],
    sampleTest: '2026-12-05\n2024-07-04\n2023-11-30',
  },
  {
    label: 'Swap First Last → Last, First',
    pairs: [
      { input: 'Jane Developer', output: 'Developer, Jane' },
      { input: 'John Smith', output: 'Smith, John' },
    ],
    sampleTest: 'Jane Developer\nJohn Smith\nAda Lovelace',
  },
  {
    label: 'Extract Email from <...>',
    pairs: [
      { input: 'Jane <jane@example.com>', output: 'jane@example.com' },
      { input: 'Bob <bob@toolbench.dev>', output: 'bob@toolbench.dev' },
    ],
    sampleTest: 'Jane <jane@example.com>\nAlice <alice@test.org>',
  },
  {
    label: 'Join Lines with ", "',
    pairs: [{ input: 'apple', output: 'apple' }],
    blockInput: 'apple\nbanana\ncherry',
    blockOutput: 'apple, banana, cherry',
    sampleTest: 'one\ntwo\nthree',
  },
  {
    label: 'Remove Blank Lines',
    pairs: [{ input: 'line1', output: 'line1' }],
    blockInput: 'line1\n\nline2\n\nline3',
    blockOutput: 'line1\nline2\nline3',
    sampleTest: 'alpha\n\nbeta\n\ngamma',
  },
];

export default function RegexReplaceGenView() {
  const [inputMode, setInputMode] = useState<'block' | 'pairs'>('block');
  const [blockInput, setBlockInput] = useState(
    PRESETS[0].pairs.map((p) => p.input).join('\n'),
  );
  const [blockOutput, setBlockOutput] = useState(
    PRESETS[0].pairs.map((p) => p.output).join('\n'),
  );
  const [pairs, setPairs] = useState<ExamplePair[]>(PRESETS[0].pairs);
  const [selectedId, setSelectedId] = useState<string>('');
  const [testText, setTestText] = useState<string>(PRESETS[0].sampleTest);
  const [dialect, setDialect] = useState<'npp' | 'vscode' | 'js' | 'python'>('npp');

  const candidates = useMemo(
    () =>
      inputMode === 'block'
        ? synthesizeFromTextBlocks(blockInput, blockOutput)
        : synthesizeRegexReplace(pairs),
    [inputMode, blockInput, blockOutput, pairs],
  );

  const active = useMemo(() => {
    if (candidates.length === 0) return null;
    return candidates.find((c) => c.id === selectedId) ?? candidates[0];
  }, [candidates, selectedId]);

  const snippets = useMemo(() => (active ? buildReplaceSnippets(active) : null), [active]);

  const testResult = useMemo(() => {
    if (!active) return { output: '', matched: 0, total: 0 };
    try {
      const isWholeBlock = active.id.startsWith('block-');
      const re = new RegExp(
        active.find,
        isWholeBlock
          ? active.flags
          : active.flags.includes('g')
            ? `${active.flags}m`
            : `${active.flags}gm`,
      );
      const rep = active.replace.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
      if (isWholeBlock) {
        const out = testText.replace(/\r\n/g, '\n').replace(re, rep);
        return { output: out, matched: out !== testText.replace(/\r\n/g, '\n') ? 1 : 0, total: 1 };
      }
      const lines = testText.split(/\r?\n/);
      let matched = 0;
      const out = lines
        .map((line) => {
          re.lastIndex = 0;
          if (re.test(line)) matched++;
          re.lastIndex = 0;
          return line.replace(re, rep);
        })
        .join('\n');
      return { output: out, matched, total: lines.filter((l) => l.length > 0).length };
    } catch {
      return { output: '', matched: 0, total: 0 };
    }
  }, [active, testText]);

  const handleTextareaTab = (
    e: React.KeyboardEvent<HTMLTextAreaElement>,
    value: string,
    setter: (v: string) => void,
  ) => {
    if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      setter(value.slice(0, start) + '\t' + value.slice(end));
      window.requestAnimationFrame(() => {
        el.setSelectionRange(start + 1, start + 1);
      });
    }
  };

  const updatePair = (idx: number, field: 'input' | 'output', value: string) => {
    setPairs((prev) => prev.map((p, i) => (i === idx ? { ...p, [field]: value } : p)));
  };

  const addPair = () => {
    setPairs((prev) => [...prev, { input: '', output: '' }]);
  };

  const removePair = (idx: number) => {
    setPairs((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const applyPreset = (preset: Preset) => {
    setPairs(preset.pairs);
    setBlockInput(preset.blockInput ?? preset.pairs.map((p) => p.input).join('\n'));
    setBlockOutput(preset.blockOutput ?? preset.pairs.map((p) => p.output).join('\n'));
    setTestText(preset.sampleTest);
    setSelectedId('');
    // Joining lines or removing blank lines works on the whole text: it has no one-line pairs.
    if (preset.blockInput !== undefined) setInputMode('block');
  };

  return (
    <div className="tool-view">
      <div className="options-bar" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
        <div className="options-grid">
          <span className="option-label">Input mode:</span>
          <div className="seg" role="tablist" aria-label="Input mode">
            <button
              type="button"
              role="tab"
              aria-selected={inputMode === 'block'}
              className={inputMode === 'block' ? 'seg-active' : ''}
              onClick={() => setInputMode('block')}
            >
              Text Block (Multi-line)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={inputMode === 'pairs'}
              className={inputMode === 'pairs' ? 'seg-active' : ''}
              onClick={() => setInputMode('pairs')}
            >
              Line-by-line Pairs
            </button>
          </div>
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

      {inputMode === 'block' ? (
        <div className="panes">
          <section className="pane">
            <div className="pane-header">
              <span className="pane-title">1. Input Text (Before)</span>
            </div>
            <textarea
              className="code-textarea"
              style={{ minHeight: 150 }}
              value={blockInput}
              onChange={(e) => setBlockInput(e.target.value)}
              onKeyDown={(e) => handleTextareaTab(e, blockInput, setBlockInput)}
              placeholder="Paste multi-line text, logs, CSV, or code here..."
              spellCheck={false}
              aria-label="Input text block"
            />
          </section>
          <section className="pane">
            <div className="pane-header">
              <span className="pane-title">Expected Output Text (After)</span>
            </div>
            <textarea
              className="code-textarea"
              style={{ minHeight: 150 }}
              value={blockOutput}
              onChange={(e) => setBlockOutput(e.target.value)}
              onKeyDown={(e) => handleTextareaTab(e, blockOutput, setBlockOutput)}
              placeholder="Paste or type the expected result after Find & Replace..."
              spellCheck={false}
              aria-label="Expected output text block"
            />
          </section>
        </div>
      ) : (
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">1. Input → Expected Output Examples</span>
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
                    placeholder={`Input #${idx + 1} (e.g. 2026-12-05)`}
                    aria-label={`Input example ${idx + 1}`}
                  />
                  <input
                    type="text"
                    className="option-input"
                    style={{ fontFamily: 'ui-monospace, monospace', minWidth: 0, width: '100%' }}
                    value={pair.output}
                    onChange={(e) => updatePair(idx, 'output', e.target.value)}
                    placeholder={`Expected output #${idx + 1} (e.g. 05/12/2026)`}
                    aria-label={`Output example ${idx + 1}`}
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
      )}

      <div className="panes">
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">2. Generated Regex Patterns ({candidates.length})</span>
          </div>
          <div className="custom-scroll-pane">
            {candidates.length === 0 ? (
              <div className="muted-hint">
                Enter Input and Expected Output text above to synthesize Find &amp; Replace regexes.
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
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
                          {allPassed ? (
                            <CheckCircle2 size={14} color="#22c55e" />
                          ) : (
                            <XCircle size={14} color="#f59e0b" />
                          )}
                          {c.matchedCount}/{c.totalCount} matched
                        </span>
                      </div>
                      <div className="tool-card-desc">{c.description}</div>
                      <div style={{ fontFamily: 'ui-monospace, monospace', fontSize: 12, marginTop: 4 }}>
                        <div>Find: <code>{c.find}</code></div>
                        <div>Replace: <code>{c.replace || '(empty)'}</code></div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">3. Ready to Paste (Notepad++ / VS Code / Code)</span>
          </div>
          <div className="custom-scroll-pane">
            {active && snippets ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="options-grid">
                  {(
                    [
                      ['npp', 'Notepad++'],
                      ['vscode', 'VS Code'],
                      ['js', 'JavaScript'],
                      ['python', 'Python'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      className={`btn btn-sm ${dialect === id ? 'btn-primary' : 'btn-ghost'}`}
                      onClick={() => setDialect(id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {(dialect === 'npp' || dialect === 'vscode') && (
                  <>
                    <div>
                      <div className="pane-subtitle">Find What (Search Mode: Regular Expression)</div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <code style={{ flex: 1, padding: '8px 10px', background: 'var(--bg-subtle)', borderRadius: 6 }}>
                          {snippets.notepadPlusPlus.find}
                        </code>
                        <CopyButton text={snippets.notepadPlusPlus.find} label="Copy Find" />
                      </div>
                    </div>
                    <div>
                      <div className="pane-subtitle">Replace With</div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <code style={{ flex: 1, padding: '8px 10px', background: 'var(--bg-subtle)', borderRadius: 6 }}>
                          {snippets.notepadPlusPlus.replace || '(empty)'}
                        </code>
                        <CopyButton text={snippets.notepadPlusPlus.replace} label="Copy Replace" />
                      </div>
                    </div>
                  </>
                )}

                {dialect === 'js' && (
                  <div>
                    <div className="pane-subtitle">JavaScript</div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <code style={{ flex: 1, padding: '8px 10px', background: 'var(--bg-subtle)', borderRadius: 6 }}>
                        {snippets.javascript}
                      </code>
                      <CopyButton text={snippets.javascript} label="Copy" />
                    </div>
                  </div>
                )}

                {dialect === 'python' && (
                  <div>
                    <div className="pane-subtitle">Python (re.sub)</div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <code style={{ flex: 1, padding: '8px 10px', background: 'var(--bg-subtle)', borderRadius: 6 }}>
                        {snippets.python}
                      </code>
                      <CopyButton text={snippets.python} label="Copy" />
                    </div>
                  </div>
                )}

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
              <div className="muted-hint">Select or generate a pattern to see copyable Find &amp; Replace syntax.</div>
            )}
          </div>
        </section>
      </div>

      <div className="panes">
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">Test on New Lines</span>
          </div>
          <textarea
            className="code-textarea"
            style={{ minHeight: 130 }}
            value={testText}
            aria-label="Lines to test"
            onChange={(e) => setTestText(e.target.value)}
            onKeyDown={(e) => handleTextareaTab(e, testText, setTestText)}
            placeholder="Paste lines to test the generated Find & Replace..."
            spellCheck={false}
          />
        </section>
        <section className="pane">
          <div className="pane-header">
            <div className="pane-title-group">
              <span className="pane-title">Transformed Output</span>
              {active && testText.trim() && (
                <span className="pane-info">
                  {testResult.matched === 0
                    ? '0 lines matched (input format does not match generated regex)'
                    : `${testResult.matched}/${testResult.total} matched`}
                </span>
              )}
            </div>
            <CopyButton text={testResult.output} label="Copy Output" />
          </div>
          <textarea
            className="code-textarea"
            style={{ minHeight: 130 }}
            value={testResult.output}
            aria-label="Transformed output"
            readOnly
            spellCheck={false}
          />
        </section>
      </div>
    </div>
  );
}
