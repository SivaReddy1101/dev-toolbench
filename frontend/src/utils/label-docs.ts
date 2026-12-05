/**
 * Command reference, "getting started" guides and simple checks for EPL2 and TSPL, matching the ZPL
 * reference in zpl.ts, so every label language has the same help in the editor.
 */
import { ZPL_DOCS, docForToken, tokenAt, type ZplCommandDoc } from './zpl';
import type { LabelLanguage } from './label-convert';

const D = (code: string, name: string, description: string, params?: string[], example?: string, previewed = true): ZplCommandDoc => ({ code, name, description, params, example, previewed });

export const EPL_DOCS: ZplCommandDoc[] = [
  D('N', 'Clear image buffer', 'Starts a new label by clearing what was drawn before. Put it before the first field of every label, or old fields print again.', [], 'N'),
  D('q', 'Label width', 'Width of the printable area in dots (203 dpi: 8 dots per mm, so 4" = 812).', ['width in dots'], 'q812'),
  D('Q', 'Label length and gap', 'Label length and the gap (or black mark) between labels, in dots.', ['label length in dots', 'gap length in dots, or B + mark height for black-mark media', 'offset (optional)'], 'Q1218,24'),
  D('R', 'Reference point', 'Moves the origin of every following field.', ['x offset in dots', 'y offset in dots'], 'R20,0'),
  D('A', 'Text', 'Prints a line of text with one of the built-in fonts.', ['x: dots from the left', 'y: dots from the top', 'rotation: 0 normal, 1 = 90°, 2 = 180°, 3 = 270°', 'font: 1 (8×12) 2 (10×16) 3 (12×20) 4 (14×24) 5 (32×48 capitals), or a–z soft font', 'horizontal multiplier 1–6, 8', 'vertical multiplier 1–9', 'N normal or R reverse (white on black)', '"DATA" in double quotes; \\" for a quote'], 'A50,40,0,4,1,1,N,"HELLO WORLD"'),
  D('B', 'Barcode', 'Prints a 1D barcode.', ['x', 'y', 'rotation 0–3', 'type: 1 Code 128 (auto), 1A/1B/1C, 1E GS1-128, 3 Code 39, 3C with check digit, 9 Code 93, E30 EAN-13, E80 EAN-8, UA0 UPC-A, 2 Interleaved 2 of 5, K Codabar', 'narrow bar width in dots', 'wide bar width in dots', 'height in dots', 'B prints the text under it, N does not', '"DATA"'], 'B50,100,0,1,3,6,120,B,"ORD-10042"'),
  D('b', '2D barcode', 'QR code (Q), Data Matrix (D), PDF417 (P), Aztec (A) or MaxiCode (M). The options depend on the type.', ['x', 'y', 'type: Q, D, P, A, M', 'QR options: m2 model 2, s1–s99 cell size, eL/eM/eQ/eH error correction', '"DATA"'], 'b450,40,Q,m2,s6,eM,"https://example.com"'),
  D('LO', 'Line (black)', 'Draws a filled black rectangle, used for lines and solid bars.', ['x', 'y', 'width in dots', 'height in dots'], 'LO20,200,772,4'),
  D('LW', 'Line (white)', 'Draws a white rectangle that erases what is under it.', ['x', 'y', 'width', 'height'], 'LW40,40,100,20'),
  D('LE', 'Line (exclusive OR)', 'Reverses what is under it: black becomes white and white becomes black.', ['x', 'y', 'width', 'height'], 'LE20,20,772,60'),
  D('LS', 'Diagonal line', 'Draws a slanted line.', ['x1', 'y1', 'thickness', 'x2', 'y2'], 'LS20,20,3,200,120', false),
  D('X', 'Box', 'Draws a rectangle outline.', ['x top-left', 'y top-left', 'line thickness', 'x bottom-right', 'y bottom-right'], 'X20,20,4,792,1198'),
  D('GW', 'Graphic write', 'Prints a bitmap sent as raw binary bytes right after the command.', ['x', 'y', 'bytes per row', 'rows', 'binary data'], 'GW50,50,10,80,…', false),
  D('GG', 'Print stored graphic', 'Prints a graphic stored on the printer with GM.', ['x', 'y', '"name"'], 'GG20,20,"LOGO"', false),
  D('GM', 'Store graphic', 'Stores a PCX image on the printer.', ['"name"', 'size in bytes', 'data'], 'GM"LOGO"2048', false),
  D('P', 'Print', 'Prints the label. Nothing comes out without it.', ['number of label sets', 'copies of each label (optional)'], 'P1'),
  D('I', 'Character set', 'Chooses the character set and code page.', ['8 = 8-bit data', 'code page (0 = DOS 437, A = Windows 1252, …)', 'country code'], 'I8,A,001', false),
  D('S', 'Speed', 'Print speed (printer dependent, 1–6).', ['speed'], 'S3', false),
  D('D', 'Density', 'Print darkness, 0–15.', ['density'], 'D10', false),
  D('O', 'Options', 'Hardware options such as cutter (C) or direct thermal (D).', ['options'], 'OD', false),
  D('ZB', 'Print from bottom', 'Prints the label upside down (starts at the bottom of the image).', [], 'ZB'),
  D('ZT', 'Print from top', 'Prints the label the normal way round (the default).', [], 'ZT'),
  D('JF', 'Enable backup', 'Feeds the label back after printing (tear-off or peel).', [], 'JF', false),
  D('JB', 'Disable backup', 'Turns the label back-feed off.', [], 'JB', false),
  D('OD', 'Direct thermal', 'Direct thermal media (no ribbon).', [], 'OD', false),
  D('U', 'Print configuration', 'Prints the printer settings.', [], 'U', false),
  D('FS', 'Store form', 'Starts storing a template (form) on the printer; FE ends it.', ['"name"'], 'FS"SHIP"', false),
  D('FE', 'End form', 'Ends a stored form.', [], 'FE', false),
  D('FR', 'Retrieve form', 'Recalls a stored form; then send its variables and P.', ['"name"'], 'FR"SHIP"', false),
  D('V', 'Variable', 'Defines a variable field in a stored form.', ['number', 'max length', 'justification', '"prompt"'], 'V00,20,N,"Name"', false),
  D('C', 'Counter', 'Defines an incrementing counter in a stored form.', ['number', 'max digits', 'justification', 'step', '"prompt"'], 'C0,6,L,+1,"Serial"', false),
  D(';', 'Comment', 'A line starting with ; is a comment and is ignored.', [], '; shipping block'),
];

