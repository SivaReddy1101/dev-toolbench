import type { TextToolDefinition, ToolOptionValues } from '../types';

function detectHexBom(hex: string): string | null {
  const upper = hex.toUpperCase();
  if (upper.startsWith('0000FEFF')) return 'UTF-32 BE (00 00 FE FF)';
  if (upper.startsWith('FFFE0000')) return 'UTF-32 LE (FF FE 00 00)';
  if (upper.startsWith('EFBBBF')) return 'UTF-8 (EF BB BF)';
  if (upper.startsWith('FEFF')) return 'UTF-16 BE (FE FF)';
  if (upper.startsWith('FFFE')) return 'UTF-16 LE (FF FE)';
  return null;
}

function detectLineEndings(text: string): string {
  const crlfMatches = text.match(/\r\n/g)?.length ?? 0;
  const withoutCrlf = text.replace(/\r\n/g, '');
  const lfMatches = withoutCrlf.match(/\n/g)?.length ?? 0;
  const crMatches = withoutCrlf.match(/\r/g)?.length ?? 0;

  const kinds: string[] = [];
  if (crlfMatches > 0) kinds.push(`CRLF (${crlfMatches})`);
  if (lfMatches > 0) kinds.push(`LF (${lfMatches})`);
  if (crMatches > 0) kinds.push(`CR (${crMatches})`);

  return kinds.length > 0 ? kinds.join(', ') : 'None';
}

function analyzeInput(input: string, mode: 'auto' | 'text' | 'hex'): string {
  const cleanedHex = input.replace(/\s+/g, '');
  const looksLikeHex =
    cleanedHex.length >= 4 &&
    cleanedHex.length % 2 === 0 &&
    /^[0-9a-fA-F]+$/.test(cleanedHex);

  const treatAsHex = mode === 'hex' || (mode === 'auto' && looksLikeHex);

  if (treatAsHex) {
    if (cleanedHex.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(cleanedHex)) {
      throw new Error('Input is not valid hexadecimal bytes.');
    }

    const bom = detectHexBom(cleanedHex) ?? 'None';
    const byteCount = cleanedHex.length / 2;
    const bytes = new Uint8Array(byteCount);
    for (let i = 0; i < byteCount; i++) {
      bytes[i] = parseInt(cleanedHex.slice(i * 2, i * 2 + 2), 16);
    }

    let asciiBytes = 0;
    for (let i = 0; i < bytes.length; i++) {
      if (bytes[i] <= 0x7f) asciiBytes++;
    }

    const decoded = new TextDecoder('utf-8', { fatal: false }).decode(bytes);

    return [
      `Mode: Hex bytes`,
      `BOM: ${bom}`,
      `Total bytes: ${byteCount}`,
      `ASCII bytes (<= 0x7F): ${asciiBytes}`,
      `Non-ASCII bytes (> 0x7F): ${byteCount - asciiBytes}`,
      `Line endings (UTF-8 view): ${detectLineEndings(decoded)}`,
    ].join('\n');
  }

  const hasTextBom = input.startsWith('\uFEFF');
  const bomLabel = hasTextBom ? 'Present (U+FEFF / UTF-8 or UTF-16 BOM)' : 'None';
  const codePoints = Array.from(input);
  let asciiCount = 0;
  let nonAsciiCount = 0;
  for (const ch of codePoints) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp <= 0x7f) asciiCount++;
    else nonAsciiCount++;
  }
  const utf8Bytes = new TextEncoder().encode(input).length;

  return [
    `Mode: Text`,
    `BOM: ${bomLabel}`,
    `Characters (code points): ${codePoints.length}`,
    `UTF-16 code units: ${input.length}`,
    `UTF-8 byte length: ${utf8Bytes}`,
    `ASCII chars: ${asciiCount}`,
    `Non-ASCII chars: ${nonAsciiCount}`,
    `Line endings: ${detectLineEndings(input)}`,
  ].join('\n');
}

const bomDetectorTool: TextToolDefinition = {
  id: 'bom-detector',
  name: 'File Encoding & BOM Detector',
  category: 'Encoding & Decoding',
  description:
    'Inspect text or hex bytes for BOM markers (UTF-8, UTF-16 LE/BE, UTF-32) and encoding stats.',
  keywords: ['Detect File Encoding & BOM', 'bom & encoding inspector', 'bom', 'utf8', 'utf16', 'utf32', 'encoding', 'ascii', 'line endings'],
  kind: 'text',
  resultView: { kind: 'fields' },
  allowSwap: false,
  inputPlaceholder: 'Paste text or hex bytes (e.g. EF BB BF 48 69)...',
  options: [
    {
      id: 'inputMode',
      label: 'Input Mode',
      type: 'select',
      defaultValue: 'auto',
      choices: [
        { value: 'auto', label: 'Auto-detect' },
        { value: 'text', label: 'Text' },
        { value: 'hex', label: 'Hex Bytes' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const mode =
      options.inputMode === 'text' || options.inputMode === 'hex'
        ? options.inputMode
        : 'auto';

    try {
      const output = analyzeInput(input, mode);
      return { output };
    } catch {
      return {
        output: '',
        error: 'Hex mode requires an even number of valid hexadecimal characters.',
      };
    }
  },
};

export default bomDetectorTool;
