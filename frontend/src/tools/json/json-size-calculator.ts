import type { TextToolDefinition, ToolOptionValues } from '../types';

interface JsonStats {
  keyCount: number;
  arrayCount: number;
  objectCount: number;
  maxDepth: number;
}

function analyzeJson(value: unknown, depth: number, stats: JsonStats): void {
  if (depth > stats.maxDepth) {
    stats.maxDepth = depth;
  }

  if (Array.isArray(value)) {
    stats.arrayCount++;
    for (const item of value) {
      analyzeJson(item, depth + 1, stats);
    }
    return;
  }

  if (value !== null && typeof value === 'object') {
    stats.objectCount++;
    const entries = Object.entries(value as Record<string, unknown>);
    stats.keyCount += entries.length;
    for (const [, val] of entries) {
      analyzeJson(val, depth + 1, stats);
    }
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${bytes} B (${(bytes / 1024).toFixed(2)} KB)`;
  }
  return `${bytes} B (${(bytes / (1024 * 1024)).toFixed(2)} MB)`;
}

const jsonSizeCalculatorTool: TextToolDefinition = {
  id: 'json-size-calculator',
  name: 'JSON Size Analyser',
  category: 'JSON Tools',
  description: 'Calculate raw bytes, minified bytes, key count, array count, and max depth of JSON.',
  keywords: ['JSON Size & Biggest Parts', 'json size calculator', 'json', 'size', 'bytes', 'depth', 'keys', 'arrays', 'stats', 'analyzer'],
  kind: 'text',
  inputPlaceholder: 'Paste JSON here to inspect its size and structure...',
  outputPlaceholder: 'JSON size and structure report will appear here...',
  options: [],
  run(input: string, _options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Invalid JSON syntax.';
      return {
        output: '',
        error: `Could not parse JSON: ${detail}`,
      };
    }

    const encoder = new TextEncoder();
    const rawBytes = encoder.encode(input).length;
    const minified = JSON.stringify(parsed);
    const minifiedBytes = encoder.encode(minified).length;
    const savingsPct =
      rawBytes > 0 ? (((rawBytes - minifiedBytes) / rawBytes) * 100).toFixed(1) : '0.0';

    const stats: JsonStats = {
      keyCount: 0,
      arrayCount: 0,
      objectCount: 0,
      maxDepth: 0,
    };
    analyzeJson(parsed, 1, stats);

    const lines = [
      `Raw size:      ${formatBytes(rawBytes)}`,
      `Minified size: ${formatBytes(minifiedBytes)} (${savingsPct}% smaller)`,
      `Key count:     ${stats.keyCount}`,
      `Object count:  ${stats.objectCount}`,
      `Array count:   ${stats.arrayCount}`,
      `Max depth:     ${stats.maxDepth}`,
    ];

    return {
      output: lines.join('\n'),
      info: `${minifiedBytes} minified bytes, depth ${stats.maxDepth}`,
    };
  },
};

export default jsonSizeCalculatorTool;
