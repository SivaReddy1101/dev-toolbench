import { useEffect, useRef, useState } from 'react';
import { Bold, Code, Heading1, Heading2, Italic, Link, List, ListOrdered, Quote, Redo, RemoveFormatting, Strikethrough, Table, Underline, Undo } from 'lucide-react';
import { CopyButton } from '../CopyButton';

const START = `<h2>Release notes</h2><p>This week we shipped <strong>three</strong> improvements:</p><ul><li>Faster search</li><li>Dark mode fixes</li><li>New <a href="https://example.com">docs page</a></li></ul><p><em>Thanks for the feedback!</em></p>`;

/** Indent HTML one element per line for reading. */
function prettyHtml(html: string): string {
  const blocks = /^(p|div|h[1-6]|ul|ol|li|blockquote|pre|table|thead|tbody|tr|td|th|hr|br)$/i;
  let depth = 0;
  const out: string[] = [];
  const parts = html.replace(/>\s+</g, '><').split(/(<[^>]+>)/).filter(Boolean);
  let line = '';
  const flush = () => {
    if (line.trim()) out.push('  '.repeat(depth) + line.trim());
    line = '';
  };
  for (const p of parts) {
    const m = p.match(/^<(\/)?([a-z0-9]+)/i);
    if (m && blocks.test(m[2])) {
      if (m[1]) {
        flush();
        depth = Math.max(0, depth - 1);
        out.push('  '.repeat(depth) + p);
      } else {
        flush();
        if (/^<(br|hr)/i.test(p)) {
          out.push('  '.repeat(depth) + p);
          continue;
        }
        out.push('  '.repeat(depth) + p);
        depth++;
      }
    } else line += p;
  }
  flush();
  // keep short inline-only blocks on one line: <li>text</li>
  return out.join('\n').replace(/^( *)(<(li|p|h[1-6]|td|th)[^>]*>)\n +([^<\n][^\n]*|<(?!\/?(ul|ol|table|p|div)\b)[^\n]*)\n +(<\/\3>)/gm, '$1$2$4$6');
}

export default function WysiwygView() {
  const editorRef = useRef<HTMLDivElement>(null);
  const [html, setHtml] = useState(START);
  const [source, setSource] = useState(START);
  const [mode, setMode] = useState<'pretty' | 'compact'>('pretty');

  useEffect(() => {
    if (editorRef.current) editorRef.current.innerHTML = START;
  }, []);

  const sync = () => {
    const h = editorRef.current?.innerHTML ?? '';
    setHtml(h);
    setSource(h);
  };

  const cmd = (name: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(name, false, value);
    sync();
  };

  const loadSource = (value: string) => {
    setSource(value);
    if (editorRef.current) editorRef.current.innerHTML = value;
    setHtml(value);
  };

  const shown = mode === 'pretty' ? prettyHtml(html) : html;
  const tools: { icon: typeof Bold; label: string; run: () => void }[] = [
    { icon: Undo, label: 'Undo', run: () => cmd('undo') },
    { icon: Redo, label: 'Redo', run: () => cmd('redo') },
    { icon: Heading1, label: 'Heading 1', run: () => cmd('formatBlock', 'h1') },
    { icon: Heading2, label: 'Heading 2', run: () => cmd('formatBlock', 'h2') },
    { icon: Bold, label: 'Bold', run: () => cmd('bold') },
    { icon: Italic, label: 'Italic', run: () => cmd('italic') },
    { icon: Underline, label: 'Underline', run: () => cmd('underline') },
    { icon: Strikethrough, label: 'Strikethrough', run: () => cmd('strikeThrough') },
    { icon: List, label: 'Bulleted list', run: () => cmd('insertUnorderedList') },
    { icon: ListOrdered, label: 'Numbered list', run: () => cmd('insertOrderedList') },
    { icon: Quote, label: 'Quote', run: () => cmd('formatBlock', 'blockquote') },
    { icon: Code, label: 'Code block', run: () => cmd('formatBlock', 'pre') },
    {
      icon: Link,
      label: 'Link',
      run: () => {
        const url = window.prompt('Link address', 'https://');
        if (url) cmd('createLink', url);
      },
    },
    {
      icon: Table,
      label: 'Table',
      run: () => cmd('insertHTML', '<table><thead><tr><th>Header</th><th>Header</th></tr></thead><tbody><tr><td>Cell</td><td>Cell</td></tr></tbody></table><p></p>'),
    },
    { icon: RemoveFormatting, label: 'Clear formatting', run: () => cmd('removeFormat') },
  ];

  return (
    <div className="tool-view">
      <div className="panes">
        <section className="pane">
          <div className="wys-toolbar" role="toolbar" aria-label="Formatting">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => cmd('formatBlock', 'p')} title="Paragraph">
              ¶
            </button>
            {tools.map((t) => (
              <button key={t.label} type="button" className="btn btn-ghost btn-sm btn-icon" title={t.label} aria-label={t.label} onMouseDown={(e) => e.preventDefault()} onClick={t.run}>
                <t.icon size={15} />
              </button>
            ))}
          </div>
          <div ref={editorRef} className="wys-editor markdown-preview" contentEditable suppressContentEditableWarning onInput={sync} aria-label="Rich text editor" />
        </section>
        <section className="pane">
          <div className="pane-header">
            <div className="pane-title-group">
              <span className="pane-title">HTML</span>
              <span className="pane-info">{html.length.toLocaleString()} characters</span>
            </div>
            <div className="pane-actions">
              <div className="seg">
                <button type="button" className={mode === 'pretty' ? 'seg-active' : ''} onClick={() => setMode('pretty')}>
                  Indented
                </button>
                <button type="button" className={mode === 'compact' ? 'seg-active' : ''} onClick={() => setMode('compact')}>
                  One line
                </button>
              </div>
              <CopyButton text={shown} label="Copy" primary />
            </div>
          </div>
          <textarea
            className="code-textarea"
            value={source === html ? shown : source}
            onChange={(e) => loadSource(e.target.value)}
            spellCheck={false}
            aria-label="HTML source (edit to update the editor)"
          />
        </section>
      </div>
      <p className="muted" style={{ fontSize: 12, margin: 0 }}>Type on the left, or paste/edit HTML on the right to load it into the editor.</p>
    </div>
  );
}
