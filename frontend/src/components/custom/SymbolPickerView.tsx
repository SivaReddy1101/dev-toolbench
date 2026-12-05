import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import { SYMBOL_GROUPS } from '../../data/symbols';
import { allNotations, charCategory } from '../../utils/unicode-notation';

const isInvisible = (ch: string) => /\p{Z}|\p{C}/u.test(ch);

export default function SymbolPickerView() {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('all');
  const [selected, setSelected] = useState(SYMBOL_GROUPS[0].symbols[0]);
  const [collected, setCollected] = useState('');
  const [flash, setFlash] = useState('');

  const q = query.trim().toLowerCase();
  const groups = useMemo(
    () =>
      SYMBOL_GROUPS.filter((g) => group === 'all' || g.id === group)
        .map((g) => ({
          ...g,
          symbols: g.symbols.filter((s) => !q || s.name.toLowerCase().includes(q) || s.ch === query.trim() || g.title.toLowerCase().includes(q)),
        }))
        .filter((g) => g.symbols.length),
    [q, query, group],
  );

  const pick = (s: { ch: string; name: string }) => {
    setSelected(s);
    setCollected((c) => c + s.ch);
    void navigator.clipboard?.writeText(s.ch).catch(() => undefined);
    setFlash(`Copied ${isInvisible(s.ch) ? s.name : s.ch}`);
    window.setTimeout(() => setFlash(''), 1200);
  };

  return (
    <div className="tool-view">
      <section className="options-panel cmd-toolbar">
        <div className="cmd-toolbar-row">
          <label className="cmd-search">
            <Search size={15} aria-hidden="true" />
            <input type="text" value={query} placeholder="Search: bullet, tick, arrow, dash, rupee, space…" onChange={(e) => setQuery(e.target.value)} aria-label="Search symbols" />
            {query && (
              <button type="button" className="btn-icon" aria-label="Clear search" onClick={() => setQuery('')}>
                <X size={14} />
              </button>
            )}
          </label>
          <span className="muted" style={{ fontSize: 12 }}>Click a symbol to copy it. It is also added to the collection below.</span>
          {flash && <span className="badge">{flash}</span>}
        </div>
        <div className="chip-row">
          <button type="button" className={`chip ${group === 'all' ? 'chip-active' : ''}`} onClick={() => setGroup('all')}>
            All
          </button>
          {SYMBOL_GROUPS.map((g) => (
            <button key={g.id} type="button" className={`chip ${group === g.id ? 'chip-active' : ''}`} onClick={() => setGroup(g.id)}>
              {g.title} <span className="chip-count">{g.symbols.length}</span>
            </button>
          ))}
        </div>
        <div className="sym-collect">
          <span className="option-label">Collection</span>
          <input className="option-input" value={collected} onChange={(e) => setCollected(e.target.value)} placeholder="Symbols you click are added here" aria-label="Collected symbols" />
          <CopyButton text={collected} label="Copy" />
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCollected('')} disabled={!collected}>
            Clear
          </button>
        </div>
      </section>

      <div className="sym-layout">
        <div className="sym-groups">
          {groups.length === 0 && <div className="search-empty">No symbol matches “{query}”.</div>}
          {groups.map((g) => (
            <section key={g.id} className="sym-group">
              <h3 className="size-heading">{g.title}</h3>
              <div className="sym-grid">
                {g.symbols.map((s) => (
                  <button
                    key={s.ch + s.name}
                    type="button"
                    className={`sym-cell ${selected.ch === s.ch ? 'sym-active' : ''}`}
                    title={s.name}
                    aria-label={s.name}
                    onClick={() => pick(s)}
                  >
                    <span className={`sym-char ${isInvisible(s.ch) ? 'sym-invisible' : ''}`}>{isInvisible(s.ch) ? '␣' : s.ch}</span>
                    <span className="sym-name">{s.name}</span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>

        <aside className="size-table-card sym-detail" aria-label="Selected symbol">
          <header>
            <div className="sym-big">{isInvisible(selected.ch) ? '␣' : selected.ch}</div>
            <div>
              <div className="size-heading">{selected.name}</div>
              <div className="muted" style={{ fontSize: 12 }}>{charCategory(selected.ch)}</div>
            </div>
          </header>
          <table className="data-table size-table">
            <tbody>
              {allNotations(selected.ch).map(({ notation, value }) => (
                <tr key={notation.id}>
                  <td className="muted">{notation.label}</td>
                  <td>
                    <code>{value}</code>
                  </td>
                  <td>
                    <CopyButton text={value} label="" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted" style={{ fontSize: 12, margin: '8px 12px' }}>
            Windows: type the decimal code with Alt held on the number pad only for codes up to 255; for others use Win + . (emoji &amp; symbols panel).
          </p>
        </aside>
      </div>
    </div>
  );
}
