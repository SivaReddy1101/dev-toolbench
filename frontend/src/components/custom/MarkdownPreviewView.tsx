import { useMemo, useState } from 'react';
import { marked } from 'marked';
import { Copy, Check } from 'lucide-react';

export default function MarkdownPreviewView() {
  const [markdown, setMarkdown] = useState(
    '# Hello Dev Toolbench\n\nWrite **Markdown** on the left to preview it live.\n\n- Works 100% offline\n- Supports `code`, lists, and tables\n\n```ts\nconst ok = true;\n```',
  );
  const [copied, setCopied] = useState(false);

  const html = useMemo(() => {
    return marked.parse(markdown, { async: false }) as string;
  }, [markdown]);

  const handleCopyHtml = async () => {
    try {
      await navigator.clipboard.writeText(html);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="tool-view">
      <div className="panes">
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">Markdown</span>
          </div>
          <textarea
            className="code-textarea"
            value={markdown}
            aria-label="Markdown"
            onChange={(e) => setMarkdown(e.target.value)}
            placeholder="Write Markdown here..."
            spellCheck={false}
          />
        </section>
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">Preview</span>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleCopyHtml}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span>{copied ? 'Copied HTML' : 'Copy HTML'}</span>
            </button>
          </div>
          <div
            className="custom-scroll-pane markdown-preview"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </section>
      </div>
    </div>
  );
}