export const TSPL_DOCS: ZplCommandDoc[] = [
  D('SIZE', 'Label size', 'Width and height of the label. Plain numbers are inches; add mm for millimetres.', ['width', 'height'], 'SIZE 100 mm,50 mm'),
  D('GAP', 'Gap between labels', 'The gap between labels so the printer can find the start of each one.', ['gap distance', 'offset'], 'GAP 3 mm,0 mm', false),
  D('BLINE', 'Black mark', 'For media with a black mark instead of a gap.', ['mark height', 'offset'], 'BLINE 4 mm,0 mm', false),
  D('OFFSET', 'Stop offset', 'Extra feed for peel-off or cutter.', ['distance'], 'OFFSET 0 mm', false),
  D('SPEED', 'Speed', 'Print speed in inches per second.', ['speed'], 'SPEED 4', false),
  D('DENSITY', 'Darkness', 'Print darkness, 0–15.', ['density'], 'DENSITY 8', false),
  D('DIRECTION', 'Print direction', '1 is the usual direction; 0 turns the label 180°. A second value of 1 mirrors it.', ['0 or 1', 'mirror 0 or 1 (optional)'], 'DIRECTION 1'),
  D('REFERENCE', 'Reference point', 'Moves the origin of everything that follows.', ['x in dots', 'y in dots'], 'REFERENCE 0,0'),
  D('SHIFT', 'Shift', 'Fine-tunes the vertical (and horizontal) start position.', ['[x,] y in dots'], 'SHIFT 0', false),
  D('CODEPAGE', 'Code page', 'Character encoding, e.g. 1252 or UTF-8.', ['code page'], 'CODEPAGE UTF-8', false),
  D('CLS', 'Clear buffer', 'Clears the image buffer. Put it before the first drawing command of every label.', [], 'CLS'),
  D('TEXT', 'Text', 'Prints a line of text.', ['x in dots', 'y in dots', '"font": "1"–"8" bitmap fonts, "0" or "ROMAN.TTF" scalable', 'rotation: 0, 90, 180, 270', 'x multiplier (point size for scalable fonts)', 'y multiplier (point size for scalable fonts)', 'alignment 1 left, 2 centre, 3 right (optional)', '"content"; \\["] for a quote'], 'TEXT 40,40,"3",0,1,1,"HELLO WORLD"'),
  D('BLOCK', 'Text block', 'Text wrapped inside a box; \\[L] starts a new line.', ['x', 'y', 'width', 'height', '"font"', 'rotation', 'x multiplier', 'y multiplier', 'line spacing', 'alignment 1–3', '"content"'], 'BLOCK 40,100,400,90,"0",0,12,12,0,1,"Long text that wraps"'),
  D('BARCODE', 'Barcode', 'Prints a 1D barcode.', ['x', 'y', '"type": 128, 128M, EAN128, 39, 39C, 93, EAN13, EAN8, UPCA, 25, CODA…', 'height in dots', 'human readable: 0 none, 1 left, 2 centre, 3 right', 'rotation 0/90/180/270', 'narrow bar width', 'wide bar width', '"content"'], 'BARCODE 40,120,"128",100,1,0,2,2,"ORD-10042"'),
  D('QRCODE', 'QR code', 'Prints a QR code.', ['x', 'y', 'error correction L, M, Q, H', 'cell width 1–10 dots', 'mode A auto or M manual', 'rotation', '"content"'], 'QRCODE 500,40,M,6,A,0,"https://example.com"'),
  D('DMATRIX', 'Data Matrix', 'Prints a Data Matrix 2D code.', ['x', 'y', 'width of the area', 'height of the area', '"content"'], 'DMATRIX 40,40,200,200,"IT-004211"'),
  D('PDF417', 'PDF417', 'Prints a PDF417 stacked code.', ['x', 'y', 'width', 'height', 'rotation', '"content"'], 'PDF417 40,40,400,200,0,"DATA"'),
  D('BAR', 'Filled bar', 'A solid black rectangle: lines and bars.', ['x', 'y', 'width', 'height'], 'BAR 20,200,760,4'),
  D('BOX', 'Box', 'A rectangle outline.', ['x start', 'y start', 'x end', 'y end', 'line thickness', 'corner radius (optional)'], 'BOX 20,20,780,380,4'),
  D('CIRCLE', 'Circle', 'A circle outline.', ['x', 'y', 'diameter', 'thickness'], 'CIRCLE 100,100,120,4'),
  D('ELLIPSE', 'Ellipse', 'An ellipse outline.', ['x', 'y', 'width', 'height', 'thickness'], 'ELLIPSE 100,100,200,100,3'),
  D('DIAGONAL', 'Diagonal line', 'A slanted line between two points.', ['x1', 'y1', 'x2', 'y2', 'thickness'], 'DIAGONAL 20,20,200,120,3'),
  D('REVERSE', 'Reverse area', 'Turns black to white and white to black inside a rectangle.', ['x', 'y', 'width', 'height'], 'REVERSE 20,20,300,60'),
  D('ERASE', 'Erase area', 'Clears a rectangle to white.', ['x', 'y', 'width', 'height'], 'ERASE 20,20,100,40'),
  D('BITMAP', 'Bitmap', 'Prints an image sent as raw binary bytes.', ['x', 'y', 'width in bytes', 'height in dots', 'mode 0 overwrite, 1 OR, 2 XOR', 'binary data'], 'BITMAP 40,40,10,80,0,…', false),
  D('PUTBMP', 'Stored image', 'Prints a BMP file stored on the printer.', ['x', 'y', '"file name"'], 'PUTBMP 20,20,"LOGO.BMP"', false),
  D('PRINT', 'Print', 'Prints the label. Nothing comes out without it.', ['number of sets', 'copies of each (optional)'], 'PRINT 1'),
  D('FEED', 'Feed', 'Feeds the paper forward.', ['dots'], 'FEED 100', false),
  D('HOME', 'Home', 'Feeds to the start of the next label.', [], 'HOME', false),
  D('SOUND', 'Beep', 'Makes the printer beep.', ['level 0–9', 'interval'], 'SOUND 5,200', false),
  D('SET', 'Set option', 'Turns options on or off: SET CUTTER, SET PEEL, SET TEAR…', ['option', 'value'], 'SET TEAR ON', false),
  D('DOWNLOAD', 'Store a program or file', 'Stores a program or file on the printer; EOP ends a program.', ['"file name"'], 'DOWNLOAD "LABEL.BAS"', false),
  D('EOP', 'End of program', 'Ends a program stored with DOWNLOAD.', [], 'EOP', false),
  D('REM', 'Comment', 'A comment line.', ['text'], 'REM shipping block'),
];

