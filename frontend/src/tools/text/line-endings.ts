import type { TextToolDefinition, ToolOptionValues } from '../types';

const lineEndingsTool: TextToolDefinition = {
  id: 'line-endings',
  name: 'Line Ending Converter (CRLF & LF)',
  category: 'Text Editing',
  description: 'Convert line endings between LF (\\n) and CRLF (\\r\\n) and inspect current endings.',
  keywords: ['Line Endings (Windows CRLF ↔ Unix LF)', 'line endings converter', 'line endings', 'lf', 'crlf', 'newline', 'windows', 'unix'],
  kind: 'text',
  inputPlaceholder: 'Paste text to inspect or convert line endings...',
  outputPlaceholder: 'Converted text will appear here...',
  options: [
    {
      id: 'target',
      label: 'Target line ending',
      type: 'select',
      defaultValue: 'lf',
      choices: [
        { value: 'lf', label: 'LF (\\n - Unix/macOS)' },
        { value: 'crlf', label: 'CRLF (\\r\\n - Windows)' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const crlfCount = (input.match(/\r\n/g) ?? []).length;
    const withoutCrlf = input.replace(/\r\n/g, '');
    const lfCount = (withoutCrlf.match(/\n/g) ?? []).length;
    const crCount = (withoutCrlf.match(/\r/g) ?? []).length;

    const target = options.target === 'crlf' ? 'crlf' : 'lf';
    const normalized = input.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const output = target === 'crlf' ? normalized.replace(/\n/g, '\r\n') : normalized;

    const detectedParts: string[] = [];
    if (crlfCount > 0) detectedParts.push(`${crlfCount} CRLF`);
    if (lfCount > 0) detectedParts.push(`${lfCount} LF`);
    if (crCount > 0) detectedParts.push(`${crCount} CR`);
    const detectedSummary = detectedParts.length > 0 ? detectedParts.join(', ') : 'none';

    return {
      output,
      info: `Detected: ${detectedSummary} → Converted to ${target.toUpperCase()}`,
    };
  },
};

export default lineEndingsTool;
