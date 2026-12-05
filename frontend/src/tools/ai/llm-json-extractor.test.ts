import { describe, expect, it } from 'vitest';
import llmJsonExtractorTool from './llm-json-extractor';

describe('llm-json-extractor', () => {
  it('extracts JSON from markdown code fences with surrounding prose', async () => {
    const input = [
      'Sure! Here is the structured data you requested:',
      '',
      '```json',
      '{"name": "Dev Toolbench", "offline": true, "tags": ["ai", "dev"]}',
      '```',
      '',
      'Let me know if you need anything else.',
    ].join('\n');

    const result = await llmJsonExtractorTool.run(input, {
      format: 'pretty',
      extractAll: false,
    });

    expect(result.error).toBeUndefined();
    expect(JSON.parse(result.output)).toEqual({
      name: 'Dev Toolbench',
      offline: true,
      tags: ['ai', 'dev'],
    });
  });

  it('extracts JSON embedded directly in prose without fences', async () => {
    const input = 'The computed result is {"status": "ok", "count": 42} as expected.';
    const result = await llmJsonExtractorTool.run(input, {
      format: 'minify',
      extractAll: false,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('{"status":"ok","count":42}');
  });

  it('returns an error when no valid JSON is present', async () => {
    const result = await llmJsonExtractorTool.run('Just some plain prose with {broken: json}.', {
      format: 'pretty',
      extractAll: false,
    });

    expect(result.output).toBe('');
    expect(result.error).toContain('No valid JSON');
  });
});
