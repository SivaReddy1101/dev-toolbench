import type { TextToolDefinition, ToolOptionValues } from '../types';

const jsonlValidatorTool: TextToolDefinition = {
  id: 'jsonl-validator',
  name: 'JSON Lines Checker',
  category: 'JSON Tools',
  description: 'Validate each line of a JSON Lines (NDJSON) file and report line numbers for errors.',
  keywords: ['Check JSON Lines File', 'jsonl validator', 'jsonl', 'ndjson', 'validate', 'lint', 'lines', 'json'],
  kind: 'text',
  inputPlaceholder: 'Paste JSONL lines here...',
  outputPlaceholder: 'Validation results will appear here...',
  options: [],
  run(input: string, _options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    const rawLines = input.split(/\r?\n/);
    let checkedLines = 0;
    const errors: Array<{ line: number; message: string }> = [];

    for (let i = 0; i < rawLines.length; i++) {
      const line = rawLines[i].trim();
      if (!line) {
        continue;
      }
      checkedLines++;
      try {
        JSON.parse(line);
      } catch (err) {
        const detail = err instanceof Error ? err.message : 'Invalid JSON syntax.';
        errors.push({ line: i + 1, message: detail });
      }
    }

    if (errors.length === 0) {
      return {
        output: `Valid JSONL: all ${checkedLines} non-empty ${checkedLines === 1 ? 'line is' : 'lines are'} valid JSON.`,
        info: `${checkedLines} valid ${checkedLines === 1 ? 'line' : 'lines'}`,
      };
    }

    const report = errors
      .map((e) => `Line ${e.line}: ${e.message}`)
      .join('\n');

    return {
      output: `Found ${errors.length} invalid ${errors.length === 1 ? 'line' : 'lines'} out of ${checkedLines}:\n${report}`,
      error: `Invalid JSONL: ${errors.length} ${errors.length === 1 ? 'line failed' : 'lines failed'} validation.`,
    };
  },
};

export default jsonlValidatorTool;
