import { describe, expect, it } from 'vitest';
import columnExtractorTool from './column-extractor';

describe('column-extractor', () => {
  it('extracts a 1-based column from CSV lines', async () => {
    const input = 'name,role,age\nalice,eng,30\nbob,pm,28';
    const result = await columnExtractorTool.run(input, {
      delimiter: ',',
      column: 2,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('role\neng\npm');
  });

  it('returns an error for invalid column or empty delimiter', async () => {
    const badCol = await columnExtractorTool.run('a,b', {
      delimiter: ',',
      column: 0,
    });
    expect(badCol.output).toBe('');
    expect(badCol.error).toMatch(/1 or greater/);

    const badDelim = await columnExtractorTool.run('a,b', {
      delimiter: '',
      column: 1,
    });
    expect(badDelim.output).toBe('');
    expect(badDelim.error).toMatch(/Delimiter cannot be empty/);
  });
});
