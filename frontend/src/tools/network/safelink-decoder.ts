import type { TextToolDefinition } from '../types';

/** Unwrap Outlook Safe Links, Google redirect links and similar wrappers. */
export function decodeSafelink(link: string): string | null {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  const param =
    host.endsWith('safelinks.protection.outlook.com') || host.endsWith('safelinks.protection.office365.us')
      ? 'url'
      : host.endsWith('google.com') && url.pathname === '/url'
        ? url.searchParams.has('q')
          ? 'q'
          : 'url'
        : host === 'l.facebook.com' || host === 'lm.facebook.com'
          ? 'u'
          : host.endsWith('urldefense.com')
            ? null
            : url.searchParams.has('url')
              ? 'url'
              : null;
  if (host.endsWith('urldefense.com')) {
    // Proofpoint v3: https://urldefense.com/v3/__<url>__;...
    const m = link.match(/__(.+?)__;/);
    return m ? m[1] : null;
  }
  if (!param) return null;
  const target = url.searchParams.get(param);
  return target ? decodeURIComponent(target) : null;
}

const tool: TextToolDefinition = {
  id: 'safelink-decoder',
  name: 'Safe Link Decoder',
  category: 'HTTP & APIs',
  description: 'Get the real address behind Outlook Safe Links, Google /url redirects, Facebook l.php and Proofpoint URL Defense links. One link per line.',
  keywords: ['Outlook Safe Link / Redirect Link Decoder', 'outlook safelink decoder', 'safelinks', 'safe links', 'microsoft defender', 'redirect', 'unwrap url', 'proofpoint', 'urldefense'],
  kind: 'text',
  inputPlaceholder: 'Paste links, one per line, e.g. https://eur01.safelinks.protection.outlook.com/?url=https%3A%2F%2Fexample.com…',
  examples: [
    { label: 'Outlook Safe Link', input: 'https://eur02.safelinks.protection.outlook.com/?url=https%3A%2F%2Fexample.com%2Fpage%3Fid%3D42&data=05%7C01%7C&sdata=abc&reserved=0' },
  ],
  options: [],
  run(input) {
    const lines = input.split(/\r?\n/).filter((l) => l.trim());
    if (!lines.length) return { output: '' };
    let decoded = 0;
    const out = lines.map((l) => {
      const r = decodeSafelink(l);
      if (r) decoded++;
      return r ?? `# not a wrapped link: ${l.trim()}`;
    });
    return { output: out.join('\n'), info: `${decoded} of ${lines.length} unwrapped` };
  },
};

export default tool;
