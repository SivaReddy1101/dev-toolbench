import { describe, expect, it } from 'vitest';
import tool from './curl-to-code';

const sampleCurl = `curl -X POST 'https://api.example.com/v1/items' -H 'Content-Type: application/json' -d '{"id":42}'`;

describe('curl-to-code', () => {
  it('generates Python requests code', async () => {
    const res = await tool.run(sampleCurl, { target: 'python' });
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('import requests');
    expect(res.output).toContain('requests.request("POST", "https://api.example.com/v1/items"');
  });

  it('generates Go, C#, and Node axios code', async () => {
    const go = await tool.run(sampleCurl, { target: 'go' });
    expect(go.error).toBeUndefined();
    expect(go.output).toContain('http.NewRequest("POST"');

    const cs = await tool.run(sampleCurl, { target: 'csharp' });
    expect(cs.error).toBeUndefined();
    expect(cs.output).toContain('new HttpClient()');

    const node = await tool.run(sampleCurl, { target: 'node-axios' });
    expect(node.error).toBeUndefined();
    expect(node.output).toContain("import axios from 'axios'");
  });

  it('returns an error when cURL has no URL', async () => {
    const res = await tool.run('curl -H "Accept: application/json"', { target: 'python' });
    expect(res.output).toBe('');
    expect(res.error).toBeTruthy();
  });
});
