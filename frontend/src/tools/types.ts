import type { ResultViewConfig } from '../utils/result-view';
export type ToolKind = 'text' | 'custom';

export interface SelectChoice {
  value: string;
  label: string;
}

/** Show an option only when another option has (or does not have) one of these values. */
export interface ShowWhen {
  option: string;
  is?: (string | number | boolean)[];
  not?: (string | number | boolean)[];
}

export type ToolOption = { showWhen?: ShowWhen } & (
  | {
      id: string;
      label: string;
      type: 'select';
      defaultValue: string;
      choices: SelectChoice[];
      description?: string;
      group?: string;
    }
  | {
      id: string;
      label: string;
      type: 'boolean';
      defaultValue: boolean;
      description?: string;
      group?: string;
    }
  | {
      id: string;
      label: string;
      type: 'number';
      defaultValue: number;
      min?: number;
      max?: number;
      step?: number;
      description?: string;
      group?: string;
    }
  | {
      id: string;
      label: string;
      type: 'text';
      defaultValue: string;
      placeholder?: string;
      description?: string;
      group?: string;
    }
);

/** Whether an option applies with the current values (hidden options keep their value but are not shown). */
export function optionVisible(o: ToolOption, values: Record<string, string | boolean | number>): boolean {
  const w = o.showWhen;
  if (!w) return true;
  const v = values[w.option];
  if (w.is && !w.is.some((x) => String(x) === String(v))) return false;
  if (w.not && w.not.some((x) => String(x) === String(v))) return false;
  return true;
}

export type ToolOptionValues = Record<string, string | boolean | number>;

/** A one-click set of option values, e.g. "'a', 'b'" for the SQL list tool. */
export interface ToolPreset {
  label: string;
  description?: string;
  values: ToolOptionValues;
}

/** A sample input the user can load with one click. */
export interface ToolExample {
  label: string;
  input: string;
  options?: ToolOptionValues;
}

/** A small table explaining syntax, shown below the tool (e.g. what * and ? mean in cron). */
export interface ReferenceSection {
  title: string;
  columns?: string[];
  rows: string[][];
  note?: string;
}

/** A visual shown above the output, for tools whose result is easier to judge by eye (colours, CSS). */
export type ToolPreview =
  | { kind: 'swatches'; rows: { label?: string; colours: { value: string; label?: string }[] }[] }
  /** A sample box with these CSS properties (camelCase or kebab-case names). */
  | { kind: 'box'; style: Record<string, string>; text?: string }
  /** Colour 1 as text on colour 2 and the other way round, with the WCAG results. */
  | { kind: 'contrast'; a: string; b: string; ratio: number };

export interface ToolRunResult {
  output: string;
  error?: string;
  info?: string;
  preview?: ToolPreview;
}

export interface TextToolDefinition {
  id: string;
  name: string;
  category: string;
  description: string;
  keywords: string[];
  kind: 'text';
  options: ToolOption[];
  inputLabel?: string;
  outputLabel?: string;
  inputPlaceholder?: string;
  outputPlaceholder?: string;
  /**
   * 'line': the input is one short line (cron, a colour, a number) shown above a full-width output.
   * 'compact': a short multi-line input above a full-width output.
   * Default: input and output side by side.
   */
  inputMode?: 'line' | 'compact' | 'split';
  presets?: ToolPreset[];
  examples?: ToolExample[];
  reference?: ReferenceSection[];
  /** Set true for generator tools that produce output without requiring text input. */
  generatorMode?: boolean;
  /** Show the output as fields, cards, a table, a list or a command sheet (plain text stays one click away). */
  resultView?: ResultViewConfig;
  /** The result is random (UUIDs, passwords…): show a "Generate new" button. */
  random?: boolean;
  /** Whether the Swap Input/Output button should be enabled (default: true when not generatorMode). */
  allowSwap?: boolean;
  /** Keep long output lines on one line (text tables, aligned columns). */
  noWrapOutput?: boolean;
  run: (input: string, options: ToolOptionValues) => ToolRunResult | Promise<ToolRunResult>;
}

export interface CustomToolDefinition {
  id: string;
  name: string;
  category: string;
  description: string;
  keywords: string[];
  kind: 'custom';
  options: ToolOption[];
  reference?: ReferenceSection[];
  component: () => Promise<{ default: React.ComponentType }>;
}

export type ToolDefinition = TextToolDefinition | CustomToolDefinition;

/** What lists and search need before a tool is opened (from the generated catalogue). */
export interface ToolSummary {
  id: string;
  name: string;
  category: string;
  description: string;
  keywords: string[];
  kind: ToolDefinition['kind'];
  /** Module path of the full definition, e.g. "./json/json-formatter.ts". */
  path: string;
}

export function getDefaultOptions(tool: ToolDefinition): ToolOptionValues {
  const defaults: ToolOptionValues = {};
  for (const opt of tool.options) {
    defaults[opt.id] = opt.defaultValue;
  }
  return defaults;
}
