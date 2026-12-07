import { categoryStyle, getCategoryMeta } from '../tools/categories';
import type { ToolSummary } from '../tools/types';
import { isModifiedClick, toolPath } from '../utils/route';

/** Every search term must appear in the tool's name, description, category or keywords. */
export function toolMatches(t: ToolSummary, q: string): boolean {
  if (!q) return true;
  const hay = `${t.name} ${t.description} ${t.category} ${t.keywords.join(' ')} ${t.id}`.toLowerCase();
  return q.split(/\s+/).every((term) => hay.includes(term));
}

export function ToolCard({ tool, onSelect, showCategory = false }: { tool: ToolSummary; onSelect: (id: string) => void; showCategory?: boolean }) {
  const Icon = getCategoryMeta(tool.category).icon;
  return (
    <a
      href={toolPath(tool.id)}
      className="tool-card"
      onClick={(e) => {
        if (isModifiedClick(e)) return;
        e.preventDefault();
        onSelect(tool.id);
      }}
      style={categoryStyle(tool.category)}
    >
      {showCategory && (
        <div className="tool-card-cat">
          <Icon size={12} /> {tool.category}
        </div>
      )}
      <div className="tool-card-name">{tool.name}</div>
      <div className="tool-card-desc">{tool.description}</div>
    </a>
  );
}
