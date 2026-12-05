import { XMLBuilder, XMLParser, XMLValidator } from 'fast-xml-parser';
import type { TextToolDefinition, ToolOptionValues } from '../types';

function normalizeRootForXml(parsed: unknown): unknown {
  if (
    parsed !== null &&
    typeof parsed === 'object' &&
    !Array.isArray(parsed) &&
    Object.keys(parsed as Record<string, unknown>).length === 1
  ) {
    return parsed;
  }
  return { root: parsed };
}

const jsonXmlTool: TextToolDefinition = {
  id: 'json-xml',
  name: 'JSON to XML Converter',
  category: 'Data Conversion',
  description: 'Convert between JSON and XML with configurable attribute prefix and indentation.',
  keywords: ['JSON ↔ XML', 'json', 'xml', 'convert', 'fast-xml-parser', 'attributes'],
  kind: 'text',
  options: [
    {
      id: 'mode',
      label: 'Direction',
      type: 'select',
      defaultValue: 'json-to-xml',
      choices: [
        { value: 'json-to-xml', label: 'JSON → XML' },
        { value: 'xml-to-json', label: 'XML → JSON' },
      ],
    },
    {
      id: 'attributeNamePrefix',
      label: 'Attribute Prefix',
      type: 'text',
      defaultValue: '@_',
      placeholder: '@_',
    },
    {
      id: 'indent',
      label: 'Indent Spaces',
      type: 'number',
      defaultValue: 2,
      min: 0,
      max: 8,
      step: 1,
    },
    {
      id: 'ignoreAttributes',
      label: 'Ignore Attributes',
      type: 'boolean',
      defaultValue: false,
    },
  ],
  inputLabel: 'Input',
  outputLabel: 'Output',
  inputPlaceholder: '{"user":{"@_id":"1","name":"Alice"}}',
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '', error: 'Please enter JSON or XML input.' };
    }

    const mode = String(options.mode ?? 'json-to-xml');
    const attributeNamePrefix = String(options.attributeNamePrefix ?? '@_');
    const indent = Number(options.indent ?? 2);
    const ignoreAttributes = Boolean(options.ignoreAttributes ?? false);

    try {
      if (mode === 'json-to-xml') {
        const parsed: unknown = JSON.parse(trimmed);
        const builder = new XMLBuilder({
          attributeNamePrefix,
          ignoreAttributes,
          format: indent > 0,
          indentBy: ' '.repeat(indent),
          suppressEmptyNode: false,
        });
        const xml = builder.build(normalizeRootForXml(parsed));
        return { output: xml.trimEnd() };
      } else {
        const validation = XMLValidator.validate(trimmed);
        if (validation !== true) {
          return {
            output: '',
            error: `Invalid XML: ${validation.err.msg} (line ${validation.err.line})`,
          };
        }
        const parser = new XMLParser({
          attributeNamePrefix,
          ignoreAttributes,
        });
        const parsed: unknown = parser.parse(trimmed);
        return { output: JSON.stringify(parsed, null, indent) };
      }
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to convert between JSON and XML.',
      };
    }
  },
};

export default jsonXmlTool;