export function docsFor(lang: LabelLanguage): ZplCommandDoc[] {
  return lang === 'zpl' ? ZPL_DOCS : lang === 'epl' ? EPL_DOCS : TSPL_DOCS;
}

const EPL_TWO = ['LO', 'LW', 'LE', 'LS', 'ZB', 'ZT', 'JF', 'JB', 'OD', 'GW', 'GG', 'GM', 'GK', 'FS', 'FE', 'FR', 'FK', 'EI'];
const EPL_MAP = new Map(EPL_DOCS.map((d) => [d.code, d]));
const TSPL_MAP = new Map(TSPL_DOCS.map((d) => [d.code, d]));

/** The command under the caret and its help, for any of the three languages. */
export function commandAt(src: string, offset: number, lang: LabelLanguage): { code: string; doc?: ZplCommandDoc } | undefined {
  if (lang === 'zpl') {
    const t = tokenAt(src, offset);
    return t ? { code: t.code, doc: docForToken(t) } : undefined;
  }
  const lineStart = src.lastIndexOf('\n', Math.max(0, offset - 1)) + 1;
  const line = src.slice(lineStart, src.indexOf('\n', lineStart) === -1 ? undefined : src.indexOf('\n', lineStart)).trim();
  if (!line) return undefined;
  if (lang === 'tspl') {
    const code = line.match(/^[A-Za-z]+/)?.[0].toUpperCase() ?? line[0];
    return { code, doc: TSPL_MAP.get(code) };
  }
  if (line.startsWith(';')) return { code: ';', doc: EPL_MAP.get(';') };
  const two = line.slice(0, 2);
  const code = EPL_TWO.includes(two) ? two : line[0];
  return { code, doc: EPL_MAP.get(code) };
}

