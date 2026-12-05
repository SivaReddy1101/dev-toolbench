import type { TextToolDefinition } from '../types';

/** IBAN length per country (ISO 13616 registry). */
const IBAN_LENGTHS: Record<string, number> = {
  AD: 24, AE: 23, AL: 28, AT: 20, AZ: 28, BA: 20, BE: 16, BG: 22, BH: 22, BI: 27, BR: 29, BY: 28, CH: 21, CR: 22, CY: 28,
  CZ: 24, DE: 22, DJ: 27, DK: 18, DO: 28, EE: 20, EG: 29, ES: 24, FI: 18, FK: 18, FO: 18, FR: 27, GB: 22, GE: 22, GI: 23,
  GL: 18, GR: 27, GT: 28, HR: 21, HU: 28, IE: 22, IL: 23, IQ: 23, IS: 26, IT: 27, JO: 30, KW: 30, KZ: 20, LB: 28, LC: 32,
  LI: 21, LT: 20, LU: 20, LV: 21, LY: 25, MC: 27, MD: 24, ME: 22, MK: 19, MN: 20, MR: 27, MT: 31, MU: 30, NI: 28, NL: 18,
  NO: 15, OM: 23, PK: 24, PL: 28, PS: 29, PT: 25, QA: 29, RO: 24, RS: 22, RU: 33, SA: 24, SC: 31, SD: 18, SE: 24, SI: 19,
  SK: 24, SM: 27, SO: 23, ST: 25, SV: 28, TL: 23, TN: 24, TR: 26, UA: 29, VA: 22, VG: 24, XK: 20, YE: 30,
};

export function mod97(iban: string): number {
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let remainder = 0;
  for (const ch of rearranged) {
    const v = /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch;
    for (const d of v) remainder = (remainder * 10 + Number(d)) % 97;
  }
  return remainder;
}

export function checkIban(raw: string) {
  const iban = raw.replace(/[\s-]/g, '').toUpperCase();
  const country = iban.slice(0, 2);
  const problems: string[] = [];
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(iban)) problems.push('should start with a 2-letter country code and 2 check digits, then letters/digits only');
  const expected = IBAN_LENGTHS[country];
  if (!expected) problems.push(`country code "${country}" does not use IBANs`);
  else if (iban.length !== expected) problems.push(`${country} IBANs have ${expected} characters, this has ${iban.length}`);
  const wellFormed = /^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(iban);
  if (wellFormed && mod97(iban) !== 1) problems.push('check digits do not match (typo?)');
  return {
    iban,
    valid: problems.length === 0,
    problems,
    country,
    checkDigits: iban.slice(2, 4),
    bban: iban.slice(4),
    pretty: iban.replace(/(.{4})/g, '$1 ').trim(),
  };
}

const tool: TextToolDefinition = {
  id: 'iban-validator',
  name: 'IBAN Validator',
  category: 'Numbers & Maths',
  description: 'Check bank account numbers (IBAN) for the right length and check digits, and split them into country, check digits and BBAN. One IBAN per line. Nothing leaves your computer.',
  keywords: ['IBAN Validator & Parser', 'iban validator', 'iban', 'bank account', 'bban', 'mod 97', 'sepa', 'swift'],
  kind: 'text',
  resultView: { kind: 'cards' },
  inputMode: 'compact',
  inputPlaceholder: 'GB82 WEST 1234 5698 7654 32',
  examples: [
    { label: 'Valid GB', input: 'GB82 WEST 1234 5698 7654 32' },
    { label: 'Typo', input: 'DE89 3704 0044 0532 0130 01' },
  ],
  options: [],
  run(input) {
    const lines = input.split(/\r?\n/).filter((l) => l.trim());
    if (!lines.length) return { output: '' };
    const blocks = lines.map((l) => {
      const r = checkIban(l);
      return [
        `${r.valid ? '✓ valid' : '✗ invalid'}   ${r.pretty}`,
        `  Country       ${r.country}`,
        `  Check digits  ${r.checkDigits}`,
        `  BBAN          ${r.bban}`,
        ...r.problems.map((p) => `  Problem       ${p}`),
      ].join('\n');
    });
    const ok = lines.filter((l) => checkIban(l).valid).length;
    return { output: blocks.join('\n\n'), info: `${ok} of ${lines.length} valid` };
  },
};

export default tool;
