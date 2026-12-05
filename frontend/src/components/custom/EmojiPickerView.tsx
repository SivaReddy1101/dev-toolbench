import { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import { writeAs } from '../../utils/unicode-notation';

interface EmojiItem {
  emoji: string;
  name: string;
  slug: string;
  skin_tone_support: boolean;
  emoji_version: string;
}
interface EmojiGroup {
  name: string;
  slug: string;
  emojis: EmojiItem[];
}

const TONES = [
  { mod: '', label: 'Default', swatch: '#ffc83d' },
  { mod: '\u{1F3FB}', label: 'Light', swatch: '#f7dece' },
  { mod: '\u{1F3FC}', label: 'Medium-light', swatch: '#f3d2a2' },
  { mod: '\u{1F3FD}', label: 'Medium', swatch: '#d5ab88' },
  { mod: '\u{1F3FE}', label: 'Medium-dark', swatch: '#af7e57' },
  { mod: '\u{1F3FF}', label: 'Dark', swatch: '#7c533e' },
];

/** Put the skin-tone modifier after the first code point (works for single-person emoji). */
function withTone(e: EmojiItem, mod: string): string {
  if (!mod || !e.skin_tone_support) return e.emoji;
  const [first, ...rest] = [...e.emoji];
  const tail = rest.join('').replace(/^️/, '');
  return first + mod + tail;
}

const codepoints = (s: string) => [...s].map((c) => `U+${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`).join(' ');

export default function EmojiPickerView() {
  const [groups, setGroups] = useState<EmojiGroup[]>([]);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('all');
  const [tone, setTone] = useState('');
  const [selected, setSelected] = useState<{ ch: string; name: string } | null>(null);
  const [collected, setCollected] = useState('');
  const [flash, setFlash] = useState('');

  useEffect(() => {
    void import('unicode-emoji-json/data-by-group.json').then((m) => setGroups((m as { default: EmojiGroup[] }).default));
  }, []);

  const q = query.trim().toLowerCase();
  const visible = useMemo(
    () =>
      groups
        .filter((g) => group === 'all' || g.slug === group)
        .map((g) => ({ ...g, emojis: g.emojis.filter((e) => !q || e.name.includes(q) || e.slug.includes(q.replace(/\s+/g, '_')) || e.emoji === query.trim()) }))
        .filter((g) => g.emojis.length),
    [groups, group, q, query],
  );

  const pick = (e: EmojiItem) => {
    const ch = withTone(e, tone);
    setSelected({ ch, name: e.name });
    setCollected((c) => c + ch);
    void navigator.clipboard?.writeText(ch).catch(() => undefined);
    setFlash(`Copied ${ch}`);
    window.setTimeout(() => setFlash(''), 1200);
  };

  const total = groups.reduce((n, g) => n + g.emojis.length, 0);

  return (
    <div className="tool-view">
      <section className="options-panel cmd-toolbar">
        <div className="cmd-toolbar-row">
          <label className="cmd-search">
            <Search size={15} aria-hidden="true" />
            <input type="text" value={query} placeholder={`Search ${total.toLocaleString()} emoji: heart, thumbs, rocket, flag india…`} onChange={(e) => setQuery(e.target.value)} aria-label="Search emoji" />
            {query && (
              <button type="button" className="btn-icon" aria-label="Clear search" onClick={() => setQuery('')}>
                <X size={14} />
              </button>
            )}
          </label>
          <div className="emoji-tones" role="radiogroup" aria-label="Skin tone">
            {TONES.map((t) => (
              <button key={t.label} type="button" role="radio" aria-checked={tone === t.mod} title={t.label} aria-label={t.label} className={`emoji-tone ${tone === t.mod ? 'emoji-tone-active' : ''}`} style={{ background: t.swatch }} onClick={() => setTone(t.mod)} />
            ))}
          </div>
          {flash && <span className="badge">{flash}</span>}
        </div>
        <div className="chip-row">
          <button type="button" className={`chip ${group === 'all' ? 'chip-active' : ''}`} onClick={() => setGroup('all')}>
            All
          </button>
          {groups.map((g) => (
            <button key={g.slug} type="button" className={`chip ${group === g.slug ? 'chip-active' : ''}`} onClick={() => setGroup(g.slug)}>
              {g.emojis[0]?.emoji} {g.name} <span className="chip-count">{g.emojis.length}</span>
            </button>
          ))}
        </div>
        <div className="sym-collect">
          <span className="option-label">Collection</span>
          <input className="option-input" value={collected} onChange={(e) => setCollected(e.target.value)} placeholder="Emoji you click are added here" aria-label="Collected emoji" />
          <CopyButton text={collected} label="Copy" />
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCollected('')} disabled={!collected}>
            Clear
          </button>
        </div>
      </section>

      <div className="sym-layout">
        <div className="sym-groups">
          {!groups.length && <div className="loading-state">Loading emoji…</div>}
          {groups.length > 0 && !visible.length && <div className="search-empty">No emoji matches “{query}”.</div>}
          {visible.map((g) => (
            <section key={g.slug} className="sym-group">
              <h3 className="size-heading">{g.name}</h3>
              <div className="emoji-grid">
                {g.emojis.map((e) => (
                  <button key={e.slug} type="button" className="emoji-cell" title={e.name} aria-label={e.name} onClick={() => pick(e)}>
                    {withTone(e, tone)}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
        <aside className="size-table-card sym-detail" aria-label="Selected emoji">
          {selected ? (
            <>
              <header>
                <div className="sym-big">{selected.ch}</div>
                <div className="size-heading">{selected.name}</div>
              </header>
              <table className="data-table size-table">
                <tbody>
                  {(
                    [
                      ['Code points', codepoints(selected.ch)],
                      ['HTML', [...selected.ch].map((c) => writeAs(c, 'html-hex')).join('')],
                      ['JavaScript / JSON', [...selected.ch].map((c) => writeAs(c, 'js')).join('')],
                      ['JS ES6 / Rust', [...selected.ch].map((c) => writeAs(c, 'js-es6')).join('')],
                      ['Python', [...selected.ch].map((c) => writeAs(c, 'python')).join('')],
                      ['CSS', [...selected.ch].map((c) => writeAs(c, 'css') + ' ').join('').trim()],
                      ['URL', encodeURIComponent(selected.ch)],
                      ['Markdown shortcode', `:${selected.name.replace(/\s+/g, '_')}:`],
                    ] as [string, string][]
                  ).map(([label, value]) => (
                    <tr key={label}>
                      <td className="muted">{label}</td>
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
            </>
          ) : (
            <p className="muted" style={{ padding: 12 }}>Click an emoji to copy it and see its codes.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