export interface LabelIntro {
  title: string;
  summary: string;
  sections: { heading: string; text: string }[];
  skeleton: string;
}

export const INTROS: Record<LabelLanguage, LabelIntro> = {
  zpl: {
    title: 'ZPL (Zebra Programming Language)',
    summary: 'The language of Zebra label printers and many compatible ones (Honeywell, SATO, TSC in ZPL mode). A label is plain text you can send straight to the printer.',
    sections: [
      { heading: 'A label', text: 'Every label starts with ^XA and ends with ^XZ. Everything in between describes fields. Commands start with a caret ^ (or ~ for commands that act at once) and a two-letter code.' },
      { heading: 'Fields', text: 'A field is placed with ^FO x,y (top-left corner, in dots), styled with commands such as ^A (font) or ^BC (barcode), filled with ^FD data and closed with ^FS.' },
      { heading: 'Dots', text: 'Positions and sizes are in printer dots: 8 dots per mm on a 203 dpi printer (4" = 812 dots), 12 per mm at 300 dpi. Set the print density to match your printer so the preview has the right size.' },
      { heading: 'Text', text: '^A0N,40,40 is the scalable font: N normal, R/I/B rotated, then height and width in dots. ^FB wraps text into a block. Use ^CI28 for UTF-8 text.' },
      { heading: 'Barcodes', text: '^BY sets the bar width, then ^BC (Code 128), ^B3 (Code 39), ^BE (EAN-13), ^BQ (QR) or ^BX (Data Matrix) prints one from the next ^FD.' },
      { heading: 'Printing', text: 'Send the text unchanged to the printer (a raw/“generic text” Windows printer, port 9100, or this tool’s Send button). ^PQ sets the number of copies.' },
    ],
    skeleton: '^XA\n^CI28\n^FO50,50^A0N,50,50^FDHello world^FS\n^FO50,130^BY3^BCN,100,Y,N,N^FD12345678^FS\n^FO50,300^GB700,4,4^FS\n^XZ',
  },
  epl: {
    title: 'EPL2 (Eltron Programming Language)',
    summary: 'The older Zebra/Eltron language used by desktop printers such as the LP 2844, TLP 2844 and many GK/GX models in EPL mode. One command per line.',
    sections: [
      { heading: 'A label', text: 'Start with N (clear the buffer), set the size with q (width) and Q (length, gap), add one line per field, then print with P1. Lines starting with ; are comments.' },
      { heading: 'Fields', text: 'Each line is a letter and comma-separated values: A for text, B for barcodes, b for 2D codes, LO/LW/LE for bars and X for boxes. x and y are in dots from the top-left.' },
      { heading: 'Text', text: 'A x,y,rotation,font,h-multiplier,v-multiplier,N or R,"text". Fonts 1–5 are fixed sizes (font 3 is 12×20 dots); the multipliers make them bigger.' },
      { heading: 'Barcodes', text: 'B x,y,rotation,type,narrow,wide,height,B,"data". Type 1 is Code 128, 3 is Code 39, E30 is EAN-13, UA0 is UPC-A. b x,y,Q,… prints a QR code.' },
      { heading: 'Dots', text: 'Most EPL printers are 203 dpi: 8 dots per mm, so a 4×6" label is q812 and Q1218,24.' },
      { heading: 'Printing', text: 'Send the text unchanged to the printer. Make sure each line ends with a line break, including the last P line.' },
    ],
    skeleton: 'N\nq812\nQ1218,24\nA50,50,0,4,2,2,N,"Hello world"\nB50,130,0,1,3,6,100,B,"12345678"\nLO50,300,700,4\nP1',
  },
  tspl: {
    title: 'TSPL / TSPL2 (TSC Printer Language)',
    summary: 'The language of TSC printers (TE200, TTP-244, DA210…) and many low-cost thermal printers that copy it. One command per line, written as words.',
    sections: [
      { heading: 'A label', text: 'Set SIZE and GAP, clear the buffer with CLS, add one line per field, then print with PRINT 1.' },
      { heading: 'Units', text: 'SIZE and GAP take inches, or millimetres when you add mm. Field positions are in dots: 8 dots per mm at 203 dpi, 12 at 300 dpi.' },
      { heading: 'Text', text: 'TEXT x,y,"font",rotation,x-mul,y-mul,"text". Fonts "1"–"8" are bitmap sizes; "0" (or a .TTF) is scalable and the multipliers become point sizes. BLOCK wraps text in a box.' },
      { heading: 'Barcodes', text: 'BARCODE x,y,"128",height,1,0,2,2,"data" prints Code 128 with the text under it. QRCODE x,y,M,6,A,0,"data" prints a QR code; DMATRIX a Data Matrix.' },
      { heading: 'Shapes', text: 'BAR draws a solid bar, BOX an outline (with an optional corner radius), CIRCLE and ELLIPSE round shapes, REVERSE inverts an area.' },
      { heading: 'Printing', text: 'Send the text unchanged to the printer (TSC driver “pass-through”, raw port or this tool’s Send button).' },
    ],
    skeleton: 'SIZE 100 mm,150 mm\nGAP 3 mm,0 mm\nDIRECTION 1\nCLS\nTEXT 50,50,"0",0,14,14,"Hello world"\nBARCODE 50,130,"128",100,1,0,3,3,"12345678"\nBAR 50,300,700,4\nPRINT 1',
  },
};

