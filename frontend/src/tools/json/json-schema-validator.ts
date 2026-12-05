import Ajv from 'ajv';
import type { TextToolDefinition, ToolOptionValues } from '../types';

const jsonSchemaValidatorTool: TextToolDefinition = {
  id: 'json-schema-validator',
  name: 'JSON Schema Validator',
  category: 'JSON Tools',
  description: 'Validate JSON data against a JSON Schema using Ajv.',
  keywords: ['Validate JSON Against a Schema', 'json schema validator', 'json', 'schema', 'validate', 'ajv', 'lint', 'check'],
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
      const ajv = new Ajv({ allErrors: true, strict: false });
      const validate = ajv.compile(schemaObj as Record<string, unknown>);
      const valid = validate(data);

      if (valid) {
        return {
          output: 'Valid: JSON matches the provided schema.',
          info: 'Validation passed',
        };
      }

      const errors = (validate.errors ?? []).map((err) => {
        const path = err.instancePath || '/';
        return `- ${path}: ${err.message ?? 'Validation error'}`;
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
