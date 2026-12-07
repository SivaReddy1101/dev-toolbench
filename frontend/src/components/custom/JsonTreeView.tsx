import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

interface TreeNodeProps {
  label?: string;
  value: unknown;
  depth?: number;
}

function TreeNode({ label, value, depth = 0 }: TreeNodeProps) {
  const [expanded, setExpanded] = useState(depth < 2);

  const isArray = Array.isArray(value);
  const isObject = value !== null && typeof value === 'object' && !isArray;

  if (!isArray && !isObject) {
    const typeClass =
      value === null
        ? 'json-null'
        : typeof value === 'string'
          ? 'json-string'
          : typeof value === 'number'
            ? 'json-number'
            : 'json-boolean';

    return (
      <div className="tree-leaf" style={{ paddingLeft: `${depth * 16}px` }}>
        {label !== undefined && <span className="tree-key">"{label}": </span>}
        <span className={typeClass}>{JSON.stringify(value)}</span>
      </div>
    );
  }

  const entries: Array<[string, unknown]> = isArray
    ? (value as unknown[]).map((v, i) => [String(i), v])
    : Object.entries(value as Record<string, unknown>);

  const openBracket = isArray ? '[' : '{';
  const closeBracket = isArray ? ']' : '}';

  return (
    <div className="tree-branch">
      <button
        type="button"
        className="tree-toggle"
        style={{ paddingLeft: `${depth * 16}px` }}
        onClick={() => setExpanded((e) => !e)}
      >
        {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        {label !== undefined && <span className="tree-key">"{label}": </span>}
        <span className="tree-meta">
          {openBracket}
          {!expanded && ` ... ${entries.length} ${isArray ? 'items' : 'keys'} ${closeBracket}`}
        </span>
      </button>
      {expanded && (
        <div>
          {entries.map(([k, v]) => (
            <TreeNode key={k} label={isArray ? undefined : k} value={v} depth={depth + 1} />
          ))}
          <div className="tree-close" style={{ paddingLeft: `${depth * 16 + 18}px` }}>
            {closeBracket}
          </div>
        </div>
      )}
    </div>
  );
}

export default function JsonTreeView() {
  const [input, setInput] = useState(
    '{\n  "name": "Dev Toolbench",\n  "offline": true,\n  "phases": ["P0", "P1"],\n  "meta": { "version": 1 }\n}',
  );

  const parsed = useMemo(() => {
    const trimmed = input.trim();
    if (!trimmed) return { value: undefined, error: undefined };
    try {
      return { value: JSON.parse(trimmed) as unknown, error: undefined };
    } catch (err) {
      return {
        value: undefined,
        error: err instanceof Error ? `Invalid JSON: ${err.message}` : 'Invalid JSON.',
      };
    }
  }, [input]);

  return (
    <div className="tool-view">
      {parsed.error && (
        <div className="inline-error" role="alert">
          <strong>Error:</strong> {parsed.error}
        </div>
      )}
      <div className="panes">
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">JSON Input</span>
          </div>
          <textarea
            className="code-textarea"
            value={input}
            aria-label="JSON input"
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste JSON here..."
            spellCheck={false}
          />
        </section>
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">Tree View</span>
          </div>
          <div className="custom-scroll-pane tree-root">
            {parsed.value !== undefined ? (
              <TreeNode value={parsed.value} />
            ) : (
              <span className="muted-hint">Enter valid JSON to inspect its tree.</span>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
