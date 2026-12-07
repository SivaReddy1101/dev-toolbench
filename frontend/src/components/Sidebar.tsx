import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Clock, Home, LayoutGrid, Star, X } from 'lucide-react';
import type { SectionGroup } from '../tools/registry';
import { categoryStyle, getCategoryMeta } from '../tools/categories';
import type { ToolSummary } from '../tools/types';
import { loadExpandedCategories, saveExpandedCategories } from '../utils/storage';
import { isModifiedClick, toolPath } from '../utils/route';

interface SidebarProps {
  sections: SectionGroup[];
  toolCount: number;
  favourites: ToolSummary[];
  recent: ToolSummary[];
  activeToolId: string | null;
  activeCategory: string | null;
  onSelectTool: (id: string) => void;
  onGoHome: () => void;
  onOpenAll: () => void;
  isHome: boolean;
  isAll: boolean;
  /** Phones: the sidebar is a drawer opened from the header menu button. */
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function matches(tool: ToolSummary, q: string): boolean {
  if (!q) return true;
  const hay = `${tool.name} ${tool.keywords.join(' ')} ${tool.id}`.toLowerCase();
  return q.split(/\s+/).every((t) => hay.includes(t));
}

export function Sidebar({
  sections,
  toolCount,
  favourites,
  recent,
  activeToolId,
  activeCategory,
  onSelectTool,
  onGoHome,
  onOpenAll,
  isHome,
  isAll,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(loadExpandedCategories()));
  const [filter, setFilter] = useState('');
  const q = filter.trim().toLowerCase();

  // The open tool's category is shown open while you are on it, without being remembered;
  // only categories you open yourself stay open. activeClosed: you collapsed the active one.
  const [activeClosed, setActiveClosed] = useState(false);
  useEffect(() => setActiveClosed(false), [activeCategory]);

  const isCategoryOpen = (cat: string) => expanded.has(cat) || (cat === activeCategory && !activeClosed);

  const toggleCategory = (cat: string) => {
    const open = isCategoryOpen(cat);
    if (cat === activeCategory) setActiveClosed(open);
    setExpanded((prev) => {
      const next = new Set(prev);
      if (open) next.delete(cat);
      else next.add(cat);
      saveExpandedCategories([...next]);
      return next;
    });
  };

  const collapseAll = () => {
    setExpanded(new Set());
    saveExpandedCategories([]);
    setActiveClosed(true);
  };

  const filtered = useMemo(
    () =>
      sections
        .map((s) => ({
          ...s,
          groups: s.groups
            .map((g) => ({ ...g, tools: g.tools.filter((t) => matches(t, q)) }))
            .filter((g) => g.tools.length > 0),
        }))
        .filter((s) => s.groups.length > 0),
    [sections, q],
  );

  const renderTool = (tool: ToolSummary, keyPrefix = '') => (
    <a
      key={`${keyPrefix}${tool.id}`}
      href={toolPath(tool.id)}
      className={`nav-item ${activeToolId === tool.id ? 'active' : ''}`}
      aria-current={activeToolId === tool.id ? 'page' : undefined}
      onClick={(e) => {
        if (isModifiedClick(e)) return;
        e.preventDefault();
        onSelectTool(tool.id);
        onCloseMobile();
      }}
      title={tool.description}
    >
      <span className="nav-item-label">{tool.name}</span>
    </a>
  );

  return (
    <>
    {mobileOpen && <div className="sidebar-backdrop" onClick={onCloseMobile} aria-hidden="true" />}
    <nav id="tool-nav" className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`} aria-label="Tools">
      <div className="sidebar-brand">
        <button type="button" className={`nav-item nav-home ${isHome ? 'active' : ''}`} aria-current={isHome ? 'page' : undefined} onClick={onGoHome}>
          <Home size={16} />
          <span>Home</span>
        </button>
        <button type="button" className={`nav-item nav-home ${isAll ? 'active' : ''}`} aria-current={isAll ? 'page' : undefined} onClick={onOpenAll}>
          <LayoutGrid size={16} />
          <span>All tools</span>
          <span className="nav-category-count">{toolCount}</span>
        </button>
        <div className="sidebar-filter">
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter tools…"
            aria-label="Filter tools in the sidebar"
          />
          {filter && (
            <button type="button" className="sidebar-filter-clear" onClick={() => setFilter('')} aria-label="Clear filter">
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      <div className="sidebar-scroll">
        {!q && favourites.length > 0 && (
          <div className="nav-section">
            <div className="nav-section-header">
              <Star size={12} />
              <span>Favourites</span>
            </div>
            <div className="nav-list">{favourites.map((t) => renderTool(t, 'fav-'))}</div>
          </div>
        )}

        {!q && recent.length > 0 && (
          <div className="nav-section">
            <div className="nav-section-header">
              <Clock size={12} />
              <span>Recent</span>
            </div>
            <div className="nav-list">{recent.slice(0, 5).map((t) => renderTool(t, 'rec-'))}</div>
          </div>
        )}

        {!q && (
          <div className="sidebar-collapse-row">
            <button type="button" className="sidebar-collapse-all" onClick={collapseAll}>
              Collapse all
            </button>
          </div>
        )}
        {filtered.map((section) => (
          <div key={section.id} className="nav-section">
            <div className="nav-section-header">{section.title}</div>
            {section.groups.map(({ category, tools }) => {
              const meta = getCategoryMeta(category);
              const Icon = meta.icon;
              const isOpen = q.length > 0 || isCategoryOpen(category);
              return (
                <div key={category} className="nav-category">
                  <button
                    type="button"
                    className={`nav-category-toggle ${activeCategory === category ? 'has-active' : ''}`}
                    onClick={() => toggleCategory(category)}
                    aria-expanded={isOpen}
                    style={categoryStyle(category)}
                  >
                    <Icon size={15} className="nav-category-icon" />
                    <span className="nav-category-name">{category}</span>
                    <span className="nav-category-count">{tools.length}</span>
                    {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </button>
                  {isOpen && <div className="nav-list nav-list-nested">{tools.map((t) => renderTool(t))}</div>}
                </div>
              );
            })}
          </div>
        ))}

        {q && filtered.length === 0 && <div className="sidebar-empty">No tools match “{filter}”.</div>}
      </div>
    </nav>
    </>
  );
}
