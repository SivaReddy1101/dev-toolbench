import { useMemo, useState } from 'react';
import { ArrowRight, Clock, LayoutGrid, MonitorSmartphone, Search, ShieldCheck, Sparkles, Star, X } from 'lucide-react';
import { ToolCard, toolMatches } from './ToolCard';
import type { SectionGroup } from '../tools/registry';
import { getToolById } from '../tools/registry';
import { categoryStyle, getCategoryMeta } from '../tools/categories';
import type { ToolSummary } from '../tools/types';
import { BRAND } from '../brand';
import { isModifiedClick, toolPath } from '../utils/route';

interface HomeViewProps {
  sections: SectionGroup[];
  favourites: ToolSummary[];
  recent: ToolSummary[];
  onSelectTool: (id: string) => void;
  /** Opens the All tools page, optionally on one category. */
  onOpenAll: (category?: string) => void;
}

/** "I want to…" shortcuts: the jobs people open a toolbox for most often. */
const QUICK_TASKS: { label: string; id: string }[] = [
  { label: 'Format or validate JSON', id: 'json-formatter' },
  { label: 'See JSON as a table', id: 'json-table-viewer' },
  { label: 'Format SQL', id: 'sql-formatter' },
  { label: 'Build a SQL IN list', id: 'sql-in-clause' },
  { label: 'Compare two texts', id: 'text-diff' },
  { label: 'Encode / decode Base64', id: 'base64' },
  { label: 'Decode a JWT', id: 'jwt-toolkit' },
  { label: 'Convert a Unix timestamp', id: 'unix-timestamp' },
  { label: 'Build or explain a cron schedule', id: 'cron-tool' },
  { label: 'Test a regex', id: 'regex-tester' },
  { label: 'Generate UUIDs', id: 'uuid-generator' },
  { label: 'Find a Windows or Linux command', id: 'troubleshooting-commands' },
];

export function HomeView({ sections, favourites, recent, onSelectTool, onOpenAll }: HomeViewProps) {
  const [filter, setFilter] = useState('');
  const q = filter.trim().toLowerCase();

  const allGroups = useMemo(() => sections.flatMap((s) => s.groups), [sections]);
  const total = allGroups.reduce((n, g) => n + g.tools.length, 0);
  const quick = QUICK_TASKS.map((t) => ({ ...t, tool: getToolById(t.id) })).filter((t) => t.tool);

  const results = useMemo(() => {
    if (!q) return [];
    return allGroups.flatMap((g) => g.tools).filter((t) => toolMatches(t, q));
  }, [allGroups, q]);

  // ── Search results ──
  if (q) {
    return (
      <div className="home-view">
        <HomeSearch filter={filter} setFilter={setFilter} total={total} compact />
        <p className="muted-hint">
          {results.length} of {total} tools match “{filter}”.
        </p>
        <div className="tool-cards">
          {results.map((tool) => (
            <ToolCard key={tool.id} tool={tool} onSelect={onSelectTool} showCategory />
          ))}
        </div>
        {results.length === 0 && <div className="search-empty">No tools match “{filter}”. Try a shorter word, like “json” or “date”.</div>}
      </div>
    );
  }

  // ── Dashboard ──
  return (
    <div className="home-view">
      <div className="home-hero home-hero-brand">
        <div className="home-presents">{BRAND.studio} presents</div>
        <h1>{BRAND.product}</h1>
        <p>{BRAND.tagline}</p>
        <HomeSearch filter={filter} setFilter={setFilter} total={total} />
        <div className="home-stats">
          <span><Sparkles size={14} /> {total} tools</span>
          <span><Search size={14} /> {allGroups.length} categories</span>
          <span><MonitorSmartphone size={14} /> Runs in your browser</span>
          <span><ShieldCheck size={14} /> Nothing uploaded</span>
        </div>
        <button type="button" className="btn btn-sm home-browse" onClick={() => onOpenAll()}>
          <LayoutGrid size={14} /> Browse all {total} tools
        </button>
      </div>

      <section className="home-section">
        <h2 className="home-section-title">I want to…</h2>
        <div className="quick-tasks">
          {quick.map((t) => (
            <a
              key={t.id}
              href={toolPath(t.id)}
              className="quick-task"
              style={categoryStyle(t.tool!.category)}
              onClick={(e) => {
                if (isModifiedClick(e)) return;
                e.preventDefault();
                onSelectTool(t.id);
              }}
            >
              {(() => {
                const Icon = getCategoryMeta(t.tool!.category).icon;
                return <Icon size={15} />;
              })()}
              <span>{t.label}</span>
              <ArrowRight size={14} className="quick-arrow" />
            </a>
          ))}
        </div>
      </section>

      {(favourites.length > 0 || recent.length > 0) && (
        <div className="home-two-col">
          {favourites.length > 0 && (
            <section className="home-section">
              <h2 className="home-section-title">
                <Star size={15} /> Favourites
              </h2>
              <div className="home-mini-list">
                {favourites.slice(0, 8).map((tool) => (
                  <MiniTool key={tool.id} tool={tool} onSelect={onSelectTool} />
                ))}
              </div>
            </section>
          )}
          {recent.length > 0 && (
            <section className="home-section">
              <h2 className="home-section-title">
                <Clock size={15} /> Recently used
              </h2>
              <div className="home-mini-list">
                {recent.slice(0, 8).map((tool) => (
                  <MiniTool key={tool.id} tool={tool} onSelect={onSelectTool} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {sections.map((section) => (
        <section key={section.id} className="home-super-section">
          <h2 className="home-super-title">{section.title}</h2>
          <div className="cat-cards">
            {section.groups.map((g) => {
              const meta = getCategoryMeta(g.category);
              const Icon = meta.icon;
              return (
                <button key={g.category} type="button" className="cat-card" style={categoryStyle(g.category)} onClick={() => onOpenAll(g.category)}>
                  <div className="cat-card-top">
                    <span className="home-category-icon">
                      <Icon size={18} />
                    </span>
                    <span className="chip-count">{g.tools.length}</span>
                  </div>
                  <div className="cat-card-name">{g.category}</div>
                  <div className="cat-card-blurb">{meta.blurb}</div>
                </button>
              );
            })}
          </div>
        </section>
      ))}
      <p className="muted home-foot">
        {BRAND.product} by {BRAND.developer} · {BRAND.studio}
      </p>
    </div>
  );
}

function MiniTool({ tool, onSelect }: { tool: ToolSummary; onSelect: (id: string) => void }) {
  const Icon = getCategoryMeta(tool.category).icon;
  return (
    <a
      href={toolPath(tool.id)}
      className="mini-tool"
      style={categoryStyle(tool.category)}
      onClick={(e) => {
        if (isModifiedClick(e)) return;
        e.preventDefault();
        onSelect(tool.id);
      }}
    >
      <Icon size={14} />
      <span>{tool.name}</span>
    </a>
  );
}

function HomeSearch({ filter, setFilter, total, compact = false }: { filter: string; setFilter: (v: string) => void; total: number; compact?: boolean }) {
  return (
    <div className={`home-filter ${compact ? '' : 'home-filter-big'}`}>
      <Search size={18} />
      <input
        type="search"
        value={filter}
        autoFocus={compact}
        onChange={(e) => setFilter(e.target.value)}
        placeholder={`What do you need to do? Search ${total} tools…`}
        aria-label="Search tools"
      />
      {filter && (
        <button type="button" className="btn btn-ghost btn-icon" onClick={() => setFilter('')} aria-label="Clear search">
          <X size={15} />
        </button>
      )}
    </div>
  );
}
