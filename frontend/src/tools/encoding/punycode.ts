import type { TextToolDefinition, ToolOptionValues } from '../types';

// RFC 3492 Punycode
const BASE = 36, TMIN = 1, TMAX = 26, SKEW = 38, DAMP = 700, INITIAL_BIAS = 72, INITIAL_N = 128;

function adapt(delta: number, numPoints: number, first: boolean): number {
  delta = first ? Math.floor(delta / DAMP) : delta >> 1;
  delta += Math.floor(delta / numPoints);
  let k = 0;
  while (delta > ((BASE - TMIN) * TMAX) >> 1) {
    delta = Math.floor(delta / (BASE - TMIN));
    k += BASE;
  }
  return k + Math.floor(((BASE - TMIN + 1) * delta) / (delta + SKEW));
}

const digit = (d: number) => String.fromCharCode(d + 22 + 75 * (d < 26 ? 1 : 0));

export function punyEncode(input: string): string {
  const cps = [...input].map((c) => c.codePointAt(0)!);
  let out = cps.filter((c) => c < 128).map((c) => String.fromCharCode(c)).join('');
  const b = out.length;
  let h = b;
  if (b) out += '-';
  let n = INITIAL_N, delta = 0, bias = INITIAL_BIAS;
  while (h < cps.length) {
    const m = Math.min(...cps.filter((c) => c >= n));
    delta += (m - n) * (h + 1);
    n = m;
    for (const c of cps) {
      if (c < n) delta++;
      if (c === n) {
        let q = delta;
        for (let k = BASE; ; k += BASE) {
          const t = k <= bias ? TMIN : k >= bias + TMAX ? TMAX : k - bias;
          if (q < t) break;
          out += digit(t + ((q - t) % (BASE - t)));
          q = Math.floor((q - t) / (BASE - t));
        }
        out += digit(q);
        bias = adapt(delta, h + 1, h === b);
        delta = 0;
        h++;
      }
    }
    delta++;
    n++;
  }
  return out;
}

export function punyDecode(input: string): string {
  const out: number[] = [];
  const basic = input.lastIndexOf('-');
  for (let j = 0; j < Math.max(basic, 0); j++) out.push(input.charCodeAt(j));
  let n = INITIAL_N, bias = INITIAL_BIAS, i = 0;
  for (let idx = basic > 0 ? basic + 1 : 0; idx < input.length; ) {
    const oldi = i;
    for (let w = 1, k = BASE; ; k += BASE) {
      if (idx >= input.length) throw new Error('Punycode ended too early.');
      const c = input.charCodeAt(idx++);
      const d = c - 48 < 10 ? c - 22 : c - 65 < 26 ? c - 65 : c - 97 < 26 ? c - 97 : BASE;
      if (d >= BASE) throw new Error(`Invalid Punycode character "${input[idx - 1]}".`);
      i += d * w;
      const t = k <= bias ? TMIN : k >= bias + TMAX ? TMAX : k - bias;
      if (d < t) break;
      w *= BASE - t;
    }
    bias = adapt(i - oldi, out.length + 1, oldi === 0);
    n += Math.floor(i / (out.length + 1));
    i %= out.length + 1;
    out.splice(i++, 0, n);
  }
  return String.fromCodePoint(...out);
}

export function toAscii(domain: string): string {
  return domain
    .split('.')
    .map((l) => (/[^\x00-\x7f]/.test(l) ? 'xn--' + punyEncode(l.toLowerCase()) : l))
    .join('.');
}

export function toUnicode(domain: string): string {
  return domain
    .split('.')
    .map((l) => (l.toLowerCase().startsWith('xn--') ? punyDecode(l.slice(4)) : l))
    .join('.');
}

const tool: TextToolDefinition = {
  id: 'punycode',
  name: 'Punycode Converter',
  category: 'Encoding & Decoding',
  description: 'Convert international domain names (münchen.de, 例え.jp) to their xn-- ASCII form and back. One per line.',
  keywords: ['International Domain Names (Punycode)', 'punycode / idn converter', 'punycode', 'idn', 'domain', 'xn--', 'unicode', 'international', 'dns'],
  kind: 'text',
  inputMode: 'compact',
  inputPlaceholder: 'münchen.de\nxn--bcher-kva.example',
  options: [],
  run(input: string, _options: ToolOptionValues) {
    const lines = input.split(/\r?\n/).filter((l) => l.trim());
    if (!lines.length) return { output: '' };
    try {
      return {
        output: lines
          .map((l) => {
            const t = l.trim();
            return /xn--/i.test(t) ? `${t}  →  ${toUnicode(t)}` : `${t}  →  ${toAscii(t)}`;
          })
          .join('\n'),
      };
    } catch (e) {
      return { output: '', error: (e as Error).message };
    }
  },
};

export default tool;
