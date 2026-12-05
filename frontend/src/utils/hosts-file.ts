/** Parse and write a hosts file, keeping comments and blank lines in place. */

export interface HostsLine {
  kind: 'entry' | 'other';
  enabled: boolean;
  ip: string;
  hosts: string;
  comment: string;
  raw: string;
}

const IP = /^(\d{1,3}(\.\d{1,3}){3}|[0-9a-f:]*:[0-9a-f:.%a-z]*)$/i;

export function parseHosts(text: string): HostsLine[] {
  return text.split(/\r?\n/).map((raw) => {
    let body = raw.trim();
    let enabled = true;
    if (body.startsWith('#')) {
      const inner = body.replace(/^#+\s*/, '');
      const first = inner.split(/\s+/)[0] ?? '';
      if (!IP.test(first) || inner.split(/\s+/).length < 2) return { kind: 'other', enabled: true, ip: '', hosts: '', comment: '', raw };
      enabled = false;
      body = inner;
    }
    const hash = body.indexOf('#');
    const main = (hash >= 0 ? body.slice(0, hash) : body).trim();
    const comment = hash >= 0 ? body.slice(hash + 1).trim() : '';
    const parts = main.split(/\s+/).filter(Boolean);
    if (parts.length < 2 || !IP.test(parts[0])) return { kind: 'other', enabled: true, ip: '', hosts: '', comment: '', raw };
    return { kind: 'entry', enabled, ip: parts[0], hosts: parts.slice(1).join(' '), comment, raw };
  });
}

export function writeHosts(lines: HostsLine[]): string {
  return lines
    .map((l) => {
      if (l.kind === 'other') return l.raw;
      const line = `${l.ip.padEnd(15)} ${l.hosts.trim()}${l.comment ? `  # ${l.comment}` : ''}`;
      return l.enabled ? line : `# ${line}`;
    })
    .join('\n');
}

export function validateEntry(l: HostsLine): string {
  if (l.kind !== 'entry') return '';
  if (!IP.test(l.ip.trim())) return 'Not an IP address';
  if (/^\d/.test(l.ip) && l.ip.split('.').some((n) => Number(n) > 255)) return 'Each part of an IPv4 address is 0–255';
  if (!l.hosts.trim()) return 'Add at least one host name';
  const bad = l.hosts.split(/\s+/).find((h) => !/^[a-z0-9]([a-z0-9-_.]*[a-z0-9])?$/i.test(h));
  return bad ? `“${bad}” is not a valid host name` : '';
}
