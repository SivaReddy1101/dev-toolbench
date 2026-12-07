import { useMemo, useState } from 'react';
import { diffLines } from 'diff';

export default function TextDiffView() {
  const [left, setLeft] = useState('alpha\nbeta\ngamma\ndelta');
  const [right, setRight] = useState('alpha\nbeta-2\ngamma\nepsilon');
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);

  const changes = useMemo(() => {
    return diffLines(left, right, { ignoreWhitespace });
  }, [left, right, ignoreWhitespace]);

  const stats = useMemo(() => {
    let added = 0;
    let removed = 0;
    for (const part of changes) {
      const count = part.count ?? 0;
      if (part.added) added += count;
      else if (part.removed) removed += count;
    }
    return { added, removed };
  }, [changes]);

  return (
    <div className="tool-view">
      <div className="options-bar">
        <label className="option-item option-checkbox">
          <input
            type="checkbox"
            checked={ignoreWhitespace}
            onChange={(e) => setIgnoreWhitespace(e.target.checked)}
          />
          <span className="option-label">Ignore whitespace</span>
        </label>
        <span className="pane-info">
          +{stats.added} added / -{stats.removed} removed
        </span>
      </div>

      <div className="panes">
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">Original (A)</span>
          </div>
          <textarea
            className="code-textarea"
            value={left}
            aria-label="Original text"
            onChange={(e) => setLeft(e.target.value)}
            placeholder="Original text..."
            spellCheck={false}
          />
        </section>
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">Modified (B)</span>
          </div>
          <textarea
            className="code-textarea"
            value={right}
            aria-label="Changed text"
            onChange={(e) => setRight(e.target.value)}
            placeholder="Modified text..."
            spellCheck={false}
          />
        </section>
      </div>

      <section className="pane">
        <div className="pane-header">
          <span className="pane-title">Unified Diff</span>
        </div>
        <pre className="custom-scroll-pane diff-output">
          {changes.map((part, i) => {
            const cls = part.added ? 'diff-add' : part.removed ? 'diff-rem' : 'diff-eq';
            const prefix = part.added ? '+ ' : part.removed ? '- ' : '  ';
            return (
              <span key={i} className={cls}>
                {part.value
                  .split('\n')
                  .filter((line, idx, arr) => !(idx === arr.length - 1 && line === ''))
                  .map((line) => `${prefix}${line}\n`)
                  .join('')}
              </span>
            );
          })}
        </pre>
      </section>
    </div>
  );
}
