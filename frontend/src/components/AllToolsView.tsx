import { useEffect, useMemo, useRef } from 'react';
import { ArrowLeft, Home, Search, X } from 'lucide-react';
import type { SectionGroup } from '../tools/registry';
import { categoryStyle, getCategoryMeta } from '../tools/categories';
import { ToolCard, toolMatches } from './ToolCard';

interface AllToolsViewProps {
  sections: SectionGroup[];
  /** Category to show, or null for every category. */
  category: string | null;
  query: string;
  onQueryChange: (q: string) => void;
  onCategoryChange: (cat: string | null) => void;
  onSelectTool: (id: string) => void;
  onHome: () => void;
}

/** Every tool on one page: search box at the top, category chips, then the tools grouped by section and category. */
export function AllToolsView({ sections, category, query, onQueryChange, onCategoryChange, onSelectTool, onHome }: AllToolsViewProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const q = query.trim().toLowerCase();
  const total = sections.reduce((n, s) => n + s.groups.reduce((m, g) => m + g.tools.length, 0), 0);

  useEffect(() => {
    // Desktop: put the cursor in the search box. Phones: don't pop the keyboard over the list.
    if (window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus();
  }, [category]);

  const shown = useMemo(
    () =>
      sections
        .map((s) => ({
          ...s,
          groups: s.groups
            .filter((g) => !category || g.category === category)
            .map((g) => ({ ...g, tools: g.tools.filter((t) => toolMatches(t, q)) }))
            .filter((g) => g.tools.length > 0),
        }))
        .filter((s) => s.groups.length > 0),
    [sections, category, q],
  );
  const count = shown.reduce((n, s) => n + s.groups.reduce((m, g) => m + g.tools.length, 0), 0);
  const meta = category ? getCategoryMeta(category) : null;
  const CatIcon = meta?.icon;

  return (
    <div className="home-view all-tools">
      <div className="all-tools-head">
        <nav className="tool-nav all-tools-nav" aria-label="Back">
          <button type="button" className="btn btn-ghost btn-sm tool-back" onClick={() => (category ? onCategoryChange(null) : onHome())}>
            <ArrowLeft size={15} /> {category ? 'All tools' : 'Back to Home'}
          </button>
          {category && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onHome}>
              <Home size={14} /> Home
            </button>
          )}
        </nav>
        <h1>{category ?? 'All tools'}</h1>
        <p className="muted">{meta ? meta.blurb : `${total} tools in ${sections.reduce((n, s) => n + s.groups.length, 0)} categories. Type to narrow the list.`}</p>
      </div>

      <div className="home-filter home-filter-big all-tools-search">
        {CatIcon ? <CatIcon size={18} /> : <Search size={18} />}
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={category ? `Search in ${category}…` : `Search ${total} tools… e.g. “json”, “base64”, “timestamp”`}
          aria-label="Search tools"
        />
        {query && (
          <button type="button" className="btn btn-ghost btn-icon" onClick={() => onQueryChange('')} aria-label="Clear search">
            <X size={15} />
          </button>
        )}
      </div>

      <div className="all-tools-chips" role="group" aria-label="Category">
        <button type="button" className={`chip ${!category ? 'chip-active' : ''}`} onClick={() => onCategoryChange(null)}>
          All
        </button>
        {sections.flatMap((s) =>
          s.groups.map((g) => (
            <button
              key={g.category}
              type="button"
              className={`chip ${category === g.category ? 'chip-active' : ''}`}
              style={categoryStyle(g.category)}
              onClick={() => onCategoryChange(category === g.category ? null : g.category)}
            >
              {g.category}
            </button>
          )),
        )}
      </div>

      {q && <p className="muted-hint">{count} {count === 1 ? 'tool matches' : 'tools match'} “{query}”{category ? ` in ${category}` : ''}.</p>}

      {shown.map((section) => (
        <section key={section.id} className="home-super-section">
          {!category && <h2 className="home-super-title">{section.title}</h2>}
          {section.groups.map((g) => {
            const m = getCategoryMeta(g.category);
            const Icon = m.icon;
            return (
              <div key={g.category} className="all-tools-group">
                {!category && (
                  <button type="button" className="all-tools-cat" style={categoryStyle(g.category)} onClick={() => onCategoryChange(g.category)}>
                    <span className="home-category-icon"><Icon size={15} /></span>
                    <span>{g.category}</span>
                    <span className="chip-count">{g.tools.length}</span>
                  </button>
                )}
                <div className="tool-cards">
                  {g.tools.map((t) => (
                    <ToolCard key={t.id} tool={t} onSelect={onSelectTool} />
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      ))}

      {count === 0 && (
        <div className="search-empty">
          No tools match “{query}”{category ? ` in ${category}` : ''}.{' '}
          {category ? (
            <button type="button" className="fg-linkbtn" onClick={() => onCategoryChange(null)}>Search every category</button>
          ) : (
            'Try a shorter word, like “json” or “date”.'
          )}
        </div>
      )}
    </div>
  );
}
