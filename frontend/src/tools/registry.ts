import type { ToolDefinition } from './types';
import { CATEGORY_SECTIONS, categoryOrder } from './categories';

interface ToolModule {
  default?: ToolDefinition;
  tool?: ToolDefinition;
}

const modules = import.meta.glob<ToolModule>(
  ['./*/*.ts', '!./*/*.test.ts'],
  { eager: true },
);

function collectTools(): ToolDefinition[] {
  const list: ToolDefinition[] = [];
  const seenIds = new Set<string>();

  for (const [path, mod] of Object.entries(modules)) {
    const def = mod.default ?? mod.tool;
    if (!def) continue;
    if (seenIds.has(def.id)) {
      throw new Error(`Duplicate tool id "${def.id}" found at ${path}`);
    }
    seenIds.add(def.id);
    list.push(def);
  }

  return list.sort((a, b) => a.name.localeCompare(b.name));
}

export const ALL_TOOLS: ToolDefinition[] = collectTools();

export function getToolById(id: string): ToolDefinition | undefined {
  return ALL_TOOLS.find((t) => t.id === id);
}

export interface CategoryGroup {
  category: string;
  tools: ToolDefinition[];
}

export function getToolsByCategory(): CategoryGroup[] {
  const map = new Map<string, ToolDefinition[]>();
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

export function searchTools(query: string): ToolDefinition[] {
  const q = query.trim().toLowerCase();
  if (!q) return ALL_TOOLS;

  const terms = q.split(/\s+/);
  const scored: { tool: ToolDefinition; score: number }[] = [];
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
