import { useMemo, useState, type ReactNode } from 'react';
import { Check, Copy, Search, X } from 'lucide-react';
import {
  parseCards,
  parseCommands,
  parseFields,
  parseList,
  parseTable,
  rowMatches,
  type Field,
  type FieldSection,
  type ResultViewConfig,
  type Tone,
} from '../utils/result-view';

function CopyIcon({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={`rv-copy ${done ? 'rv-copied' : ''}`}
      title={`${label}: ${text.length > 60 ? text.slice(0, 60) + '…' : text}`}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        void navigator.clipboard?.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1100);
      }}
    >
      {done ? <Check size={13} /> : <Copy size={13} />}
    </button>
  );
}

/** Pass/fail style answers get a colour so the verdict reads at a glance. */
function valueTone(v: string): string {
  if (/^(PASS|YES|VALID|OK|TRUE)\b/i.test(v)) return 'rv-good';
  if (/^(FAIL|NO|INVALID|FALSE)\b/i.test(v)) return 'rv-bad';
  return '';
}

function FieldRows({ fields }: { fields: Field[] }) {
  return (
    <div className="rv-fields">
      {fields.map((f, i) => (
        <div key={i} className="rv-field">
          <div className="rv-label">{f.label}</div>
          <div className={`rv-value ${valueTone(f.value)}`}>{f.value}</div>
          <CopyIcon text={f.value} label={`Copy ${f.label}`} />
        </div>
      ))}
    </div>
  );
}

