import { describe, expect, it } from 'vitest';
import jsonlValidatorTool from './jsonl-validator';

describe('jsonl-validator', () => {
  it('validates all lines of valid JSONL', async () => {
    const result = await jsonlValidatorTool.run('{"a":1}\n{"b":"two"}\n[1,2,3]', {});

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('Valid JSONL: all 3 non-empty lines are valid JSON.');
  });

  it('reports line numbers for invalid JSONL lines', async () => {
    const result = await jsonlValidatorTool.run('{"a":1}\n{bad}\n{"c":3}\n[1,', {});

    expect(result.error).toBe('Invalid JSONL: 2 lines failed validation.');
    expect(result.output).toContain('Line 2:');
    expect(result.output).toContain('Line 4:');
  });
});
