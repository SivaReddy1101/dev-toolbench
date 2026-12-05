import type { TextToolDefinition, ToolOptionValues } from '../types';

const COMMON = ['IN', 'US', 'GB', 'CA', 'AU', 'DE', 'FR', 'ES', 'IT', 'NL', 'BE', 'CH', 'AT', 'SE', 'NO', 'DK', 'FI', 'IE', 'PT', 'PL', 'CZ', 'RU', 'UA', 'TR', 'AE', 'SA', 'QA', 'KW', 'IL', 'EG', 'ZA', 'NG', 'KE', 'CN', 'HK', 'TW', 'JP', 'KR', 'SG', 'MY', 'TH', 'ID', 'PH', 'VN', 'PK', 'BD', 'LK', 'NP', 'NZ', 'BR', 'MX', 'AR', 'CL', 'CO', 'PE'];

const regionName = (code: string) => {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
};

const TYPE_LABEL: Record<string, string> = {
  MOBILE: 'Mobile',
  FIXED_LINE: 'Landline',
  FIXED_LINE_OR_MOBILE: 'Landline or mobile',
  TOLL_FREE: 'Toll-free',
  PREMIUM_RATE: 'Premium rate',
  SHARED_COST: 'Shared cost',
  VOIP: 'Internet phone (VoIP)',
  PERSONAL_NUMBER: 'Personal number',
  PAGER: 'Pager',
  UAN: 'Company number (UAN)',
  VOICEMAIL: 'Voicemail',
};

const tool: TextToolDefinition = {
  id: 'phone-parser',
  name: 'Phone Number Validator & Formatter',
  category: 'Text Analysis & Compare',
  description:
    'Check phone numbers for any country and write them in every format: international (+91 98765 43210), national, E.164 (+919876543210) and tel: links. Tells you the country and whether it is a mobile, landline or toll-free number. One number per line, or paste text to find numbers in it.',
  keywords: ['Phone Number Parser, Validator & Formatter', 'phone number validator', 'phone parser', 'e.164', 'format phone number', 'mobile number check', 'international format', 'country code', 'libphonenumber', 'tel link'],
  kind: 'text',
  resultView: { kind: 'cards' },
  inputPlaceholder: '+44 20 7946 0958\n09876543210\n(415) 555-2671',
  options: [
    {
      id: 'country',
      label: 'Country for numbers without +code',
      type: 'select',
      defaultValue: 'IN',
      choices: [{ value: '', label: 'None (numbers must start with +)' }, ...COMMON.map((c) => ({ value: c, label: `${regionName(c)} (${c})` }))],
    },
    {
      id: 'mode',
      label: 'Input',
      type: 'select',
      defaultValue: 'lines',
      choices: [
        { value: 'lines', label: 'One number per line' },
        { value: 'find', label: 'Find numbers inside text' },
      ],
    },
    {
      id: 'output',
      label: 'Show',
      type: 'select',
      defaultValue: 'details',
      choices: [
        { value: 'details', label: 'All details' },
        { value: 'E.164', label: 'Only E.164 (+919876543210)' },
        { value: 'INTERNATIONAL', label: 'Only international (+91 98765 43210)' },
        { value: 'NATIONAL', label: 'Only national (098765 43210)' },
      ],
    },
  ],
  examples: [
    { label: 'Mixed numbers', input: '+44 20 7946 0958\n+1 (415) 555-2671\n098765 43210\n+61 2 9374 4000\n1800 180 1551' },
    { label: 'Find in text', input: 'Call our London office on +44 20 7946 0958 or the US desk at +1 415-555-2671 before 5pm.', options: { mode: 'find' } },
  ],
  async run(input: string, o: ToolOptionValues) {
    if (!input.trim()) return { output: '' };
    const lib = await import('libphonenumber-js/max');
    const country = (String(o.country ?? '') || undefined) as import('libphonenumber-js').CountryCode | undefined;
    const outFmt = String(o.output ?? 'details');

    type Found = { raw: string; phone?: import('libphonenumber-js').PhoneNumber; problem?: string };
    let found: Found[];
    if (o.mode === 'find') {
      found = lib.findPhoneNumbersInText(input, country).map((m) => ({ raw: input.slice(m.startsAt, m.endsAt), phone: m.number }));
      if (!found.length) return { output: '', error: 'No phone numbers found. If they have no +country code, choose the country in the options.' };
    } else {
      found = input
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .map((raw) => {
          try {
            return { raw, phone: lib.parsePhoneNumberWithError(raw, country) };
          } catch (e) {
            const code = e instanceof Error ? e.message : '';
            const why: Record<string, string> = {
              INVALID_COUNTRY: 'no country: start with + and the country code, or choose a country',
              NOT_A_NUMBER: 'not a phone number',
              TOO_SHORT: 'too short',
              TOO_LONG: 'too long',
              INVALID_LENGTH: 'wrong length',
            };
            return { raw, problem: why[code] ?? code };
          }
        });
    }

    if (outFmt !== 'details') {
      return { output: found.map((f) => (f.phone ? f.phone.format(outFmt as 'E.164') : `✗ ${f.raw} (${f.problem})`)).join('\n') };
    }

    const blocks = found.map((f) => {
      if (!f.phone) return `✗ ${f.raw}\n  ${f.problem}`;
      const p = f.phone;
      const valid = p.isValid();
      const type = p.getType();
      const region = p.country ? `${regionName(p.country)} (${p.country})` : 'shared code (country not known)';
      return [
        `${valid ? '✓' : '✗'} ${f.raw}${valid ? '' : p.isPossible() ? '  — possible length, but not a valid number' : '  — not valid'}`,
        `  Country        ${region}, +${p.countryCallingCode}`,
        `  Type           ${type ? TYPE_LABEL[type] ?? type : 'unknown'}`,
        `  International  ${p.formatInternational()}`,
        `  National       ${p.formatNational()}`,
        `  E.164          ${p.format('E.164')}`,
        `  Link           ${p.getURI()}`,
      ].join('\n');
    });
    const ok = found.filter((f) => f.phone?.isValid()).length;
    return { output: blocks.join('\n\n'), info: `${ok} of ${found.length} valid` };
  },
};

export default tool;
