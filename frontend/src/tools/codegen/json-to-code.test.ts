import { describe, expect, it } from 'vitest';
import jsonToCodeTool from './json-to-code';

describe('json-to-code', () => {
  it('generates TypeScript interfaces from JSON', async () => {
    const input = JSON.stringify({
      id: 1,
      username: 'alice',
      active: true,
      profile: { bio: 'dev', score: 9.5 },
      tags: ['admin'],
    });

    const result = await jsonToCodeTool.run(input, {
      target: 'typescript',
      rootName: 'User',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('export interface Profile');
    expect(result.output).toContain('export interface User');
    expect(result.output).toContain('id: number;');
    expect(result.output).toContain('tags: string[];');
  });

  it('accepts YAML input and generates Pydantic and Go models', async () => {
    const yamlInput = `
id: 42
name: Widget
price: 12.99
in_stock: true
`;
    const pyResult = await jsonToCodeTool.run(yamlInput, {
      target: 'pydantic',
      rootName: 'Product',
    });
    expect(pyResult.error).toBeUndefined();
    expect(pyResult.output).toContain('class Product(BaseModel):');
    expect(pyResult.output).toContain('price: float');

    const goResult = await jsonToCodeTool.run(yamlInput, {
      target: 'go',
      rootName: 'Product',
    });
    expect(goResult.error).toBeUndefined();
    expect(goResult.output).toContain('type Product struct');
    expect(goResult.output).toContain('`json:"in_stock"`');
  });

  it('returns an error on invalid JSON/YAML', async () => {
    const result = await jsonToCodeTool.run('{\n  "unclosed": [1, 2', {
      target: 'rust',
      rootName: 'Root',
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/^Could not parse input as JSON or YAML:/);
  });

  it('returns empty output for blank input', async () => {
    const result = await jsonToCodeTool.run('   ', {
      target: 'zod',
      rootName: 'Root',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('');
  });
});
