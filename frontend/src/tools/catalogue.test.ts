import { describe, expect, it } from 'vitest';
import { LOADED_TOOLS } from './all-tools';
import { ALL_TOOLS, loadTool } from './registry';

/**
 * The catalogue (`catalogue.generated.ts`) holds what the app needs before a tool is opened: names, categories,
 * keywords and where the code is. It is written from the tools themselves; `npm run catalogue` (run by every build)
 * rewrites it, and this test fails while it is out of date.
 */
function render(): string {
  const rows = LOADED_TOOLS.map(({ path, tool }) => ({
    id: tool.id,
    name: tool.name,
    category: tool.category,
    description: tool.description,
    keywords: tool.keywords,
    kind: tool.kind,
    path,
  }));
  return [
    '// Generated from src/tools/*/*.ts by `npm run catalogue` (catalogue.test.ts). Do not edit by hand.',
    "import type { ToolSummary } from './types';",
    '',
    `export const CATALOGUE: ToolSummary[] = ${JSON.stringify(rows, null, 2)};`,
    '',
  ].join('\n');
}

/** Names and descriptions for the per-tool web pages and the sitemap (read by `seo-pages.ts` at build time). */
function renderPages(): string {
  const rows = LOADED_TOOLS.map(({ tool }) => ({ id: tool.id, name: tool.name, category: tool.category, description: tool.description }));
  return `${JSON.stringify(rows, null, 1)}\n`;
}

describe('tool catalogue', () => {
  it('matches the tools', async () => {
    await expect(render()).toMatchFileSnapshot('./catalogue.generated.ts');
    await expect(renderPages()).toMatchFileSnapshot('./catalogue.pages.json');
  });

  it('lists every tool once, and each loads to the same tool', async () => {
    expect(ALL_TOOLS.map((t) => t.id).sort()).toEqual(LOADED_TOOLS.map((t) => t.tool.id).sort());
    const def = await loadTool('json-formatter');
    expect(def.id).toBe('json-formatter');
    expect(def.kind).toBe('text');
  });
});
