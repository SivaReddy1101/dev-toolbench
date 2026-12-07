import { useMemo, useState } from 'react';
import { diffJson } from 'diff';

function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v !== null && typeof v === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(v as Record<string, unknown>).sort()) {
      out[k] = sortKeys((v as Record<string, unknown>)[k]);
    }
    return out;
  }
  return v;
}

export default function JsonDiffView() {
  const [left, setLeft] = useState('{\n  "name": "app",\n  "version": 1,\n  "tags": ["a", "b"]\n}');
  const [right, setRight] = useState('{\n  "version": 2,\n  "name": "app",\n  "tags": ["a", "c"]\n}');
  const [ignoreOrder, setIgnoreOrder] = useState(true);

  const result = useMemo(() => {
    try {
      const a = JSON.parse(left);
      const b = JSON.parse(right);
      const normA = ignoreOrder ? sortKeys(a) : a;
      const normB = ignoreOrder ? sortKeys(b) : b;
      return { parts: diffJson(normA as object, normB as object), error: undefined };
    } catch (err) {
      return {
        parts: [],
        error: err instanceof Error ? `Invalid JSON: ${err.message}` : 'Invalid JSON.',
      };
    }
  }, [left, right, ignoreOrder]);

  return (
    <div className="tool-view">
      <div className="options-bar">
        <label className="option-item option-checkbox">
          <input
            type="checkbox"
            checked={ignoreOrder}
            onChange={(e) => setIgnoreOrder(e.target.checked)}
          />
          <span className="option-label">Ignore key order</span>
        </label>
      </div>

      {result.error && (
        <div className="inline-error" role="alert">
          <strong>Error:</strong> {result.error}
        </div>
      )}

      <div className="panes">
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">JSON A</span>
          </div>
          <textarea
            className="code-textarea"
            value={left}
            aria-label="Original JSON"
            onChange={(e) => setLeft(e.target.value)}
            spellCheck={false}
          />
        </section>
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">JSON B</span>
          </div>
          <textarea
            className="code-textarea"
            value={right}
            aria-label="Changed JSON"
            onChange={(e) => setRight(e.target.value)}
            spellCheck={false}
          />
        </section>
      </div>

      <section className="pane">
        <div className="pane-header">
          <span className="pane-title">JSON Diff</span>
        </div>
        <pre className="custom-scroll-pane diff-output">
          {result.parts.map((part, i) => {
            const cls = part.added ? 'diff-add' : part.removed ? 'diff-rem' : 'diff-eq';
            return (
              <span key={i} className={cls}>
                {part.value}
              </span>
            );
          })}
        </pre>
      </section>
    </div>
  );
}