/** Simple structure checks for EPL and TSPL (ZPL has its own linter). */
export function lintLabelCode(src: string, lang: LabelLanguage): string[] {
  if (lang === 'zpl' || !src.trim()) return [];
  const lines = src.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith(';') && !/^REM\b/i.test(l));
  const out: string[] = [];
  if (lang === 'epl') {
    if (lines[0] !== 'N' && !lines.includes('N')) out.push('No N command: start each label with N, or fields from the previous label print again.');
    if (!lines.some((l) => /^P\d/.test(l))) out.push('No P command (e.g. P1): the printer will not print anything.');
    lines.forEach((l) => {
      if (/^[AB]\d/.test(l) && (l.split('"').length - 1) % 2) out.push(`Unclosed quote: ${l.slice(0, 40)}`);
    });
  } else {
    if (!lines.some((l) => /^SIZE\b/i.test(l))) out.push('No SIZE command: the printer uses whatever size it was last set to.');
    const firstDraw = lines.findIndex((l) => /^(TEXT|BARCODE|QRCODE|BOX|BAR|BLOCK|DMATRIX|CIRCLE|ELLIPSE|REVERSE)\b/i.test(l));
    const cls = lines.findIndex((l) => /^CLS\b/i.test(l));
    if (firstDraw >= 0 && (cls < 0 || cls > firstDraw)) out.push('No CLS before the first field: the last label’s content may print again.');
    if (!lines.some((l) => /^PRINT\b/i.test(l))) out.push('No PRINT command (e.g. PRINT 1): the printer will not print anything.');
    lines.forEach((l) => {
      if ((l.replace(/\\\["\]/g, '').split('"').length - 1) % 2) out.push(`Unclosed quote: ${l.slice(0, 40)}`);
    });
  }
  return out;
}
