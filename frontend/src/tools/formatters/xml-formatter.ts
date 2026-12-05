import { XMLBuilder, XMLParser, XMLValidator } from 'fast-xml-parser';
import type { TextToolDefinition, ToolOptionValues } from '../types';

const xmlFormatterTool: TextToolDefinition = {
  id: 'xml-formatter',
  name: 'XML Formatter & Validator',
  category: 'XML Tools',
  description: 'Format, minify, and validate XML documents.',
  keywords: ['XML Pretty Print / Beautify, Minify & Validate', 'xml formatter', 'pretty xml', 'xml beautifier', 'pretty print', 'xml', 'format', 'minify', 'validate', 'pretty', 'beautify'],
  kind: 'text',
  inputPlaceholder: 'Paste XML here, e.g. <root><item id="1">Hello</item></root>',
  outputPlaceholder: 'Formatted XML will appear here...',
  options: [
    {
      id: 'mode',
      label: 'Mode',
      type: 'select',
      defaultValue: 'format',
      choices: [
        { value: 'format', label: 'Format (pretty)' },
        { value: 'minify', label: 'Minify' },
      ],
    },
    {
      id: 'indent',
      label: 'Indent',
      type: 'select',
      defaultValue: '2',
      choices: [
        { value: '2', label: '2 spaces' },
        { value: '4', label: '4 spaces' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    const validation = XMLValidator.validate(trimmed);
    if (validation !== true) {
      const { msg, line, col } = validation.err;
      return {
        output: '',
        error: `Invalid XML at line ${line}, column ${col}: ${msg}`,
      };
    }

    try {
      const mode = options.mode === 'minify' ? 'minify' : 'format';
      const indentBy = options.indent === '4' ? '    ' : '  ';

      const parser = new XMLParser({
        ignoreAttributes: false,
        preserveOrder: true,
        commentPropName: '#comment',
        cdataPropName: '#cdata',
        trimValues: true,
      });

      const parsed = parser.parse(trimmed);

      const builder = new XMLBuilder({
        ignoreAttributes: false,
        preserveOrder: true,
        commentPropName: '#comment',
        cdataPropName: '#cdata',
        format: mode === 'format',
        indentBy,
        suppressEmptyNode: false,
      });

      const output = builder.build(parsed).trim();
      return {
        output,
        info:
          mode === 'minify'
            ? `Valid XML (${output.length} chars)`
            : `Valid XML (${output.split('\n').length} lines)`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Failed to process XML.';
      return {
        output: '',
        error: `Could not format XML: ${detail}`,
      };
    }
  },
};

export default xmlFormatterTool;
