export type ToolKind = 'text' | 'custom';

export interface SelectChoice {
  value: string;
  label: string;
}

export type ToolOption =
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
    };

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

export interface ToolRunResult {
  output: string;
  error?: string;
  info?: string;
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
  /** Whether the Swap Input/Output button should be enabled (default: true when not generatorMode). */
  allowSwap?: boolean;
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

export function getDefaultOptions(tool: ToolDefinition): ToolOptionValues {
  const defaults: ToolOptionValues = {};
  for (const opt of tool.options) {
    defaults[opt.id] = opt.defaultValue;
  }
  return defaults;
}
