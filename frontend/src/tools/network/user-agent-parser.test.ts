import { describe, expect, it } from 'vitest';
import tool from './user-agent-parser';

describe('user-agent-parser', () => {
  it('parses a Chrome on Windows User-Agent string', async () => {
    const ua =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
    const res = await tool.run(ua, { format: 'json' });
    expect(res.error).toBeUndefined();
    const parsed = JSON.parse(res.output);
    expect(parsed.browser.name).toBe('Chrome');
    expect(parsed.os.name).toBe('Windows');
    expect(parsed.cpu.architecture).toBe('amd64');
  });

  it('returns empty output for whitespace-only input', async () => {
    const res = await tool.run('   ', { format: 'pretty' });
    expect(res.error).toBeUndefined();
    expect(res.output).toBe('');
  });
});
