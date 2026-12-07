import { Validator, type OutputUnit, type SchemaDraft } from '@cfworker/json-schema';

/** Draft named by the schema's `$schema`, else 2020-12. */
function draftOf(schema: Record<string, unknown>): SchemaDraft {
  const id = typeof schema.$schema === 'string' ? schema.$schema : '';
  if (id.includes('draft-04')) return '4';
  if (id.includes('draft-07') || id.includes('draft-06')) return '7';
  if (id.includes('2019-09')) return '2019-09';
  return '2020-12';
}

/** Keep only the errors that say what is wrong, not the "property does not match" wrappers above them. */
function leafErrors(errors: OutputUnit[]): OutputUnit[] {
  return errors.filter((e) => !errors.some((o) => o !== e && o.keywordLocation.startsWith(`${e.keywordLocation}/`)));
}
import type { TextToolDefinition, ToolOptionValues } from '../types';

const jsonSchemaValidatorTool: TextToolDefinition = {
  id: 'json-schema-validator',
  name: 'JSON Schema Validator',
  category: 'JSON Tools',
  description: 'Validate JSON data against a JSON Schema (draft 4, 7, 2019-09 or 2020-12).',
  keywords: ['Validate JSON Against a Schema', 'json schema validator', 'json', 'schema', 'validate', 'lint', 'check'],
  kind: 'text',
  inputPlaceholder: 'Paste JSON data to validate...',
  outputPlaceholder: 'Validation result will appear here...',
  options: [
    {
      id: 'schema',
      label: 'JSON Schema',
      type: 'text',
      defaultValue: '{}',
      placeholder: 'Paste JSON Schema here...',
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    let data: unknown;
    try {
      data = JSON.parse(trimmed);
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Invalid JSON syntax.';
      return {
        output: '',
        error: `Could not parse input JSON: ${detail}`,
      };
    }

    const schemaText = String(options.schema ?? '{}').trim() || '{}';
    let schemaObj: unknown;
    try {
      schemaObj = JSON.parse(schemaText);
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Invalid JSON Schema syntax.';
      return {
        output: '',
        error: `Could not parse JSON Schema: ${detail}`,
      };
    }

    if (schemaObj === null || typeof schemaObj !== 'object' || Array.isArray(schemaObj)) {
      return {
        output: '',
        error: 'JSON Schema must be a JSON object.',
      };
    }

    try {
      const schema = schemaObj as Record<string, unknown>;
      // Runs without eval / new Function, so the website can keep a strict Content-Security-Policy.
      const result = new Validator(schema, draftOf(schema), false).validate(data);

      if (result.valid) {
        return {
          output: 'Valid: JSON matches the provided schema.',
          info: 'Validation passed',
        };
      }

      const errors = leafErrors(result.errors).map((err) => {
        const path = err.instanceLocation.replace(/^#/, '') || '/';
        return `- ${path}: ${err.error}`;
      });

      return {
        output: `Invalid JSON (${errors.length} ${errors.length === 1 ? 'error' : 'errors'}):\n${errors.join('\n')}`,
        error: `Schema validation failed with ${errors.length} ${errors.length === 1 ? 'error' : 'errors'}.`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Failed to compile schema.';
      return {
        output: '',
        error: `Invalid JSON Schema: ${detail}`,
      };
    }
  },
};

export default jsonSchemaValidatorTool;
