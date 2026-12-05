import type { CustomToolDefinition } from '../types';
import { CODE_TO_ENTITY } from '../../data/html-entity-names';
import { SYMBOL_NAME } from '../../data/symbols';

const CONTROL_DESCRIPTIONS: Record<number, string> = {
  0: 'NUL (Null)',
  1: 'SOH (Start of Heading)',
  2: 'STX (Start of Text)',
  3: 'ETX (End of Text)',
  4: 'EOT (End of Transmission)',
  5: 'ENQ (Enquiry)',
  6: 'ACK (Acknowledge)',
  7: 'BEL (Bell)',
  8: 'BS (Backspace)',
  9: 'TAB (Horizontal Tab)',
  10: 'LF (Line Feed)',
  11: 'VT (Vertical Tab)',
  12: 'FF (Form Feed)',
  13: 'CR (Carriage Return)',
  14: 'SO (Shift Out)',
  15: 'SI (Shift In)',
  16: 'DLE (Data Link Escape)',
  17: 'DC1 (Device Control 1)',
  18: 'DC2 (Device Control 2)',
  19: 'DC3 (Device Control 3)',
  20: 'DC4 (Device Control 4)',
  21: 'NAK (Negative Acknowledge)',
  22: 'SYN (Synchronous Idle)',
  23: 'ETB (End of Trans. Block)',
  24: 'CAN (Cancel)',
  25: 'EM (End of Medium)',
  26: 'SUB (Substitute)',
  27: 'ESC (Escape)',
  28: 'FS (File Separator)',
  29: 'GS (Group Separator)',
  30: 'RS (Record Separator)',
  31: 'US (Unit Separator)',
  127: 'DEL (Delete)',
};

const PRINTABLE_DESCRIPTIONS: Record<number, string> = {
  32: 'Space',
  33: 'Exclamation mark',
  34: 'Double quote',
  35: 'Number sign / Hash',
  36: 'Dollar sign',
  37: 'Percent sign',
  38: 'Ampersand',
  39: 'Single quote / Apostrophe',
  40: 'Left parenthesis',
  41: 'Right parenthesis',
  42: 'Asterisk',
  43: 'Plus sign',
  44: 'Comma',
  45: 'Hyphen / Minus',
  46: 'Period / Dot',
  47: 'Forward slash',
  58: 'Colon',
  59: 'Semicolon',
  60: 'Less-than sign',
  61: 'Equals sign',
  62: 'Greater-than sign',
  63: 'Question mark',
  64: 'At sign',
  91: 'Left square bracket',
  92: 'Backslash',
  93: 'Right square bracket',
  94: 'Caret / Circumflex',
  95: 'Underscore',
  96: 'Grave accent / Backtick',
  123: 'Left curly brace',
  124: 'Vertical bar / Pipe',
  125: 'Right curly brace',
  126: 'Tilde',
};

export function describeChar(code: number): { charDisplay: string; desc: string } {
  if (code in CONTROL_DESCRIPTIONS) {
    return { charDisplay: '<ctrl>', desc: CONTROL_DESCRIPTIONS[code] };
  }
  if (code === 32) {
    return { charDisplay: "' '", desc: 'Space' };
  }
  const ch = String.fromCharCode(code);
  if (code >= 48 && code <= 57) {
    return { charDisplay: ch, desc: `Digit ${ch}` };
  }
  if (code >= 65 && code <= 90) {
    return { charDisplay: ch, desc: `Uppercase ${ch}` };
  }
  if (code >= 97 && code <= 122) {
    return { charDisplay: ch, desc: `Lowercase ${ch}` };
  }
  return {
    charDisplay: ch,
    desc: PRINTABLE_DESCRIPTIONS[code] ?? 'Symbol',
  };
}

/** Windows-1252 bytes 0x80–0x9F (where it differs from ISO-8859-1). Empty = unused. */
const CP1252 = ['€', '', '‚', 'ƒ', '„', '…', '†', '‡', 'ˆ', '‰', 'Š', '‹', 'Œ', '', 'Ž', '', '', '‘', '’', '“', '”', '•', '–', '—', '˜', '™', 'š', '›', 'œ', '', 'ž', 'Ÿ'];

