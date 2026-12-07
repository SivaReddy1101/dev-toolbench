import { useMemo, useState } from 'react';

interface MatchItem {
  index: number;
  text: string;
  groups: string[];
}

export default function RegexTesterView() {
  const [pattern, setPattern] = useState('([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})');
  const [flags, setFlags] = useState('g');
  const [testText, setTestText] = useState(
    'Contact support@example.com or sales@toolbench.dev for help.',
  );
  const [replacement, setReplacement] = useState('[$1 at $2]');

  const result = useMemo(() => {
    if (!pattern) {
      return { matches: [] as MatchItem[], replaced: testText, error: undefined };
    }
    try {
      const re = new RegExp(pattern, flags);
      const matches: MatchItem[] = [];

      if (flags.includes('g')) {
        for (const m of testText.matchAll(re)) {
          matches.push({
            index: m.index ?? 0,
            text: m[0],
            groups: m.slice(1),
          });
          if (matches.length >= 200) break;
        }
      } else {
        const m = re.exec(testText);
        if (m) {
          matches.push({
            index: m.index,
            text: m[0],
            groups: m.slice(1),
          });
        }
      }

      const replaced = testText.replace(re, replacement);
      return { matches, replaced, error: undefined };
    } catch (err) {
      return {
        matches: [] as MatchItem[],
        replaced: '',
        error: err instanceof Error ? `Invalid regular expression: ${err.message}` : 'Invalid regex.',
      };
    }
  }, [pattern, flags, testText, replacement]);

  return (
    <div className="tool-view">
      <div className="options-bar">
        <div className="options-grid" style={{ width: '100%' }}>
          <label className="option-item" style={{ flex: 1 }}>
            <span className="option-label">Pattern</span>
            <input
              type="text"
              className="option-input"
              style={{ width: '100%', fontFamily: 'ui-monospace, monospace' }}
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              placeholder="Regular expression..."
            />
          </label>
          <label className="option-item">
            <span className="option-label">Flags</span>
            <input
              type="text"
              className="option-input"
              style={{ width: '70px', fontFamily: 'ui-monospace, monospace' }}
              value={flags}
              onChange={(e) => setFlags(e.target.value)}
              placeholder="gim"
            />
          </label>
          <label className="option-item">
            <span className="option-label">Replace</span>
            <input
              type="text"
              className="option-input"
              value={replacement}
              onChange={(e) => setReplacement(e.target.value)}
              placeholder="Replacement..."
            />
          </label>
        </div>
      </div>

      {result.error && (
        <div className="inline-error" role="alert">
          <strong>Error:</strong> {result.error}
        </div>
      )}

      <div className="panes">
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">Test String</span>
            <span className="pane-info">{result.matches.length} match(es)</span>
          </div>
          <textarea
            aria-label="Test string"
            className="code-textarea"
            value={testText}
            onChange={(e) => setTestText(e.target.value)}
            spellCheck={false}
          />
        </section>

        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">Matches &amp; Replaced Output</span>
          </div>
          <div className="custom-scroll-pane">
            <div className="pane-subtitle">Matches</div>
            {result.matches.length === 0 ? (
              <div className="muted-hint">No matches found.</div>
            ) : (
              <ul className="match-list">
                {result.matches.map((m, idx) => (
                  <li key={idx}>
                    <code>{m.text}</code> <span className="muted-hint">@ index {m.index}</span>
                    {m.groups.length > 0 && (
                      <span className="muted-hint">
                        {' '}
                        (groups: {m.groups.map((g, gi) => `$${gi + 1}=${JSON.stringify(g)}`).join(', ')})
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div className="pane-subtitle" style={{ marginTop: 14 }}>
              Replaced Text
            </div>
            <pre className="diff-output">{result.replaced}</pre>
          </div>
        </section>
      </div>
    </div>
  );
}
