import { useMemo, useState } from 'react';
import { Upload } from 'lucide-react';
import { JsonTable } from '../JsonTable';

const SAMPLE = `{
  "status": "ok",
  "data": [
    { "id": 101, "customer": "Acme Ltd", "total": 249.5, "paid": true,  "address": { "city": "Hyderabad", "zip": "500081" }, "items": [{ "sku": "A1", "qty": 2 }] },
    { "id": 102, "customer": "Globex",   "total": 99,    "paid": false, "address": { "city": "Pune", "zip": "411001" },      "items": [{ "sku": "B7", "qty": 1 }, { "sku": "C3", "qty": 4 }] },
    { "id": 103, "customer": "Initech",  "total": 1200,  "paid": true,  "address": null, "items": [] }
  ]
}`;

/** Accepts JSON, JSON Lines (one object per line) or a JS-style object pasted from logs. */
function parse(text: string): { value?: unknown; error?: string } {
  const t = text.trim();
  if (!t) return {};
  try {
    return { value: JSON.parse(t) };
  } catch (e) {
    const lines = t.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length > 1) {
      try {
        return { value: lines.map((l) => JSON.parse(l)) };
      } catch {
        // fall through
      }
    }
    return { error: e instanceof Error ? e.message : 'Not valid JSON' };
  }
}

export default function JsonTableView() {
  const [text, setText] = useState(SAMPLE);
  const parsed = useMemo(() => parse(text), [text]);

  return (
    <div className="tool-view">
      <div className="panes jt-panes">
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">JSON or JSON Lines</span>
            <div className="pane-actions">
              <label className="btn btn-ghost btn-sm">
                <Upload size={14} /> Open file
                <input type="file" accept=".json,.jsonl,.ndjson,.txt,application/json" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); e.target.value = ''; }} />
              </label>
            </div>
          </div>
          <textarea className="code-textarea" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} aria-label="JSON input" placeholder='[{"id":1,"name":"Ann"},{"id":2,"name":"Bo"}]' />
        </section>
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">Table</span>
          </div>
          {parsed.error ? <div className="inline-error" style={{ margin: 10 }}>{parsed.error}</div> : parsed.value !== undefined ? <JsonTable key={text.length} data={parsed.value} /> : <p className="muted" style={{ padding: 12 }}>Paste JSON to see it as a table.</p>}
        </section>
      </div>
    </div>
  );
}
