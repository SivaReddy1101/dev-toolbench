import { describe, expect, it } from 'vitest';
import jsonSchemaValidatorTool from './json-schema-validator';

const schema = JSON.stringify({
  type: 'object',
  properties: {
    id: { type: 'integer' },
    name: { type: 'string' },
  },
  required: ['id', 'name'],
});

describe('json-schema-validator', () => {
  it('validates matching JSON against schema', async () => {
    const result = await jsonSchemaValidatorTool.run(
      '{"id": 1, "name": "Alice"}',
      { schema },
    );

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('Valid: JSON matches the provided schema.');
  });

  it('reports schema validation errors for invalid data', async () => {
    const result = await jsonSchemaValidatorTool.run(
      '{"id": "not-an-int"}',
      { schema },
    );

    expect(result.error).toMatch(/^Schema validation failed/);
    expect(result.output).toContain('Invalid JSON');
  });

  it('returns an error when schema JSON is invalid', async () => {
    const result = await jsonSchemaValidatorTool.run('{"id": 1}', {
      schema: '{bad schema',
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/^Could not parse JSON Schema:/);
  });
});
