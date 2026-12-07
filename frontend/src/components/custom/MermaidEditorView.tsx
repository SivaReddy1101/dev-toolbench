import { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import { Check, Copy, Download, Trash2, Upload } from 'lucide-react';

type MermaidTheme = 'default' | 'dark' | 'forest' | 'neutral' | 'base';

interface TemplatePreset {
  id: string;
  label: string;
  code: string;
}

const PRESETS: TemplatePreset[] = [
  {
    id: 'flowchart',
    label: 'Flowchart',
    code: `flowchart TD
    A[Client Request] --> B{Authenticated?}
    B -- Yes --> C[Load User Profile]
    B -- No --> D[Return 401]
    C --> E[Render Dashboard]`,
  },
  {
    id: 'sequence',
    label: 'Sequence',
    code: `sequenceDiagram
    participant U as User
    participant A as API
    participant D as Database
    U->>A: POST /login
    A->>D: Query user by email
    D-->>A: User record
    A-->>U: 200 OK (JWT)`,
  },
  {
    id: 'er',
    label: 'ER Diagram',
    code: `erDiagram
    CUSTOMER ||--o{ ORDER : places
    ORDER ||--|{ LINE_ITEM : contains
    PRODUCT ||--o{ LINE_ITEM : "ordered in"
    CUSTOMER {
      string id PK
      string name
      string email
    }`,
  },
  {
    id: 'state',
    label: 'State',
    code: `stateDiagram-v2
    [*] --> Draft
    Draft --> Review : Submit
    Review --> Approved : Approve
    Review --> Draft : Request Changes
    Approved --> [*]`,
  },
];

export default function MermaidEditorView() {
  const [code, setCode] = useState(PRESETS[0].code);
  const [theme, setTheme] = useState<MermaidTheme>('default');
  const [svg, setSvg] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const renderCounterRef = useRef(0);

  useEffect(() => {
    const trimmed = code.trim();
    if (!trimmed) {
      setSvg('');
      setError(null);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const id = `mermaid-preview-${++renderCounterRef.current}`;
      try {
        mermaid.initialize({
          startOnLoad: false,
          theme,
          securityLevel: 'strict',
        });
        const result = await mermaid.render(id, trimmed);
        if (!cancelled) {
          setSvg(result.svg);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : 'Invalid Mermaid syntax.';
          setError(message);
        }
        const orphan = document.getElementById(`d${id}`);
        orphan?.remove();
      }
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [code, theme]);

  const handleLoadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCode(reader.result);
      }
    };
    reader.onerror = () => setError(`Could not read file "${file.name}".`);
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDownloadSvg = () => {
    if (!svg) return;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mermaid-diagram.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopySvg = async () => {
    if (!svg) return;
    try {
      await navigator.clipboard.writeText(svg);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setError('Could not copy SVG to clipboard.');
    }
  };

  return (
    <div className="tool-view">
      <section className="options-bar" aria-label="Diagram options">
        <div className="options-grid">
          <label className="option-item">
            <span className="option-label">Theme</span>
            <select
              className="option-input"
              value={theme}
              onChange={(e) => setTheme(e.target.value as MermaidTheme)}
            >
              <option value="default">Default</option>
              <option value="dark">Dark</option>
              <option value="forest">Forest</option>
              <option value="neutral">Neutral</option>
              <option value="base">Base</option>
            </select>
          </label>
          <div className="option-item">
            <span className="option-label">Templates</span>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setCode(preset.code)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="inline-error" role="alert">
          <strong>Syntax error:</strong> {error}
        </div>
      )}

      <div className="panes">
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">Mermaid Source</span>
            <div className="pane-actions">
              <input
                ref={fileInputRef}
                type="file"
                accept=".mmd,.mermaid,.txt,.md"
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
                onChange={handleLoadFile}
              />
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={14} />
                <span>Load</span>
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setCode('');
                  setSvg('');
                  setError(null);
                }}
                disabled={!code}
              >
                <Trash2 size={14} />
                <span>Clear</span>
              </button>
            </div>
          </div>
          <textarea
            className="code-textarea"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Enter Mermaid diagram syntax..."
            spellCheck={false}
            aria-label="Mermaid Source"
          />
        </section>

        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">Preview</span>
            <div className="pane-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleCopySvg}
                disabled={!svg}
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? 'Copied' : 'Copy SVG'}</span>
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleDownloadSvg}
                disabled={!svg}
              >
                <Download size={14} />
                <span>Download SVG</span>
              </button>
            </div>
          </div>
          <div
            className="custom-scroll-pane"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: theme === 'dark' ? '#111827' : '#ffffff',
            }}
          >
            {svg ? (
              <div
                style={{ maxWidth: '100%' }}
                dangerouslySetInnerHTML={{ __html: svg }}
              />
            ) : (
              // The preview follows the diagram theme, not the app theme, so the hint picks its own readable grey.
              <span className="muted-hint" style={{ color: theme === 'dark' ? '#9ca3af' : '#4b5563' }}>
                Enter Mermaid syntax to render diagram...
              </span>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
