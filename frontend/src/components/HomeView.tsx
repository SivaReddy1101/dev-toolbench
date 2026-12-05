import { useMemo, useState } from 'react';
import { Clock, Search, Star, X } from 'lucide-react';
import type { SectionGroup } from '../tools/registry';
import { categoryStyle, getCategoryMeta } from '../tools/categories';
import type { ToolDefinition } from '../tools/types';

interface HomeViewProps {
  sections: SectionGroup[];
  favourites: ToolDefinition[];
  recent: ToolDefinition[];
  onSelectTool: (id: string) => void;
}

function slug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

function ToolCard({ tool, onSelect, showCategory = false }: { tool: ToolDefinition; onSelect: (id: string) => void; showCategory?: boolean }) {
  return (
    <button type="button" className="tool-card" onClick={() => onSelect(tool.id)}>
      {showCategory && <div className="tool-card-cat">{tool.category}</div>}
      <div className="tool-card-name">{tool.name}</div>
      <div className="tool-card-desc">{tool.description}</div>
    </button>
  );
}

export function HomeView({ sections, favourites, recent, onSelectTool }: HomeViewProps) {
  const [filter, setFilter] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const q = filter.trim().toLowerCase();

  const total = sections.reduce((n, s) => n + s.groups.reduce((m, g) => m + g.tools.length, 0), 0);

  const visible = useMemo(
    () =>
      sections
        .map((s) => ({
          ...s,
          groups: s.groups
            .filter((g) => !category || g.category === category)
            .map((g) => ({
              ...g,
              tools: g.tools.filter((t) => {
                if (!q) return true;
                const hay = `${t.name} ${t.description} ${t.keywords.join(' ')}`.toLowerCase();
                return q.split(/\s+/).every((term) => hay.includes(term));
              }),
            }))
            .filter((g) => g.tools.length > 0),
        }))
        .filter((s) => s.groups.length > 0),
    [sections, q, category],
  );

  const shown = visible.reduce((n, s) => n + s.groups.reduce((m, g) => m + g.tools.length, 0), 0);
  const filtering = q.length > 0 || category !== null;

  return (
    <div className="home-view">
      <div className="home-hero">
        <h1>Dev Toolbench</h1>
        <p>
          {total} offline developer tools, grouped by what they work on. Press <kbd className="kbd">Ctrl+K</kbd> to
          jump to any tool.
        </p>
        <div className="home-filter">
          <Search size={16} />
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={`Filter ${total} tools by name or keyword…`}
            aria-label="Filter tools"
          />
          {filter && (
            <button type="button" className="btn btn-ghost btn-icon" onClick={() => setFilter('')} aria-label="Clear filter">
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      <nav className="category-chips" aria-label="Categories">
        <button type="button" className={`chip ${category === null ? 'chip-active' : ''}`} onClick={() => setCategory(null)}>
          All <span className="chip-count">{total}</span>
        </button>
        {sections.flatMap((s) =>
          s.groups.map((g) => {
            const Icon = getCategoryMeta(g.category).icon;
            return (
              <button
                key={g.category}
                type="button"
                className={`chip chip-cat ${category === g.category ? 'chip-active' : ''}`}
                style={categoryStyle(g.category)}
                onClick={() => setCategory(category === g.category ? null : g.category)}
              >
                <Icon size={13} />
                {g.category} <span className="chip-count">{g.tools.length}</span>
              </button>
            );
          }),
        )}
      </nav>

      {!filtering && favourites.length > 0 && (
        <section className="home-section">
          <h2 className="home-section-title">
            <Star size={15} /> Favourites
          </h2>
          <div className="tool-cards">
            {favourites.map((tool) => (
              <ToolCard key={tool.id} tool={tool} onSelect={onSelectTool} showCategory />
            ))}
          </div>
        </section>
      )}

      {!filtering && recent.length > 0 && (
        <section className="home-section">
          <h2 className="home-section-title">
            <Clock size={15} /> Recently used
          </h2>
          <div className="tool-cards">
            {recent.slice(0, 6).map((tool) => (
              <ToolCard key={tool.id} tool={tool} onSelect={onSelectTool} showCategory />
            ))}
          </div>
        </section>
      )}

      {filtering && <p className="muted-hint">Showing {shown} of {total} tools.</p>}

      {visible.map((section) => (
        <section key={section.id} className="home-super-section">
          <h2 className="home-super-title">{section.title}</h2>
          {section.groups.map((g) => {
            const meta = getCategoryMeta(g.category);
            const Icon = meta.icon;
            return (
              <div key={g.category} id={`cat-${slug(g.category)}`} className="home-category" style={categoryStyle(g.category)}>
                <div className="home-category-header">
                  <span className="home-category-icon">
                    <Icon size={18} />
                  </span>
                  <div>
                    <h3>
                      {g.category} <span className="chip-count">{g.tools.length}</span>
                    </h3>
                    <p>{meta.blurb}</p>
                  </div>
                </div>
                <div className="tool-cards">
                  {g.tools.map((tool) => (
                    <ToolCard key={tool.id} tool={tool} onSelect={onSelectTool} />
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      ))}

      {visible.length === 0 && <div className="search-empty">No tools match “{filter}”.</div>}
    </div>
  );
}
