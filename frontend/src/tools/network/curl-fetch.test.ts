import { describe, expect, it } from 'vitest';
import tool from './curl-fetch';

describe('curl-fetch', () => {
  it('converts a POST cURL command to fetch() with headers and body', async () => {
    const input = `curl -X POST 'https://api.example.com/items' -H 'Content-Type: application/json' -d '{"name":"widget"}'`;
    const res = await tool.run(input, { mode: 'curl-to-fetch', awaitStyle: true });
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('await fetch("https://api.example.com/items"');
    expect(res.output).toContain('method: "POST"');
    expect(res.output).toContain('"Content-Type": "application/json"');
    expect(res.output).toContain('JSON.stringify');
  });

  it('converts a fetch() call back to cURL', async () => {
    const input = `await fetch('https://api.example.com/items', { method: 'DELETE', headers: { 'Authorization': 'Bearer abc' } })`;
    const res = await tool.run(input, { mode: 'fetch-to-curl', awaitStyle: true });
    expect(res.error).toBeUndefined();
    expect(res.output).toContain("curl -X DELETE 'https://api.example.com/items'");
    expect(res.output).toContain("-H 'Authorization: Bearer abc'");
  });

  it('returns an error for invalid cURL without a URL', async () => {
    const res = await tool.run('curl -X POST', { mode: 'curl-to-fetch', awaitStyle: true });
    expect(res.output).toBe('');
    expect(res.error).toBeTruthy();
  });
});
