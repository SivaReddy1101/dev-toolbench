import { describe, expect, it } from 'vitest';
import jsonSchemaGeneratorTool from './json-schema-generator';

describe('json-schema-generator', () => {
  it('generates a Draft-07 JSON schema from sample JSON', async () => {
    const result = await jsonSchemaGeneratorTool.run(
      '{"id": 1, "name": "Alice", "active": true, "scores": [10, 9.5]}',
      { indent: '2', requiredByDefault: true },
    );

    expect(result.error).toBeUndefined();
    const schema = JSON.parse(result.output);
    expect(schema.$schema).toBe('http://json-schema.org/draft-07/schema#');
    expect(schema.type).toBe('object');
    expect(schema.properties.id).toEqual({ type: 'integer' });
    expect(schema.properties.name).toEqual({ type: 'string' });
    expect(schema.properties.active).toEqual({ type: 'boolean' });
    expect(schema.properties.scores).toEqual({ type: 'array', items: { type: 'number' } });
    expect(schema.required).toEqual(['id', 'name', 'active', 'scores']);
  });

  it('returns an error on invalid JSON', async () => {
    const result = await jsonSchemaGeneratorTool.run('{invalid}', {
      indent: '2',
      requiredByDefault: true,
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/^Could not parse JSON:/);
  });
});
