import { describe, expect, it } from 'vitest';
import tool from './mime-finder';

describe('mime-finder', () => {
  it('filters MIME types by extension query', async () => {
    const res = await tool.run('', { query: '.png', category: 'all' });
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('image/png');
    expect(res.output).not.toContain('application/pdf');
  });

  it('handles unmatched queries gracefully', async () => {
    const res = await tool.run('', { query: 'nonexistent-xyz-999', category: 'all' });
    expect(res.error).toBeUndefined();
    expect(res.info).toBe('0 matches');
  });
});