function Sections({ sections }: { sections: FieldSection[] }) {
  return (
    <div className="rv-sections">
      {sections.map((s, i) => (
        <div key={i} className="rv-section">
          {s.title && <div className="rv-section-title">{s.title}</div>}
          {s.fields.length > 0 && <FieldRows fields={s.fields} />}
          {s.notes.length > 0 && (
            <ul className="rv-notes">
              {s.notes.map((n, j) => (
                <li key={j}>{n.replace(/^[-•*]\s*/, '')}</li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

function Filter({ value, onChange, count, total, hint }: { value: string; onChange: (v: string) => void; count: number; total: number; hint?: string }) {
  return (
    <div className="rv-filter">
      <Search size={14} />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={hint ? `Filter — ${hint}` : 'Filter…'} aria-label="Filter results" />
      {value && (
        <button type="button" className="rv-copy" onClick={() => onChange('')} aria-label="Clear filter">
          <X size={13} />
        </button>
      )}
      <span className="rv-count">{value ? `${count} of ${total}` : `${total}`}</span>
    </div>
  );
}

const toneClass = (t: Tone) => (t ? `rv-tone-${t}` : '');

/** Swatch when a cell is a hex colour, so colour tables can be judged by eye. */
function Cell({ v }: { v: string }) {
  if (/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(v.trim())) {
    return (
      <span className="rv-colour">
        <i style={{ background: v.trim() }} /> {v}
      </span>
    );
  }
  return <>{v}</>;
}

/** The rich view of a text tool's output; shows `fallback` (the plain text box) when the output does not fit the view. */
export function ResultView(props: { text: string; config: ResultViewConfig; fallback: ReactNode }) {
  return <ResultViewInner {...props} />;
}

function ResultViewInner({ text, config, fallback }: { text: string; config: ResultViewConfig; fallback: ReactNode }) {
  const [q, setQ] = useState('');
  const searchFrom = config.searchFrom ?? 10;

  const parsed = useMemo(() => {
    switch (config.kind) {
      case 'fields':
        return { kind: 'fields' as const, sections: parseFields(text) };
      case 'cards':
        return { kind: 'cards' as const, cards: parseCards(text) };
      case 'table':
        return { kind: 'table' as const, table: parseTable(text, config.columns) };
      case 'list':
        return { kind: 'list' as const, items: parseList(text) };
      case 'commands':
        return { kind: 'commands' as const, sections: parseCommands(text) };
    }
  }, [text, config.kind, config.columns]);

  if (parsed.kind === 'fields') {
    if (!parsed.sections.some((s) => s.fields.length)) return <>{fallback}</>;
    return (
      <div className="rv rv-scroll">
        <Sections sections={parsed.sections} />
      </div>
    );
  }

  if (parsed.kind === 'list') {
    if (!parsed.items.length) return <>{fallback}</>;
    return (
      <div className="rv rv-scroll">
        <ol className="rv-list">
          {parsed.items.map((it, i) => (
            <li key={i}>
              <span className="rv-list-n">{i + 1}</span>
              <span className="rv-value">
                <Cell v={it} />
              </span>
              <CopyIcon text={it} />
            </li>
          ))}
        </ol>
      </div>
    );
  }

  if (parsed.kind === 'cards') {
    const cards = parsed.cards;
    if (!cards.length) return <>{fallback}</>;
    const shown = cards.filter((c) => rowMatches([c.title, ...c.fields.flatMap((f) => [f.label, f.value]), ...c.notes], q));
    return (
      <div className="rv rv-scroll">
        {cards.length >= searchFrom && <Filter value={q} onChange={setQ} hint={config.searchHint} count={shown.length} total={cards.length} />}
        <div className="rv-cards">
          {shown.map((c, i) => {
            const verdict = c.fields.find((f) => /^(valid|status|result)$/i.test(f.label));
            const vt = verdict ? valueTone(verdict.value) : '';
            const tone: Tone = c.tone ?? (vt === 'rv-good' ? 'success' : vt === 'rv-bad' ? 'danger' : undefined);
            return (
            <div key={i} className={`rv-card ${toneClass(tone)}`}>
              <div className="rv-card-title">
                {tone === 'success' && <Check size={14} />}
                {tone === 'danger' && <X size={14} />}
                <span>{c.title}</span>
                <CopyIcon text={c.title} />
              </div>
              {c.fields.length > 0 && <FieldRows fields={c.fields} />}
              {c.notes.length > 0 && (
                <ul className="rv-notes">
                  {c.notes.map((n, j) => (
                    <li key={j}>{n}</li>
                  ))}
                </ul>
              )}
            </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (parsed.kind === 'commands') {
    const all = parsed.sections.reduce((n, s) => n + s.commands.length, 0);
    if (!all) return <>{fallback}</>;
    let count = 0;
    return (
      <div className="rv rv-scroll">
        {all >= searchFrom && <Filter value={q} onChange={setQ} hint={config.searchHint} count={parsed.sections.reduce((n, s) => n + s.commands.filter((c) => rowMatches([c.command, c.description, s.title ?? ''], q)).length, 0)} total={all} />}
        {parsed.sections.map((s, i) => {
          const rows = s.commands.filter((c) => rowMatches([c.command, c.description, s.title ?? ''], q));
          count += rows.length;
          if (!rows.length) return null;
          return (
            <div key={i} className="rv-section">
              {s.title && <div className="rv-section-title">{s.title}</div>}
              <div className="rv-commands">
                {rows.map((c, j) => (
                  <div key={j} className="rv-command">
                    <code>{c.command}</code>
                    <span className="rv-command-desc">{c.description}</span>
                    <CopyIcon text={c.command} label="Copy command" />
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        {count === 0 && <div className="rv-empty">Nothing matches “{q}”.</div>}
      </div>
    );
  }

  const t = parsed.table;
  if (!t || !t.rows.length) return <>{fallback}</>;
  const rows = t.rows.filter((r) => rowMatches(r, q));
  return (
    <div className="rv rv-scroll">
      {t.intro.length > 0 && <Sections sections={t.intro} />}
      {t.rows.length >= searchFrom && <Filter value={q} onChange={setQ} hint={config.searchHint} count={rows.length} total={t.rows.length} />}
      <div className="rv-table-wrap">
        <table className="rv-table">
          <thead>
            <tr>
              {t.columns.map((c, i) => (
                <th key={i}>{c}</th>
              ))}
              <th aria-label="Copy" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className={toneClass(config.tone?.(r))}>
                {r.map((c, j) => (
                  <td key={j} className={j === 0 ? 'rv-first' : /^[-+]?[$€£₹]?[\d.,]+%?$|^~?\d/.test(c) ? 'rv-num' : ''}>
                    <Cell v={c} />
                  </td>
                ))}
                <td className="rv-row-copy">
                  <CopyIcon text={r.filter(Boolean).join('\t')} label="Copy row" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <div className="rv-empty">Nothing matches “{q}”.</div>}
      </div>
      {t.notes.length > 0 && (
        <ul className="rv-notes">
          {t.notes.map((n, j) => (
            <li key={j}>{n}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
