import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import { asciiRows, type AsciiCharset, type AsciiRow } from '../../tools/datetime/ascii-table';

type Range = 'printable' | 'control' | 'extended' | 'all';

const RANGES: { id: Range; label: string }[] = [
  { id: 'printable', label: 'Printable 32–126' },
  { id: 'control', label: 'Control 0–31, 127' },
  { id: 'extended', label: 'Extended 128–255' },
  { id: 'all', label: 'All 0–255' },
];

function inRange(r: AsciiRow, range: Range) {
  if (range === 'all') return true;
  if (range === 'printable') return r.code >= 32 && r.code <= 126;
  if (range === 'control') return r.code < 32 || r.code === 127;
  return r.code >= 128;
}

export default function AsciiTableView() {
  const [range, setRange] = useState<Range>('printable');
  const [charset, setCharset] = useState<AsciiCharset>('cp1252');
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState<number | null>(null);

  const rows = useMemo(() => asciiRows(charset), [charset]);
  const q = query.trim().toLowerCase();
  const visible = rows.filter(
    (r) =>
      (q ? true : inRange(r, range)) &&
      (!q ||
        r.ch === query.trim() ||
        String(r.code) === q ||
        r.hex.toLowerCase() === q ||
        r.hex.toLowerCase() === `0x${q}` ||
        r.desc.toLowerCase().includes(q) ||
        r.html.toLowerCase().includes(q) ||
        r.keys.toLowerCase() === q),
  );

  const copy = (r: AsciiRow) => {
    if (!r.ch) return;
    void navigator.clipboard?.writeText(r.ch).catch(() => undefined);
    setCopied(r.code);
    window.setTimeout(() => setCopied(null), 1000);
  };

  return (
    <div className="tool-view">
      <section className="options-panel cmd-toolbar">
        <div className="cmd-toolbar-row">
          <div className="seg" role="radiogroup" aria-label="Range">
            {RANGES.map((r) => (
              <button key={r.id} type="button" role="radio" aria-checked={range === r.id} className={range === r.id ? 'seg-active' : ''} onClick={() => setRange(r.id)}>
                {r.label}
              </button>
            ))}
          </div>
          <div className="seg" role="radiogroup" aria-label="Extended character set">
            <button type="button" role="radio" aria-checked={charset === 'cp1252'} className={charset === 'cp1252' ? 'seg-active' : ''} onClick={() => setCharset('cp1252')} title="What Windows uses for 128–255 (€ at 128)">
              Windows-1252
            </button>
            <button type="button" role="radio" aria-checked={charset === 'latin1'} className={charset === 'latin1' ? 'seg-active' : ''} onClick={() => setCharset('latin1')} title="ISO-8859-1: 128–159 are control codes">
              Latin-1
            </button>
          </div>
          <label className="cmd-search">
            <Search size={15} aria-hidden="true" />
            <input type="text" value={query} placeholder="Search: 65, 0x41, A, tab, euro, &amp;…" onChange={(e) => setQuery(e.target.value)} aria-label="Search the table" />
            {query && (
              <button type="button" className="btn-icon" aria-label="Clear search" onClick={() => setQuery('')}>
                <X size={14} />
              </button>
            )}
          </label>
        </div>
        <p className="muted" style={{ margin: 0, fontSize: 12 }}>
          ASCII itself is 0–127. 128–255 depend on the character set: Windows uses Windows-1252; Latin-1 (ISO-8859-1) has control codes at 128–159.
          Click a row to copy the character.
        </p>
      </section>

      <div className="size-table-card ascii-wrap">
        <table className="data-table ascii-table">
          <thead>
            <tr>
              <th>Dec</th>
              <th>Hex</th>
              <th>Oct</th>
              <th>Binary</th>
              <th>Char</th>
              <th>HTML</th>
              <th>Escape</th>
              <th>Keys</th>
              <th>Description</th>
              <th aria-label="Copy" />
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.code} className={`ascii-row ascii-${r.group} ${copied === r.code ? 'ascii-copied' : ''}`} onClick={() => copy(r)} title={r.ch ? 'Click to copy the character' : undefined}>
                <td className="num">{r.code}</td>
                <td className="num">{r.hex}</td>
                <td className="num muted">{r.oct}</td>
                <td className="num muted">{r.bin}</td>
                <td className="ascii-char">{r.display}</td>
                <td>
                  <code>{r.html}</code>
                </td>
                <td>
                  <code>{r.escape}</code>
                </td>
                <td className="muted">{r.keys}</td>
                <td>{copied === r.code ? 'Copied!' : r.desc}</td>
                <td onClick={(e) => e.stopPropagation()}>{r.html && <CopyButton text={r.html} label="" />}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {visible.length === 0 && <div className="search-empty">Nothing matches “{query}”.</div>}
      </div>
    </div>
  );
}