const ESCAPES: Record<number, string> = { 0: '\\0', 7: '\\a', 8: '\\b', 9: '\\t', 10: '\\n', 11: '\\v', 12: '\\f', 13: '\\r', 27: '\\e', 34: '\\"', 39: "\\'", 92: '\\\\' };

const ACCENTS: Record<string, string> = { acute: 'acute', grave: 'grave', circ: 'circumflex', uml: 'diaeresis', tilde: 'tilde', ring: 'ring', cedil: 'cedilla', slash: 'stroke' };

function nameFromEntity(ch: string): string | undefined {
  const name = CODE_TO_ENTITY.get(ch.codePointAt(0)!);
  if (!name) return undefined;
  const m = name.match(/^([A-Za-z])(acute|grave|circ|uml|tilde|ring|cedil|slash)$/);
  if (m) return `${m[1] === m[1].toUpperCase() ? 'Capital' : 'Small'} ${m[1].toUpperCase()} with ${ACCENTS[m[2]]}`;
  return undefined;
}

export type AsciiCharset = 'cp1252' | 'latin1';

export interface AsciiRow {
  code: number;
  hex: string;
  oct: string;
  bin: string;
  ch: string;
  display: string;
  desc: string;
  html: string;
  escape: string;
  /** How to type it: Ctrl+key for control codes, Alt code on Windows for 128–255. */
  keys: string;
  group: 'control' | 'printable' | 'extended';
}

export function asciiRow(code: number, charset: AsciiCharset = 'cp1252'): AsciiRow {
  let ch = String.fromCharCode(code);
  if (code >= 0x80 && code <= 0x9f) ch = charset === 'cp1252' ? CP1252[code - 0x80] : '';
  const group = code < 32 || code === 127 || (code >= 128 && code < 160 && !ch) ? 'control' : code < 128 ? 'printable' : 'extended';
  let desc: string;
  let display: string;
  if (code < 128) ({ charDisplay: display, desc } = describeChar(code));
  else if (!ch) {
    display = '';
    desc = charset === 'cp1252' ? 'Not used in Windows-1252' : 'C1 control character';
  } else {
    display = code === 160 ? '(nbsp)' : code === 173 ? '(soft -)' : ch;
    desc = SYMBOL_NAME.get(ch) ?? nameFromEntity(ch) ?? (CODE_TO_ENTITY.get(ch.codePointAt(0)!) ?? 'Character');
  }
  const cp = ch ? ch.codePointAt(0)! : code;
  const entity = ch ? CODE_TO_ENTITY.get(cp) : undefined;
  return {
    code,
    hex: `0x${code.toString(16).toUpperCase().padStart(2, '0')}`,
    oct: code.toString(8).padStart(3, '0'),
    bin: code.toString(2).padStart(8, '0'),
    ch,
    display,
    desc,
    html: !ch || (code < 32 && code !== 9 && code !== 10) ? '' : entity ? `&${entity};` : `&#${cp};`,
    escape: ESCAPES[code] ?? (code < 32 || code === 127 ? `\\x${code.toString(16).padStart(2, '0')}` : cp > 127 ? `\\u${cp.toString(16).toUpperCase().padStart(4, '0')}` : ''),
    keys: code < 32 ? `Ctrl+${String.fromCharCode(code + 64)}` : code >= 128 && ch && charset === 'cp1252' ? `Alt+0${code}` : '',
    group,
  };
}

export function asciiRows(charset: AsciiCharset = 'cp1252'): AsciiRow[] {
  return Array.from({ length: 256 }, (_, i) => asciiRow(i, charset));
}

const asciiTableTool: CustomToolDefinition = {
  id: 'ascii-table',
  name: 'ASCII Table',
  category: 'Characters & Symbols',
  description:
    'All 256 codes: control characters, printable ASCII and the extended 128–255 set (Windows-1252 or Latin-1), with decimal, hex, octal, binary, HTML code, escape sequence, Ctrl key and Windows Alt code. Search and click to copy.',
  keywords: ['ASCII Table (0–255, with Extended Characters)', 'ascii table', 'ascii code', 'extended ascii', 'character codes', 'alt codes', 'windows-1252', 'latin-1', 'control characters', 'hex', 'binary', 'octal', 'decimal'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/AsciiTableView'),
};

export default asciiTableTool;
