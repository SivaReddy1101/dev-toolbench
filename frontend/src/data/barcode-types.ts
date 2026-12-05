/** Barcode symbologies offered by the Barcode Maker (all drawn offline by bwip-js), with fact sheets. */

export type BarcodeKind = 'Linear' | '2D matrix' | 'Stacked' | 'Postal' | 'Composite';

export interface BarcodeType {
  /** bwip-js encoder id */
  id: string;
  name: string;
  group: 'Common' | 'Retail & GS1' | 'Industrial & logistics' | '2D codes' | 'Healthcare' | 'Postal';
  kind: BarcodeKind;
  sample: string;
  dataAllowed: string;
  createdIn?: string;
  createdBy?: string;
  createdAt?: string;
  specifiedBy?: string;
  errorCorrection: string;
  gs1?: boolean;
  popularity: 'Very high' | 'High' | 'Medium' | 'Low';
  usedFor: string;
  /** ZPL command that prints this symbology, if any */
  zpl?: (data: string, height: number, text: boolean) => string;
}

const yn = (b: boolean) => (b ? 'Y' : 'N');

export const BARCODE_TYPES: BarcodeType[] = [
  // ── Common ──
  {
    id: 'code128', name: 'Code 128', group: 'Common', kind: 'Linear', sample: '123456789012',
    dataAllowed: 'Any ASCII text (128 characters)', createdIn: '1981', createdBy: 'Ted Williams', createdAt: 'Computer Identics Corp. (USA)',
    specifiedBy: 'ISO/IEC 15417', errorCorrection: 'One check digit (mod 103)', gs1: true, popularity: 'Very high',
    usedFor: 'Shipping labels, SKUs, internal IDs, anything alphanumeric',
    zpl: (d, h, t) => `^BCN,${h},${yn(t)},N,N^FD${d}^FS`,
  },
  {
    id: 'qrcode', name: 'QR Code', group: 'Common', kind: '2D matrix', sample: 'https://example.com',
    dataAllowed: 'Any text or bytes; numeric, alphanumeric and Kanji modes', createdIn: '1994', createdBy: 'Masahiro Hara', createdAt: 'Denso Wave (Japan)',
    specifiedBy: 'ISO/IEC 18004', errorCorrection: 'Reed–Solomon, levels L 7%, M 15%, Q 25%, H 30%', gs1: true, popularity: 'Very high',
    usedFor: 'Links, Wi-Fi details, payments, tickets',
    zpl: (d) => `^BQN,2,5^FDQA,${d}^FS`,
  },
  {
    id: 'code39', name: 'Code 39', group: 'Common', kind: 'Linear', sample: 'CODE39',
    dataAllowed: 'A–Z, 0–9, space and - . $ / + %', createdIn: '1974', createdBy: 'David Allais and Ray Stevens', createdAt: 'Intermec (USA)',
    specifiedBy: 'ISO/IEC 16388', errorCorrection: 'None (optional mod 43 check digit)', popularity: 'High',
    usedFor: 'Automotive and defence (LOGMARS), ID badges, inventory',
    zpl: (d, h, t) => `^B3N,N,${h},${yn(t)},N^FD${d}^FS`,
  },
  {
    id: 'datamatrix', name: 'Data Matrix', group: 'Common', kind: '2D matrix', sample: 'Data Matrix',
    dataAllowed: 'Any text or bytes', createdIn: '1987', createdAt: 'International Data Matrix (USA)',
    specifiedBy: 'ISO/IEC 16022', errorCorrection: 'Reed–Solomon (ECC 200)', gs1: true, popularity: 'High',
    usedFor: 'Small parts marking, electronics, pharmaceuticals, postage',
    zpl: (d) => `^BXN,6,200^FD${d}^FS`,
  },
  {
    id: 'pdf417', name: 'PDF417', group: 'Common', kind: 'Stacked', sample: 'PDF417 sample',
    dataAllowed: 'Any text or bytes (up to about 1.1 KB)', createdIn: '1991', createdBy: 'Ynjiun P. Wang', createdAt: 'Symbol Technologies (USA)',
    specifiedBy: 'ISO/IEC 15438', errorCorrection: 'Reed–Solomon, levels 0–8', popularity: 'High',
    usedFor: 'Driving licences and ID cards, boarding passes, transport documents',
    zpl: (d) => `^B7N,8,5,6^FD${d}^FS`,
  },
  // ── Retail & GS1 ──
  {
    id: 'ean13', name: 'EAN-13', group: 'Retail & GS1', kind: 'Linear', sample: '590123412345',
    dataAllowed: '12 digits (the 13th, a check digit, is added)', createdIn: '1976', createdAt: 'EAN association (now GS1), based on UPC',
    specifiedBy: 'ISO/IEC 15420', errorCorrection: 'One check digit (mod 10)', gs1: true, popularity: 'Very high',
    usedFor: 'Retail products worldwide outside North America',
    zpl: (d, h, t) => `^BEN,${h},${yn(t)},N^FD${d}^FS`,
  },
  {
    id: 'ean8', name: 'EAN-8', group: 'Retail & GS1', kind: 'Linear', sample: '9638507',
    dataAllowed: '7 digits (plus check digit)', createdAt: 'EAN association (now GS1)',
    specifiedBy: 'ISO/IEC 15420', errorCorrection: 'One check digit (mod 10)', gs1: true, popularity: 'High',
    usedFor: 'Small retail packs where EAN-13 does not fit',
    zpl: (d, h, t) => `^B8N,${h},${yn(t)},N^FD${d}^FS`,
  },
  {
    id: 'upca', name: 'UPC-A', group: 'Retail & GS1', kind: 'Linear', sample: '03600029145',
    dataAllowed: '11 digits (plus check digit)', createdIn: '1973', createdBy: 'George Laurer', createdAt: 'IBM (USA)',
    specifiedBy: 'ISO/IEC 15420', errorCorrection: 'One check digit (mod 10)', gs1: true, popularity: 'Very high',
    usedFor: 'Retail products in the USA and Canada',
    zpl: (d, h, t) => `^BUN,${h},${yn(t)},N,Y^FD${d}^FS`,
  },
  {
    id: 'upce', name: 'UPC-E', group: 'Retail & GS1', kind: 'Linear', sample: '0123456',
    dataAllowed: '6–7 digits (zero-suppressed UPC-A)', createdAt: 'Uniform Code Council (USA)',
    specifiedBy: 'ISO/IEC 15420', errorCorrection: 'One check digit (mod 10)', gs1: true, popularity: 'Medium',
    usedFor: 'Small retail items such as cans and cosmetics',
    zpl: (d, h, t) => `^B9N,${h},${yn(t)},N,Y^FD${d}^FS`,
  },
  {
    id: 'isbn', name: 'ISBN (Bookland EAN)', group: 'Retail & GS1', kind: 'Linear', sample: '978-1-56581-231-4',
    dataAllowed: 'ISBN-13 with hyphens', specifiedBy: 'ISO 2108', errorCorrection: 'One check digit', gs1: true, popularity: 'Medium',
    usedFor: 'Books',
  },
  {
    id: 'gs1-128', name: 'GS1-128 (UCC/EAN-128)', group: 'Retail & GS1', kind: 'Linear', sample: '(01)09521234543213(3103)000123',
    dataAllowed: 'GS1 Application Identifiers in brackets, e.g. (01)GTIN(17)expiry', createdAt: 'GS1',
    specifiedBy: 'GS1 General Specifications, ISO/IEC 15417', errorCorrection: 'One check digit (mod 103)', gs1: true, popularity: 'High',
    usedFor: 'Pallet and carton labels with batch, expiry and weight',
  },
  {
    id: 'sscc18', name: 'SSCC-18 / NVE-18', group: 'Retail & GS1', kind: 'Linear', sample: '(00)030012345678901238',
    dataAllowed: '(00) followed by 18 digits including the check digit', createdAt: 'GS1',
    specifiedBy: 'GS1 General Specifications', errorCorrection: 'One check digit (mod 10) + mod 103', gs1: true, popularity: 'High',
    usedFor: 'Serial shipping container codes on logistics labels',
  },
  {
    id: 'itf14', name: 'ITF-14', group: 'Retail & GS1', kind: 'Linear', sample: '0460012345678',
    dataAllowed: '13 digits (plus check digit)', createdAt: 'GS1',
    specifiedBy: 'GS1 General Specifications', errorCorrection: 'One check digit (mod 10)', gs1: true, popularity: 'High',
    usedFor: 'Outer cartons of retail goods',
  },
  {
    id: 'gs1datamatrix', name: 'GS1 DataMatrix', group: 'Retail & GS1', kind: '2D matrix', sample: '(01)09521234543213(17)261231',
    dataAllowed: 'GS1 Application Identifiers in brackets', createdAt: 'GS1', specifiedBy: 'ISO/IEC 16022 + GS1',
    errorCorrection: 'Reed–Solomon', gs1: true, popularity: 'Medium',
    usedFor: 'Healthcare and pharma serialisation',
  },
  {
    id: 'gs1qrcode', name: 'GS1 QR Code', group: 'Retail & GS1', kind: '2D matrix', sample: '(01)09521234543213(8200)http://example.com',
    dataAllowed: 'GS1 Application Identifiers in brackets', createdAt: 'GS1', specifiedBy: 'ISO/IEC 18004 + GS1',
    errorCorrection: 'Reed–Solomon', gs1: true, popularity: 'Medium',
    usedFor: 'Product links that also carry the GTIN',
  },
  {
    id: 'ean13composite', name: 'EAN-13 Composite', group: 'Retail & GS1', kind: 'Composite', sample: '2112345678900|(99)1234-abcd',
    dataAllowed: 'EAN-13 | GS1 data for the 2D part', createdAt: 'GS1', specifiedBy: 'ISO/IEC 24723',
    errorCorrection: 'Check digit + Reed–Solomon', gs1: true, popularity: 'Low',
    usedFor: 'Fresh produce and variable-measure items',
  },
  // ── Industrial & logistics ──
  {
    id: 'code39ext', name: 'Code 39 Extended', group: 'Industrial & logistics', kind: 'Linear', sample: 'Code39 ext',
    dataAllowed: 'Full ASCII (lowercase and symbols use two characters each)', createdAt: 'Intermec (USA)',
    specifiedBy: 'ISO/IEC 16388', errorCorrection: 'None (optional mod 43)', popularity: 'Medium',
    usedFor: 'Code 39 systems that need lowercase or punctuation',
  },
  {
    id: 'code93', name: 'Code 93', group: 'Industrial & logistics', kind: 'Linear', sample: 'CODE93',
    dataAllowed: 'A–Z, 0–9, space, - . $ / + % (full ASCII in extended mode)', createdIn: '1982', createdAt: 'Intermec (USA)',
    specifiedBy: 'AIM USS-93', errorCorrection: 'Two check digits (C and K)', popularity: 'Medium',
    usedFor: 'Canada Post, shorter alternative to Code 39',
    zpl: (d, h, t) => `^BAN,${h},${yn(t)},N,N^FD${d}^FS`,
  },
  {
    id: 'interleaved2of5', name: 'Interleaved 2 of 5', group: 'Industrial & logistics', kind: 'Linear', sample: '0123456789',
    dataAllowed: 'Digits, even count (a leading 0 is added if odd)', createdIn: '1972', createdBy: 'David Allais', createdAt: 'Intermec (USA)',
    specifiedBy: 'ISO/IEC 16390', errorCorrection: 'None (optional mod 10)', popularity: 'High',
    usedFor: 'Cartons, warehouse and distribution',
    zpl: (d, h, t) => `^B2N,${h},${yn(t)},N,N^FD${d}^FS`,
  },
  {
    id: 'industrial2of5', name: 'Industrial 2 of 5', group: 'Industrial & logistics', kind: 'Linear', sample: '0123456789',
    dataAllowed: 'Digits', createdIn: '1960s', createdAt: 'Identicon Corp. (USA)', errorCorrection: 'None', popularity: 'Low',
    usedFor: 'Older warehouse and photo-finishing systems',
  },
  {
    id: 'matrix2of5', name: 'Matrix 2 of 5', group: 'Industrial & logistics', kind: 'Linear', sample: '0123456789',
    dataAllowed: 'Digits', errorCorrection: 'None', popularity: 'Low',
    usedFor: 'Warehouse sorting, airline tickets',
  },
  {
    id: 'iata2of5', name: 'IATA 2 of 5', group: 'Industrial & logistics', kind: 'Linear', sample: '0123456789',
    dataAllowed: 'Digits', createdAt: 'International Air Transport Association', errorCorrection: 'None (optional mod 10)', popularity: 'Low',
    usedFor: 'Air cargo labels',
  },
  {
    id: 'rationalizedCodabar', name: 'Codabar', group: 'Industrial & logistics', kind: 'Linear', sample: 'A123456B',
    dataAllowed: '0–9 and - $ : / . +, with start/stop letters A–D', createdIn: '1972', createdAt: 'Monarch Marking Systems (USA)',
    specifiedBy: 'AIM BC3', errorCorrection: 'None', popularity: 'Medium',
    usedFor: 'Libraries, blood banks, FedEx airbills',
    zpl: (d, h, t) => `^BKN,N,${h},${yn(t)},N,${d[0] ?? 'A'},${d[d.length - 1] ?? 'B'}^FD${d.slice(1, -1)}^FS`,
  },
  {
    id: 'code11', name: 'Code 11', group: 'Industrial & logistics', kind: 'Linear', sample: '0123452',
    dataAllowed: 'Digits and -', createdIn: '1977', createdAt: 'Intermec (USA)', errorCorrection: 'One or two check digits', popularity: 'Low',
    usedFor: 'Telecommunications equipment',
    zpl: (d, h, t) => `^B1N,N,${h},${yn(t)},N^FD${d}^FS`,
  },
  {
    id: 'msi', name: 'MSI (Modified Plessey)', group: 'Industrial & logistics', kind: 'Linear', sample: '0123456789',
    dataAllowed: 'Digits', createdAt: 'MSI Data Corporation (USA)', errorCorrection: 'Optional mod 10 / mod 11', popularity: 'Low',
    usedFor: 'Supermarket shelf labels, inventory',
    zpl: (d, h, t) => `^BMN,B,${h},${yn(t)},N^FD${d}^FS`,
  },
  {
    id: 'telepen', name: 'Telepen', group: 'Industrial & logistics', kind: 'Linear', sample: 'Telepen',
    dataAllowed: 'Full ASCII', createdIn: '1972', createdAt: 'SB Electronic Systems (UK)', errorCorrection: 'One check digit (mod 127)', popularity: 'Low',
    usedFor: 'UK libraries and universities',
  },
  {
    id: 'telepennumeric', name: 'Telepen Numeric', group: 'Industrial & logistics', kind: 'Linear', sample: '01234567',
    dataAllowed: 'Digits (even count)', createdAt: 'SB Electronic Systems (UK)', errorCorrection: 'One check digit', popularity: 'Low',
    usedFor: 'Numeric Telepen systems',
  },
  {
    id: 'code16k', name: 'Code 16K', group: 'Industrial & logistics', kind: 'Stacked', sample: 'Code 16K',
    dataAllowed: 'Full ASCII', createdIn: '1988', createdBy: 'Ted Williams', createdAt: 'Laserlight Systems (USA)',
    errorCorrection: 'Two check characters', popularity: 'Low', usedFor: 'Small items that need Code 128-style data',
  },
  {
    id: 'codablockf', name: 'Codablock F', group: 'Industrial & logistics', kind: 'Stacked', sample: 'CODABLOCK F',
    dataAllowed: 'Full ASCII', createdAt: 'Identcode (Germany)', errorCorrection: 'Row and symbol check characters', popularity: 'Low',
    usedFor: 'Healthcare and industry in Europe',
  },
  // ── 2D codes ──
  {
    id: 'microqrcode', name: 'Micro QR Code', group: '2D codes', kind: '2D matrix', sample: '1234',
    dataAllowed: 'Up to 35 digits / 21 characters', createdAt: 'Denso Wave (Japan)', specifiedBy: 'ISO/IEC 18004',
    errorCorrection: 'Reed–Solomon', popularity: 'Low', usedFor: 'Very small parts',
  },
  {
    id: 'azteccode', name: 'Aztec Code', group: '2D codes', kind: '2D matrix', sample: 'Hello World',
    dataAllowed: 'Any text or bytes', createdIn: '1995', createdBy: 'Andrew Longacre Jr. and Robert Hussey', createdAt: 'Welch Allyn (USA)',
    specifiedBy: 'ISO/IEC 24778', errorCorrection: 'Reed–Solomon (5–95%)', gs1: true, popularity: 'High',
    usedFor: 'Rail and airline tickets, boarding passes on phones',
    zpl: (d) => `^B0N,6,N,0,N,1,0^FD${d}^FS`,
  },
  {
    id: 'azteccodecompact', name: 'Aztec Compact', group: '2D codes', kind: '2D matrix', sample: '12345',
    dataAllowed: 'Short text or numbers', createdAt: 'Welch Allyn (USA)', specifiedBy: 'ISO/IEC 24778',
    errorCorrection: 'Reed–Solomon', popularity: 'Low', usedFor: 'Small Aztec symbols',
  },
  {
    id: 'aztecrune', name: 'Aztec Rune', group: '2D codes', kind: '2D matrix', sample: '25',
    dataAllowed: 'A number 0–255', createdAt: 'Welch Allyn (USA)', specifiedBy: 'ISO/IEC 24778',
    errorCorrection: 'Reed–Solomon', popularity: 'Low', usedFor: 'Tiny machine-readable markers',
  },
  {
    id: 'maxicode', name: 'MaxiCode', group: '2D codes', kind: '2D matrix', sample: 'Maxicode test',
    dataAllowed: 'Up to 93 characters', createdIn: '1992', createdAt: 'United Parcel Service (USA)',
    specifiedBy: 'ISO/IEC 16023', errorCorrection: 'Reed–Solomon', popularity: 'Medium',
    usedFor: 'UPS parcel sorting',
    zpl: (d) => `^BD2,1,1^FD${d}^FS`,
  },
  {
    id: 'micropdf417', name: 'MicroPDF417', group: '2D codes', kind: 'Stacked', sample: 'MicroPDF417',
    dataAllowed: 'Up to about 250 characters', createdAt: 'Symbol Technologies (USA)', specifiedBy: 'ISO/IEC 24728',
    errorCorrection: 'Reed–Solomon', popularity: 'Low', usedFor: 'Small items needing PDF417 data',
    zpl: (d) => `^BFN,8,0^FD${d}^FS`,
  },
  {
    id: 'pdf417compact', name: 'Compact PDF417', group: '2D codes', kind: 'Stacked', sample: 'Compact PDF417',
    dataAllowed: 'Any text or bytes', createdAt: 'Symbol Technologies (USA)', specifiedBy: 'ISO/IEC 15438',
    errorCorrection: 'Reed–Solomon', popularity: 'Low', usedFor: 'PDF417 with a shorter right-hand side',
  },
  {
    id: 'dotcode', name: 'DotCode', group: '2D codes', kind: '2D matrix', sample: 'DotCode',
    dataAllowed: 'Any text or bytes', createdIn: '2008', createdAt: 'Laserlight Systems (USA)', specifiedBy: 'AIM ISS DotCode',
    errorCorrection: 'Reed–Solomon', popularity: 'Low', usedFor: 'High-speed printing on cigarette and drink packs',
  },
  {
    id: 'hanxin', name: 'Han Xin Code', group: '2D codes', kind: '2D matrix', sample: 'Han Xin',
    dataAllowed: 'Any text, optimised for Chinese characters', createdIn: '2007', createdAt: 'Article Numbering Center of China',
    specifiedBy: 'ISO/IEC 20830', errorCorrection: 'Reed–Solomon', popularity: 'Low', usedFor: 'Chinese government and industry',
  },
  {
    id: 'swissqrcode', name: 'Swiss QR Code', group: '2D codes', kind: '2D matrix',
    sample:
      'SPC\n0200\n1\nCH4431999123000889012\nS\nRobert Schneider AG\nRue du Lac\n1268\n2501\nBiel\nCH\n\n\n\n\n\n\n\n1949.75\nCHF\nS\nPia-Maria Rutschmann-Schnyder\nGrosse Marktgasse\n28\n9400\nRorschach\nCH\nQRR\n210000000003139471430009017\nOrder of 15 June 2020\nEPD',
    dataAllowed: 'Swiss Payment Code (SPC) data, one field per line', createdIn: '2020', createdAt: 'SIX Group (Switzerland)',
    specifiedBy: 'Swiss Payment Standards', errorCorrection: 'Reed–Solomon (level M)', popularity: 'Medium',
    usedFor: 'Swiss payment slips (QR-bill)',
  },
  // ── Healthcare ──
  {
    id: 'pharmacode', name: 'Pharmacode', group: 'Healthcare', kind: 'Linear', sample: '117480',
    dataAllowed: 'A whole number from 3 to 131070', createdAt: 'Laetus GmbH (Germany)', errorCorrection: 'None', popularity: 'Medium',
    usedFor: 'Pharmaceutical packaging control',
  },
  {
    id: 'pharmacode2', name: 'Pharmacode Two-Track', group: 'Healthcare', kind: 'Linear', sample: '117480',
    dataAllowed: 'A whole number from 4 to 64570080', createdAt: 'Laetus GmbH (Germany)', errorCorrection: 'None', popularity: 'Low',
    usedFor: 'Pharmaceutical packaging control',
  },
  {
    id: 'pzn', name: 'PZN8', group: 'Healthcare', kind: 'Linear', sample: '123456',
    dataAllowed: '6 or 7 digits (check digit added)', createdAt: 'IFA (Germany)', errorCorrection: 'One check digit (mod 11)', popularity: 'Low',
    usedFor: 'German pharmaceutical central number',
  },
  // ── Postal ──
  {
    id: 'onecode', name: 'USPS Intelligent Mail', group: 'Postal', kind: 'Postal', sample: '0123456709498765432101234567891',
    dataAllowed: '20-digit tracking code + 0/5/9/11-digit routing code', createdIn: '2006', createdAt: 'United States Postal Service',
    errorCorrection: 'CRC and Reed–Solomon', popularity: 'Medium', usedFor: 'US mail sorting',
  },
  {
    id: 'postnet', name: 'POSTNET', group: 'Postal', kind: 'Postal', sample: '01234',
    dataAllowed: '5, 9 or 11 digits', createdAt: 'United States Postal Service', errorCorrection: 'One check digit', popularity: 'Low',
    usedFor: 'Older US mail (replaced by Intelligent Mail)',
  },
  {
    id: 'royalmail', name: 'Royal Mail 4-State (RM4SCC)', group: 'Postal', kind: 'Postal', sample: 'LE28HS9Z',
    dataAllowed: 'A–Z and 0–9 (postcode + delivery point)', createdAt: 'Royal Mail (UK)', errorCorrection: 'One check character', popularity: 'Low',
    usedFor: 'UK mail sorting',
  },
];

export const BARCODE_GROUPS = ['Common', 'Retail & GS1', 'Industrial & logistics', '2D codes', 'Healthcare', 'Postal'] as const;

export function is2D(t: BarcodeType): boolean {
  return t.kind === '2D matrix';
}
