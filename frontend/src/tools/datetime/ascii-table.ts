import type { TextToolDefinition, ToolOptionValues } from '../types';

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

function describeChar(code: number): { charDisplay: string; desc: string } {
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

const asciiTableTool: TextToolDefinition = {
  id: 'ascii-table',
  name: 'ASCII Character Table',
  category: 'Date & Numbers',
  description: 'Display the ASCII character table (Dec, Hex, Oct, Bin, Char, Description) with optional search filter.',
  keywords: ['ascii table reference', 'ascii', 'table', 'character', 'hex', 'binary', 'octal', 'decimal', 'code'],
  kind: 'text',
  generatorMode: true,
  outputLabel: 'ASCII Table',
  options: [
    {
      id: 'filter',
      label: 'Filter (char, hex, dec, or description)',
      type: 'text',
      defaultValue: '',
      placeholder: 'e.g. slash, 0x41, 65, @',
    },
    {
      id: 'includeControl',
      label: 'Include control characters (0–31, 127)',
      type: 'boolean',
      defaultValue: false,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    try {
      const includeControl = Boolean(options.includeControl);
      const filterText = (String(options.filter ?? '') || input).trim().toLowerCase();

      const header = 'Dec   Hex    Oct   Bin        Char    Description';
      const separator = '--------------------------------------------------------------';
      const rows: string[] = [];

      const start = includeControl ? 0 : 32;
      const end = includeControl ? 127 : 126;

      for (let code = start; code <= end; code++) {
        if (!includeControl && (code < 32 || code === 127)) continue;

        const dec = String(code).padEnd(6);
        const hex = `0x${code.toString(16).toUpperCase().padStart(2, '0')}`.padEnd(7);
        const oct = code.toString(8).padStart(3, '0').padEnd(6);
        const bin = code.toString(2).padStart(8, '0').padEnd(11);
        const { charDisplay, desc } = describeChar(code);

        const line = `${dec}${hex}${oct}${bin}${charDisplay.padEnd(8)}${desc}`;
        if (!filterText || line.toLowerCase().includes(filterText)) {
          rows.push(line);
        }
      }

      if (rows.length === 0) {
        return {
          output: 'No ASCII characters matched your filter.',
          info: '0 matches',
        };
      }

      return {
        output: [header, separator, ...rows].join('\n'),
        info: `${rows.length} character${rows.length === 1 ? '' : 's'}`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to build ASCII table.',
      };
    }
  },
};

export default asciiTableTool;
