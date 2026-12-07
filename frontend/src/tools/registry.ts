import type { ToolDefinition, ToolSummary } from './types';
import { CATALOGUE } from './catalogue.generated';
import { CATEGORY_SECTIONS, categoryOrder } from './categories';

interface ToolModule {
  default?: ToolDefinition;
  tool?: ToolDefinition;
}

/** Each tool's code, loaded only when the tool is opened (so the first download stays small). */
const loaders = import.meta.glob<ToolModule>(['./*/*.ts', '!./*/*.test.ts']);

/** Every tool's name, category, keywords and description: enough for lists and search. */
export const ALL_TOOLS: ToolSummary[] = CATALOGUE;

const byId = new Map(ALL_TOOLS.map((t) => [t.id, t]));

export function getToolById(id: string): ToolSummary | undefined {
  return byId.get(id);
}

const loaded = new Map<string, Promise<ToolDefinition>>();

/** The full tool (options, run function or component). Cached, so opening a tool again is instant. */
export function loadTool(id: string): Promise<ToolDefinition> {
  const summary = byId.get(id);
  if (!summary) return Promise.reject(new Error(`Unknown tool "${id}"`));
  let p = loaded.get(id);
  if (!p) {
    const load = loaders[summary.path];
    if (!load) return Promise.reject(new Error(`Tool "${id}" has no module at ${summary.path}; run npm run catalogue.`));
    p = load().then((mod) => {
      const def = mod.default ?? mod.tool;
      if (!def || def.id !== id) throw new Error(`${summary.path} does not define tool "${id}"; run npm run catalogue.`);
      return def;
    });
    p.catch(() => loaded.delete(id));
    loaded.set(id, p);
  }
  return p;
}

export interface CategoryGroup {
  category: string;
  tools: ToolSummary[];
}

export function getToolsByCategory(): CategoryGroup[] {
  const map = new Map<string, ToolSummary[]>();
  for (const tool of ALL_TOOLS) {
    const existing = map.get(tool.category);
    if (existing) {
      existing.push(tool);
    } else {
      map.set(tool.category, [tool]);
    }
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => categoryOrder(a) - categoryOrder(b) || a.localeCompare(b))
    .map(([category, tools]) => ({ category, tools }));
}

export interface SectionGroup {
  id: string;
  title: string;
  groups: CategoryGroup[];
}

/** Categories bundled into the high-level sections used by the sidebar and home page. */
export function getToolSections(): SectionGroup[] {
  const groups = getToolsByCategory();
  const used = new Set<string>();
  const sections: SectionGroup[] = CATEGORY_SECTIONS.map((section) => {
    const names = new Set(section.categories.map((c) => c.name));
    const inSection = groups.filter((g) => names.has(g.category));
    inSection.forEach((g) => used.add(g.category));
    return { id: section.id, title: section.title, groups: inSection };
  }).filter((s) => s.groups.length > 0);

  const leftovers = groups.filter((g) => !used.has(g.category));
  if (leftovers.length > 0) {
    sections.push({ id: 'other', title: 'Other', groups: leftovers });
  }
  return sections;
}

export function searchTools(query: string): ToolSummary[] {
  const q = query.trim().toLowerCase();
  if (!q) return ALL_TOOLS;

  const terms = q.split(/\s+/);
  const scored: { tool: ToolSummary; score: number }[] = [];
  for (const tool of ALL_TOOLS) {
    const name = tool.name.toLowerCase();
    const keywords = tool.keywords.join(' ').toLowerCase();
    const haystack = [name, tool.category.toLowerCase(), tool.description.toLowerCase(), tool.id, keywords].join(' ');
    if (!terms.every((term) => haystack.includes(term))) continue;
    let score = 0;
    if (name === q) score += 100;
    if (name.startsWith(q)) score += 50;
    for (const term of terms) {
      if (name.includes(term)) score += 10;
      if (keywords.includes(term)) score += 4;
      if (tool.category.toLowerCase().includes(term)) score += 2;
    }
    scored.push({ tool, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || a.tool.name.localeCompare(b.tool.name))
    .map((s) => s.tool);
}
