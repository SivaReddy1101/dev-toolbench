import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanHost, dohLookup, formatDohAnswer } from './doh';

afterEach(() => vi.unstubAllGlobals());

describe('DNS over HTTPS', () => {
  it('cleans URLs and trailing dots', () => {
    expect(cleanHost(' https://Example.com/a?b ')).toBe('example.com');
    expect(cleanHost('example.com.')).toBe('example.com');
  });

  it('sorts MX by priority and drops trailing dots', () => {
    const r = formatDohAnswer(
      { Status: 0, Answer: [{ name: 'x.', type: 15, TTL: 1, data: '20 b.mail.x.' }, { name: 'x.', type: 15, TTL: 1, data: '5 a.mail.x.' }] },
      'MX',
    );
    expect(r.records).toEqual(['5 a.mail.x', '20 b.mail.x']);
    expect(formatDohAnswer({ Status: 0, Answer: [{ name: 'x.', type: 15, TTL: 1, data: '0 .' }] }, 'MX').records).toEqual([
      '0 . (null MX: this domain receives no email)',
    ]);
  });

  it('joins split TXT strings and shows CNAME hops for A', () => {
    expect(
      formatDohAnswer({ Status: 0, Answer: [{ name: 'x.', type: 16, TTL: 1, data: '"v=spf1 " "-all"' }] }, 'TXT').records,
    ).toEqual(['v=spf1 -all']);
    expect(
      formatDohAnswer(
        { Status: 0, Answer: [{ name: 'www.x.', type: 5, TTL: 1, data: 'x.cdn.net.' }, { name: 'x.cdn.net.', type: 1, TTL: 1, data: '1.2.3.4' }] },
        'A',
      ).records,
    ).toEqual(['(alias) www.x → x.cdn.net', '1.2.3.4']);
  });

  it('explains NXDOMAIN', () => {
    expect(formatDohAnswer({ Status: 3 }, 'A').error).toMatch(/does not exist/);
  });

  it('asks Cloudflare with the JSON accept header, then falls back to Google', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('blocked'))
      .mockResolvedValueOnce(new Response(JSON.stringify({ Status: 0, Answer: [{ name: 'x.', type: 1, TTL: 1, data: '9.9.9.9' }] })));
    vi.stubGlobal('fetch', fetchMock);
    const r = await dohLookup('x', 'A');
    expect(fetchMock.mock.calls[0][0]).toBe('https://cloudflare-dns.com/dns-query?name=x&type=A');
    expect(fetchMock.mock.calls[0][1].headers.Accept).toBe('application/dns-json');
    expect(fetchMock.mock.calls[1][0]).toMatch(/^https:\/\/dns\.google\/resolve\?/);
    expect(r).toMatchObject({ provider: 'Google', records: ['9.9.9.9'] });
  });
});
