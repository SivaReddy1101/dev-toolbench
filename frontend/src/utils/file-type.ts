/** Guess a file's type from its first bytes ("magic numbers"), for naming decoded Base64 files. */
const SIGS: { mime: string; ext: string; test: (b: Uint8Array) => boolean }[] = [
  { mime: 'image/png', ext: 'png', test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  { mime: 'image/jpeg', ext: 'jpg', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: 'image/gif', ext: 'gif', test: (b) => b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 },
  { mime: 'image/webp', ext: 'webp', test: (b) => b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45 },
  { mime: 'image/bmp', ext: 'bmp', test: (b) => b[0] === 0x42 && b[1] === 0x4d },
  { mime: 'image/x-icon', ext: 'ico', test: (b) => b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0 },
  { mime: 'application/pdf', ext: 'pdf', test: (b) => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 },
  { mime: 'application/zip', ext: 'zip', test: (b) => b[0] === 0x50 && b[1] === 0x4b && (b[2] === 3 || b[2] === 5) },
  { mime: 'application/gzip', ext: 'gz', test: (b) => b[0] === 0x1f && b[1] === 0x8b },
  { mime: 'audio/mpeg', ext: 'mp3', test: (b) => (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) },
  { mime: 'audio/wav', ext: 'wav', test: (b) => b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x41 },
  { mime: 'video/mp4', ext: 'mp4', test: (b) => b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70 },
  { mime: 'font/woff2', ext: 'woff2', test: (b) => b[0] === 0x77 && b[1] === 0x4f && b[2] === 0x46 && b[3] === 0x32 },
  { mime: 'font/woff', ext: 'woff', test: (b) => b[0] === 0x77 && b[1] === 0x4f && b[2] === 0x46 && b[3] === 0x46 },
  { mime: 'application/x-msdownload', ext: 'exe', test: (b) => b[0] === 0x4d && b[1] === 0x5a },
  { mime: 'application/wasm', ext: 'wasm', test: (b) => b[0] === 0 && b[1] === 0x61 && b[2] === 0x73 && b[3] === 0x6d },
  { mime: 'image/svg+xml', ext: 'svg', test: (b) => /^\s*(<\?xml[^>]*>\s*)?<svg/i.test(new TextDecoder().decode(b.subarray(0, 200))) },
];

export function sniffType(bytes: Uint8Array): { mime: string; ext: string } {
  const hit = SIGS.find((s) => bytes.length >= 4 && s.test(bytes));
  if (hit) return { mime: hit.mime, ext: hit.ext };
  // printable text?
  const sample = bytes.subarray(0, 512);
  const text = sample.every((c) => c === 9 || c === 10 || c === 13 || (c >= 32 && c !== 127) || c >= 128);
  return text ? { mime: 'text/plain', ext: 'txt' } : { mime: 'application/octet-stream', ext: 'bin' };
}

export function bytesToBase64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Decode Base64 or a data: URL. Accepts URL-safe Base64, whitespace and missing padding. */
export function base64ToBytes(input: string): { bytes: Uint8Array; mime?: string } {
  let text = input.trim();
  let mime: string | undefined;
  const m = text.match(/^data:([^;,]*)(;[^,]*)?,/);
  if (m) {
    mime = m[1] || undefined;
    text = text.slice(m[0].length);
  }
  text = text.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(text)) throw new Error('This is not Base64: only A–Z, a–z, 0–9, + / (or - _) and = are allowed.');
  text += '='.repeat((4 - (text.length % 4)) % 4);
  const bin = atob(text);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { bytes, mime };
}
