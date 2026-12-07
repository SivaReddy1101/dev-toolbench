/**
 * DNS lookups from the browser over DNS-over-HTTPS (JSON API). Used on the website, and in the desktop app when its
 * helper is not running. Cloudflare first, Google as a fallback; both allow calls from any website (CORS).
 */

export const DOH_PROVIDERS = [
  { name: 'Cloudflare', url: 'https://cloudflare-dns.com/dns-query' },
  { name: 'Google', url: 'https://dns.google/resolve' },
] as const;

export const DNS_TYPES: Record<string, number> = { A: 1, NS: 2, CNAME: 5, SOA: 6, MX: 15, TXT: 16, AAAA: 28 };

const RCODES: Record<number, string> = {
  1: 'The DNS server could not understand the query (FORMERR).',
  2: 'The DNS server failed to answer (SERVFAIL). The domain’s DNS may be broken or DNSSEC may fail.',
  3: 'This domain does not exist (NXDOMAIN).',
  5: 'The DNS server refused the query (REFUSED).',
};

interface DohJson {
  Status: number;
  Answer?: { name: string; type: number; TTL: number; data: string }[];
}

export interface DohResult {
  host: string;
  record_type: string;
  records: string[];
  error?: string;
  provider: string;
}

/** "https://example.com/path" or "example.com." → "example.com". */
export function cleanHost(input: string): string {
  let h = input.trim();
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(h)) {
    try {
      h = new URL(h).hostname;
    } catch {
      // keep as typed
    }
  }
  return h.replace(/\.$/, '').toLowerCase();
}

function cleanData(type: number, data: string): string {
  if (type === DNS_TYPES.TXT) {
    // One TXT record can be split into several quoted strings: "v=spf1 " "include:…" → one value.
    const parts = data.match(/"((?:[^"\\]|\\.)*)"/g);
    return parts ? parts.map((p) => p.slice(1, -1).replace(/\\(.)/g, '$1')).join('') : data;
  }
  if (type === DNS_TYPES.MX && /^\d+\s+\.$/.test(data.trim())) {
    return `${data.trim()} (null MX: this domain receives no email)`;
  }
  return data.replace(/\.$/, '').replace(/\.(\s)/g, '$1');
}

/** Turns a DoH JSON answer into display lines: records of the asked type, after any CNAME the name points through. */
export function formatDohAnswer(json: DohJson, rtype: string): { records: string[]; error?: string } {
  if (json.Status !== 0) return { records: [], error: RCODES[json.Status] ?? `The DNS server answered with code ${json.Status}.` };
  const want = DNS_TYPES[rtype];
  const answers = json.Answer ?? [];
  const records = answers.filter((a) => a.type === want).map((a) => cleanData(a.type, a.data));
  const via = rtype === 'CNAME' ? [] : answers.filter((a) => a.type === DNS_TYPES.CNAME).map((a) => `(alias) ${a.name.replace(/\.$/, '')} → ${cleanData(a.type, a.data)}`);
  if (rtype === 'MX') {
    records.sort((a, b) => parseInt(a, 10) - parseInt(b, 10) || a.localeCompare(b));
  } else if (rtype === 'A' || rtype === 'AAAA' || rtype === 'NS') {
    records.sort();
  }
  return { records: [...via, ...records] };
}

export async function dohLookup(hostInput: string, rtype: string): Promise<DohResult> {
  const host = cleanHost(hostInput);
  if (!host) throw new Error('Hostname is required.');
  if (!(rtype in DNS_TYPES)) throw new Error(`Record type ${rtype} is not supported.`);
  let lastError: unknown;
  for (const p of DOH_PROVIDERS) {
    try {
      const res = await fetch(`${p.url}?name=${encodeURIComponent(host)}&type=${rtype}`, {
        headers: { Accept: 'application/dns-json' },
      });
      if (!res.ok) throw new Error(`${p.name} answered HTTP ${res.status}`);
      const json = (await res.json()) as DohJson;
      return { host, record_type: rtype, provider: p.name, ...formatDohAnswer(json, rtype) };
    } catch (e) {
      lastError = e;
    }
  }
  throw new Error(
    `Could not reach a DNS-over-HTTPS server (${lastError instanceof Error ? lastError.message : 'network error'}). Check your connection, or whether a firewall or extension blocks cloudflare-dns.com and dns.google.`,
  );
}
