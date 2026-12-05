import { XMLBuilder, XMLParser, XMLValidator } from 'fast-xml-parser';
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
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

const yamlXmlTool: TextToolDefinition = {
  id: 'yaml-xml',
  name: 'YAML to XML Converter',
  category: 'Data Conversion',
  description: 'Convert between YAML and XML formats.',
  keywords: ['YAML ↔ XML', 'yaml', 'yml', 'xml', 'convert'],
  kind: 'text',
  options: [
    {
      id: 'mode',
      label: 'Direction',
      type: 'select',
      defaultValue: 'yaml-to-xml',
      choices: [
        { value: 'yaml-to-xml', label: 'YAML → XML' },
        { value: 'xml-to-yaml', label: 'XML → YAML' },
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
      min: 1,
      max: 8,
      step: 1,
    },
  ],
  inputLabel: 'Input',
  outputLabel: 'Output',
  inputPlaceholder: 'user:\n  name: Alice\n  role: admin',
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '', error: 'Please enter YAML or XML input.' };
    }

    const mode = String(options.mode ?? 'yaml-to-xml');
    const attributeNamePrefix = String(options.attributeNamePrefix ?? '@_');
    const indent = Number(options.indent ?? 2);

    try {
      if (mode === 'yaml-to-xml') {
        const parsed: unknown = parseYaml(trimmed);
        const builder = new XMLBuilder({
          attributeNamePrefix,
          ignoreAttributes: false,
          format: true,
          indentBy: ' '.repeat(indent),
        });
        return { output: builder.build(normalizeRootForXml(parsed)).trimEnd() };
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
          ignoreAttributes: false,
        });
        const parsed: unknown = parser.parse(trimmed);
        return { output: stringifyYaml(parsed, { indent }).trimEnd() };
      }
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to convert between YAML and XML.',
      };
    }
  },
};

export default yamlXmlTool;
