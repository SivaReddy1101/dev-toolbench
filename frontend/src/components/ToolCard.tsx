import { categoryStyle, getCategoryMeta } from '../tools/categories';
import type { ToolDefinition } from '../tools/types';

/** Every search term must appear in the tool's name, description, category or keywords. */
export function toolMatches(t: ToolDefinition, q: string): boolean {
  if (!q) return true;
  const hay = `${t.name} ${t.description} ${t.category} ${t.keywords.join(' ')} ${t.id}`.toLowerCase();
  return q.split(/\s+/).every((term) => hay.includes(term));
}

export function ToolCard({ tool, onSelect, showCategory = false }: { tool: ToolDefinition; onSelect: (id: string) => void; showCategory?: boolean }) {
  const Icon = getCategoryMeta(tool.category).icon;
  return (
    <button type="button" className="tool-card" onClick={() => onSelect(tool.id)} style={categoryStyle(tool.category)}>
      {showCategory && (
        <div className="tool-card-cat">
          <Icon size={12} /> {tool.category}
        </div>
      )}
      <div className="tool-card-name">{tool.name}</div>
      <div className="tool-card-desc">{tool.description}</div>
    </button>
  );
}
