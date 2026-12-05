import { describe, expect, it } from 'vitest';
import caseConverterTool from './case-converter';

describe('case-converter', () => {
  it('converts identifiers to all cases', async () => {
    const result = await caseConverterTool.run('myVariableName', {
      targetCase: 'all',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('camelCase:     myVariableName');
    expect(result.output).toContain('PascalCase:    MyVariableName');
    expect(result.output).toContain('snake_case:    my_variable_name');
    expect(result.output).toContain('kebab-case:    my-variable-name');
    expect(result.output).toContain('CONSTANT_CASE: MY_VARIABLE_NAME');
    expect(result.output).toContain('Title Case:    My Variable Name');
  });

  it('converts multiline input to a specific case', async () => {
    const result = await caseConverterTool.run('hello_world\nfoo-bar', {
      targetCase: 'camel',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('helloWorld\nfooBar');
  });

  it('handles empty input', async () => {
    const result = await caseConverterTool.run('', { targetCase: 'snake' });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('');
  });
});
