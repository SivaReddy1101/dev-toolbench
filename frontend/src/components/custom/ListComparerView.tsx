import { useMemo, useState } from 'react';

export default function ListComparerView() {
  const [listA, setListA] = useState('apple\nbanana\ncherry\ndate');
  const [listB, setListB] = useState('banana\ndate\nelderberry\nfig');
  const [caseSensitive, setCaseSensitive] = useState(true);
  const [trimLines, setTrimLines] = useState(true);

  const comparison = useMemo(() => {
    const normalize = (s: string) => {
      const t = trimLines ? s.trim() : s;
      return caseSensitive ? t : t.toLowerCase();
    };

    const rawA = listA.split(/\r?\n/).filter((l) => (trimLines ? l.trim() !== '' : l !== ''));
    const rawB = listB.split(/\r?\n/).filter((l) => (trimLines ? l.trim() !== '' : l !== ''));

    const mapA = new Map<string, string>();
    for (const item of rawA) {
      const key = normalize(item);
      if (!mapA.has(key)) mapA.set(key, trimLines ? item.trim() : item);
    }

    const mapB = new Map<string, string>();
    for (const item of rawB) {
      const key = normalize(item);
      if (!mapB.has(key)) mapB.set(key, trimLines ? item.trim() : item);
    }

    const onlyA: string[] = [];
    const onlyB: string[] = [];
    const both: string[] = [];

    for (const [k, v] of mapA.entries()) {
      if (mapB.has(k)) both.push(v);
      else onlyA.push(v);
    }
    for (const [k, v] of mapB.entries()) {
      if (!mapA.has(k)) onlyB.push(v);
    }

    return { onlyA, onlyB, both };
  }, [listA, listB, caseSensitive, trimLines]);

  return (
    <div className="tool-view">
      <div className="options-bar">
        <div className="options-grid">
          <label className="option-item option-checkbox">
            <input
              type="checkbox"
              checked={caseSensitive}
              onChange={(e) => setCaseSensitive(e.target.checked)}
            />
            <span className="option-label">Case sensitive</span>
          </label>
          <label className="option-item option-checkbox">
            <input
              type="checkbox"
              checked={trimLines}
              onChange={(e) => setTrimLines(e.target.checked)}
            />
            <span className="option-label">Trim whitespace</span>
          </label>
        </div>
      </div>

      <div className="panes">
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">List A</span>
          </div>
          <textarea
            className="code-textarea"
            value={listA}
            aria-label="List A"
            onChange={(e) => setListA(e.target.value)}
            spellCheck={false}
          />
        </section>
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">List B</span>
          </div>
          <textarea
            className="code-textarea"
            value={listB}
            aria-label="List B"
            onChange={(e) => setListB(e.target.value)}
            spellCheck={false}
          />
        </section>
      </div>

      <div className="panes-3">
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">In A only ({comparison.onlyA.length})</span>
          </div>
          <textarea className="code-textarea" aria-label="In A only" readOnly value={comparison.onlyA.join('\n')} />
        </section>
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">In Both ({comparison.both.length})</span>
          </div>
          <textarea className="code-textarea" aria-label="In both" readOnly value={comparison.both.join('\n')} />
        </section>
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">In B only ({comparison.onlyB.length})</span>
          </div>
          <textarea className="code-textarea" aria-label="In B only" readOnly value={comparison.onlyB.join('\n')} />
        </section>
      </div>
    </div>
  );
}
