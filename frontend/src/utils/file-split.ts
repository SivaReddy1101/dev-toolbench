/** Split a file by lines, by size, or into N equal parts; and join parts back. Pure functions for testing. */

export interface Part {
  name: string;
  bytes: Uint8Array;
}

function partName(file: string, index: number, total: number): string {
  const dot = file.lastIndexOf('.');
  const base = dot > 0 ? file.slice(0, dot) : file;
  const ext = dot > 0 ? file.slice(dot) : '';
  const n = String(index + 1).padStart(String(total).length, '0');
  return `${base}.part${n}${ext}`;
}

/** Split text into parts of `linesPerPart` lines. With keepHeader, the first line is repeated in each part (CSV). */
export function splitByLines(fileName: string, text: string, linesPerPart: number, keepHeader: boolean): Part[] {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  if (lines.length && lines[lines.length - 1] === '') lines.pop();
  const header = keepHeader ? lines.shift() : undefined;
  const per = Math.max(1, Math.floor(linesPerPart));
  const chunks: string[][] = [];
  for (let i = 0; i < lines.length; i += per) chunks.push(lines.slice(i, i + per));
  if (!chunks.length) chunks.push([]);
  const enc = new TextEncoder();
  return chunks.map((c, i) => ({
    name: partName(fileName, i, chunks.length),
    bytes: enc.encode((header !== undefined ? [header, ...c] : c).join(eol) + eol),
  }));
}

/** Split raw bytes into parts of at most `size` bytes. */
export function splitBySize(fileName: string, bytes: Uint8Array, size: number): Part[] {
  const per = Math.max(1, Math.floor(size));
  const total = Math.max(1, Math.ceil(bytes.length / per));
  return Array.from({ length: total }, (_, i) => ({ name: partName(fileName, i, total), bytes: bytes.subarray(i * per, (i + 1) * per) }));
}

/** Split into `count` nearly equal parts (by bytes). */
export function splitIntoCount(fileName: string, bytes: Uint8Array, count: number): Part[] {
  return splitBySize(fileName, bytes, Math.ceil(bytes.length / Math.max(1, Math.floor(count))) || 1);
}

/** Join parts in natural name order (part2 before part10). */
export function joinParts(parts: Part[]): Uint8Array {
  const sorted = [...parts].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  const out = new Uint8Array(sorted.reduce((n, p) => n + p.bytes.length, 0));
  let at = 0;
  for (const p of sorted) {
    out.set(p.bytes, at);
    at += p.bytes.length;
  }
  return out;
}
