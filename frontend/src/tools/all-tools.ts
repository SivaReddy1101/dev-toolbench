/**
 * Every tool's full definition, loaded at once. For tests and the catalogue generator only: the app uses the light
 * catalogue in `registry.ts` and loads each tool when it is opened. Importing this file from app code would put every
 * tool and its libraries back into the first download.
 */
import type { ToolDefinition } from './types';

interface ToolModule {
  default?: ToolDefinition;
  tool?: ToolDefinition;
}

const modules = import.meta.glob<ToolModule>(['./*/*.ts', '!./*/*.test.ts'], { eager: true });

export interface LoadedTool {
  /** The module path, as `import.meta.glob` names it (e.g. "./json/json-formatter.ts"). */
  path: string;
  tool: ToolDefinition;
}

function collect(): LoadedTool[] {
  const list: LoadedTool[] = [];
  const seen = new Map<string, string>();
  for (const [path, mod] of Object.entries(modules)) {
    const tool = mod.default ?? mod.tool;
    if (!tool) continue;
    const other = seen.get(tool.id);
    if (other) throw new Error(`Duplicate tool id "${tool.id}" in ${other} and ${path}`);
    seen.set(tool.id, path);
    list.push({ path, tool });
  }
  return list.sort((a, b) => a.tool.name.localeCompare(b.tool.name));
}

export const LOADED_TOOLS: LoadedTool[] = collect();
export const FULL_TOOLS: ToolDefinition[] = LOADED_TOOLS.map((t) => t.tool);
